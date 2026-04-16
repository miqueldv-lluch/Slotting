/**
 * SAP IMPORTER — Parser de fitxers Excel exportats de SAP
 * Suporta MB51 (moviments) i MB52 (stock actual)
 *
 * Mappeig confirmat:
 *   MB51: col1=Material, col2=Text breu material, col4=Almacén,
 *         col6=Fecha contabiliz., col9=Cantidad, col16=Clase de movimiento
 *   MB52: col1=Material, col3=Almacén, col9=Unidad medida base, col10=Libre utilización
 */

const SapImporter = (() => {

  // ── Estat intern ──
  let _mb51Rows = [];   // Files raw MB51
  let _mb52Rows = [];   // Files raw MB52
  let _status = { mb51: false, mb52: false };

  // ── Moviments que sumen com a sortida ──
  const SORTIDA_TYPES  = new Set(["601"]);
  const ENTRADA_TYPES  = new Set(["101"]);
  const ANULACIO_SORTS = new Set(["602"]);
  const ANULACIO_ENT   = new Set(["102"]);
  const MAGATZEMS = new Set(["1010", "101X"]);

  // ══════════════════════════════════════════════════════════════
  //  LECTURA D'EXCEL
  // ══════════════════════════════════════════════════════════════
  const readExcel = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const wb = XLSX.read(data, { type: "array", cellDates: true });
          const ws = wb.Sheets[wb.SheetNames[0]];
          // header:1 → array de arrays; defval:'' → cel·les buides com string buit
          const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" });
          resolve(rows);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  // ══════════════════════════════════════════════════════════════
  //  NORMALITZAR CODI MATERIAL
  //  SAP pot exportar "3000001" o "000003000001" — treiem zeros inicials
  //  i deixem el codi natural (7 o 9 dígits sense zeros)
  // ══════════════════════════════════════════════════════════════
  const normalizeCode = (val) => {
    if (val === null || val === undefined) return "";
    return String(val).trim().replace(/^0+/, "") || "0";
  };

  // ══════════════════════════════════════════════════════════════
  //  PARSEJAR DATA (DD/MM/YYYY o objecte Date de xlsx)
  // ══════════════════════════════════════════════════════════════
  const parseDate = (val) => {
    if (!val) return null;
    if (val instanceof Date) return val;
    if (typeof val === "string") {
      const parts = val.trim().split(/[\/\-\.]/);
      if (parts.length === 3) {
        // DD/MM/YYYY
        const [d, m, y] = parts;
        return new Date(+y, +m - 1, +d);
      }
    }
    return null;
  };

  // ══════════════════════════════════════════════════════════════
  //  CARREGAR MB51
  // ══════════════════════════════════════════════════════════════
  const loadMB51 = async (file) => {
    const rows = await readExcel(file);

    // Detectar fila de capçalera (la primera amb "Material" o similar)
    let headerRow = 0;
    for (let i = 0; i < Math.min(10, rows.length); i++) {
      const first = String(rows[i][0] || "").toLowerCase();
      if (first === "material" || first.includes("material")) {
        headerRow = i;
        break;
      }
    }

    const dataRows = rows.slice(headerRow + 1);
    _mb51Rows = dataRows
      .map(r => ({
        material:    normalizeCode(r[0]),
        desc:        String(r[1] || "").trim(),
        almacen:     String(r[3] || "").trim(),
        fecha:       parseDate(r[5]),
        cantidad:    parseFloat(String(r[8]).replace(",", ".")) || 0,
        claseMovim:  String(r[15] || "").trim(),
        uom:         String(r[17] || "").trim(),
      }))
      .filter(r => r.material && MAGATZEMS.has(r.almacen));

    _status.mb51 = _mb51Rows.length > 0;
    console.log(`MB51: ${_mb51Rows.length} files carregades (magatzems: ${[...MAGATZEMS].join(", ")})`);
    return _mb51Rows.length;
  };

  // ══════════════════════════════════════════════════════════════
  //  CARREGAR MB52
  // ══════════════════════════════════════════════════════════════
  const loadMB52 = async (file) => {
    const rows = await readExcel(file);

    let headerRow = 0;
    for (let i = 0; i < Math.min(10, rows.length); i++) {
      const first = String(rows[i][0] || "").toLowerCase();
      if (first === "material" || first.includes("material")) {
        headerRow = i;
        break;
      }
    }

    const dataRows = rows.slice(headerRow + 1);
    _mb52Rows = dataRows
      .map(r => ({
        material:  normalizeCode(r[0]),
        almacen:   String(r[2] || "").trim(),
        uom:       String(r[8] || "").trim(),
        stock:     parseFloat(String(r[9]).replace(",", ".")) || 0,
      }))
      .filter(r => r.material && MAGATZEMS.has(r.almacen) && r.stock > 0);

    _status.mb52 = _mb52Rows.length > 0;
    console.log(`MB52: ${_mb52Rows.length} files carregades (magatzems: ${[...MAGATZEMS].join(", ")})`);
    return _mb52Rows.length;
  };

  // ══════════════════════════════════════════════════════════════
  //  CONSTRUIR LLISTA DE MATERIALS
  //  Combina MB51 (sortides + descripció) + MB52 (stock actual)
  // ══════════════════════════════════════════════════════════════
  const buildMaterials = () => {
    if (!_status.mb51) return { materials: [], warnings: [] };

    const warnings = [];

    // 1. Agregar sortides netes per material des de MB51
    //    Sortida neta = SUM(601) - SUM(602)
    const sortidesMap = {};   // material → { totalSortides, desc, uom, dates[] }
    _mb51Rows.forEach(r => {
      if (!sortidesMap[r.material]) {
        sortidesMap[r.material] = {
          desc: r.desc,
          uom: r.uom,
          sortides: 0,
          entrades: 0,
          dates: [],
        };
      }
      const entry = sortidesMap[r.material];

      // Actualitzar descripció si la tenim
      if (r.desc && !entry.desc) entry.desc = r.desc;

      if (SORTIDA_TYPES.has(r.claseMovim)) {
        entry.sortides += Math.abs(r.cantidad);
        if (r.fecha) entry.dates.push(r.fecha);
      } else if (ANULACIO_SORTS.has(r.claseMovim)) {
        entry.sortides -= Math.abs(r.cantidad);
      } else if (ENTRADA_TYPES.has(r.claseMovim)) {
        entry.entrades += Math.abs(r.cantidad);
      }
    });

    // 2. Construir mapa de stock des de MB52 (suma per material, pot haver-hi múltiples lots)
    const stockMap = {};
    _mb52Rows.forEach(r => {
      stockMap[r.material] = (stockMap[r.material] || 0) + r.stock;
    });

    // 3. Combinar: tots els materials que apareixen a MB51 o MB52
    const allCodes = new Set([
      ...Object.keys(sortidesMap),
      ...Object.keys(stockMap),
    ]);

    const materials = [];
    allCodes.forEach(code => {
      const mv = sortidesMap[code];
      const stock = stockMap[code] || 0;
      const sortides = mv ? Math.max(0, mv.sortides) : 0;

      // Avisar si hi ha stock però cap moviment
      if (stock > 0 && !mv) {
        warnings.push(`Material ${code}: té stock (${stock}) però sense moviments al period`);
      }

      materials.push({
        code,
        desc:     mv?.desc || `Material ${code}`,
        uom:      mv?.uom || stockMap[code] ? _mb52Rows.find(r => r.material === code)?.uom || "UN" : "UN",
        picks12m: sortides,   // En realitat és el període importat, no necessàriament 12m
        stock,
        hasMovements: !!mv,
        // Camps requerits pel motor (valors per defecte fins que tinguem MM60)
        family:   "IMPORT",
        weight:   1,
        volume:   0.001,
        packaging: "—",
        adrClass: "",
        adrGroup: "",
        flashPoint: null,
        tempReq:  "AMB",
        lotManaged: true,
        daysWithMovement: mv?.dates.length || 0,
      });
    });

    // Ordenar per sortides desc
    materials.sort((a, b) => b.picks12m - a.picks12m);

    console.log(`Materials construïts: ${materials.length} (${warnings.length} avisos)`);
    return { materials, warnings };
  };

  // ══════════════════════════════════════════════════════════════
  //  CONSTRUIR MOVIMENTS MENSUALS (per XYZ)
  //  Agrupa les sortides MB51 per material i per mes
  // ══════════════════════════════════════════════════════════════
  const buildMonthlyMovements = (materials) => {
    if (!_status.mb51 || !materials.length) return [];

    // Detectar rang de mesos disponibles
    const allDates = _mb51Rows
      .filter(r => SORTIDA_TYPES.has(r.claseMovim) && r.fecha)
      .map(r => r.fecha);

    if (!allDates.length) return [];

    const minDate = new Date(Math.min(...allDates));
    const maxDate = new Date(Math.max(...allDates));

    // Generar llista de mesos (YYYY-MM)
    const months = [];
    const cur = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
    const end = new Date(maxDate.getFullYear(), maxDate.getMonth(), 1);
    while (cur <= end) {
      months.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}`);
      cur.setMonth(cur.getMonth() + 1);
    }

    // Agregar sortides per material i mes
    const byMonthMat = {};  // "YYYY-MM" → { materialCode: quantitat }
    _mb51Rows.forEach(r => {
      if (!SORTIDA_TYPES.has(r.claseMovim) || !r.fecha) return;
      const key = `${r.fecha.getFullYear()}-${String(r.fecha.getMonth() + 1).padStart(2, "0")}`;
      if (!byMonthMat[key]) byMonthMat[key] = {};
      byMonthMat[key][r.material] = (byMonthMat[key][r.material] || 0) + Math.abs(r.cantidad);
    });

    // Format esperat pel SlottingEngine: array de { materialCode: qty, ... }
    const monthlyMovements = months.map(m => byMonthMat[m] || {});

    console.log(`Moviments mensuals: ${months.length} mesos (${months[0]} → ${months[months.length - 1]})`);
    return { monthlyMovements, months };
  };

  // ══════════════════════════════════════════════════════════════
  //  ESTADÍSTIQUES D'IMPORTACIÓ
  // ══════════════════════════════════════════════════════════════
  const getImportStats = () => {
    const sortides = _mb51Rows.filter(r => SORTIDA_TYPES.has(r.claseMovim));
    const entrades = _mb51Rows.filter(r => ENTRADA_TYPES.has(r.claseMovim));

    const dates = _mb51Rows
      .filter(r => r.fecha)
      .map(r => r.fecha);

    const minDate = dates.length ? new Date(Math.min(...dates)) : null;
    const maxDate = dates.length ? new Date(Math.max(...dates)) : null;

    const fmt = (d) => d ? d.toLocaleDateString("ca-ES") : "—";

    return {
      mb51Loaded:      _status.mb51,
      mb52Loaded:      _status.mb52,
      mb51TotalRows:   _mb51Rows.length,
      mb52TotalRows:   _mb52Rows.length,
      totalSortides:   sortides.length,
      totalEntrades:   entrades.length,
      periodFrom:      fmt(minDate),
      periodTo:        fmt(maxDate),
      uniqueMaterials: new Set(_mb51Rows.map(r => r.material)).size,
    };
  };

  // ══════════════════════════════════════════════════════════════
  //  API PÚBLICA
  // ══════════════════════════════════════════════════════════════
  return {
    loadMB51,
    loadMB52,
    buildMaterials,
    buildMonthlyMovements,
    getImportStats,
    isReady: () => _status.mb51,
    getStatus: () => ({ ..._status }),
  };

})();
