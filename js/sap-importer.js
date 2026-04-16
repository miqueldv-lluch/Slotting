/**
 * SAP IMPORTER — Parser MB51 per anàlisi de rotació
 * Fase 1: classificació Fast/Medium/Slow runners
 *
 * Mappeig MB51 confirmat:
 *   C1  = Material (codi 7 o 9 dígits)
 *   C2  = Texto breve material
 *   C4  = Almacén (filtrem 1010 i 101X)
 *   C6  = Fecha contabiliz. (DD/MM/YYYY)
 *   C9  = Cantidad (negatiu en sortides)
 *   C16 = Clase de movimiento (601 = sortida, 602 = anul·lació)
 *   C19 = Un. medida de entrada (KG / UN)
 */

const SapImporter = (() => {

  const MAGATZEMS      = new Set(["1010", "101X"]);
  const SORTIDA        = "601";
  const ANULACIO       = "602";

  let _rows   = [];   // files processades
  let _loaded = false;

  // ══════════════════════════════════════════════════════════════
  //  LECTURA EXCEL
  // ══════════════════════════════════════════════════════════════
  const readExcel = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array", cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        resolve(XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }));
      } catch (err) { reject(err); }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });

  // ══════════════════════════════════════════════════════════════
  //  NORMALITZAR CODI (elimina zeros inicials)
  // ══════════════════════════════════════════════════════════════
  const normCode = (v) => String(v || "").trim().replace(/^0+/, "") || "0";

  // ══════════════════════════════════════════════════════════════
  //  PARSEJAR DATA
  // ══════════════════════════════════════════════════════════════
  const parseDate = (v) => {
    if (!v) return null;
    if (v instanceof Date) return isNaN(v) ? null : v;
    const s = String(v).trim();
    const p = s.split(/[\/\-\.]/);
    if (p.length === 3) {
      // DD/MM/YYYY
      const [d, m, y] = p;
      const dt = new Date(+y, +m - 1, +d);
      return isNaN(dt) ? null : dt;
    }
    return null;
  };

  // ══════════════════════════════════════════════════════════════
  //  PARSEJAR QUANTITAT (pot tenir coma decimal i signe negatiu)
  // ══════════════════════════════════════════════════════════════
  const parseQty = (v) => {
    const n = parseFloat(String(v).replace(/\./g, "").replace(",", "."));
    return isNaN(n) ? 0 : Math.abs(n);
  };

  // ══════════════════════════════════════════════════════════════
  //  CARREGAR MB51
  // ══════════════════════════════════════════════════════════════
  const loadMB51 = async (file) => {
    const allRows = await readExcel(file);

    // Detectar fila de capçalera
    let hdr = 0;
    for (let i = 0; i < Math.min(5, allRows.length); i++) {
      if (String(allRows[i][0] || "").toLowerCase().includes("material")) {
        hdr = i; break;
      }
    }

    _rows = allRows.slice(hdr + 1)
      .map(r => ({
        material:  normCode(r[0]),
        desc:      String(r[1] || "").trim(),
        almacen:   String(r[3] || "").trim(),
        fecha:     parseDate(r[5]),
        cantidad:  parseQty(r[8]),
        claseMov:  String(r[15] || "").trim(),
        uom:       String(r[18] || "").trim(),
      }))
      .filter(r =>
        r.material &&
        r.material !== "0" &&
        MAGATZEMS.has(r.almacen) &&
        (r.claseMov === SORTIDA || r.claseMov === ANULACIO)
      );

    _loaded = _rows.length > 0;
    console.log(`MB51: ${_rows.length} línies carregades (${SORTIDA}+${ANULACIO}, magatzems 1010/101X)`);
    return _rows.length;
  };

  // ══════════════════════════════════════════════════════════════
  //  CONSTRUIR AGREGACIÓ PER MATERIAL
  //  Retorna array de { material, desc, uom, lines, kgNets, dates }
  // ══════════════════════════════════════════════════════════════
  const buildAggregation = () => {
    if (!_loaded) return { items: [], dateMin: null, dateMax: null };

    const map = {};

    _rows.forEach(r => {
      if (!map[r.material]) {
        map[r.material] = {
          material: r.material,
          desc:     r.desc,
          uom:      r.uom,
          lines601: 0,   // línies de sortida netes
          kgNets:   0,   // kg nets (sortides - anul·lacions)
          dates:    new Set(),
        };
      }
      const m = map[r.material];
      if (!m.desc && r.desc) m.desc = r.desc;

      if (r.claseMov === SORTIDA) {
        m.lines601++;
        m.kgNets += r.cantidad;
        if (r.fecha) m.dates.add(r.fecha.toISOString().slice(0, 10));
      } else if (r.claseMov === ANULACIO) {
        m.lines601 = Math.max(0, m.lines601 - 1);
        m.kgNets   = Math.max(0, m.kgNets - r.cantidad);
      }
    });

    // Rang de dates global
    const allDates = _rows
      .filter(r => r.fecha)
      .map(r => r.fecha.getTime());
    const dateMin = allDates.length ? new Date(Math.min(...allDates)) : null;
    const dateMax = allDates.length ? new Date(Math.max(...allDates)) : null;

    const items = Object.values(map)
      .filter(m => m.lines601 > 0)
      .map(m => ({
        material:     m.material,
        desc:         m.desc,
        uom:          m.uom,
        lines601:     m.lines601,
        kgNets:       +m.kgNets.toFixed(2),
        daysActive:   m.dates.size,
      }));

    return { items, dateMin, dateMax };
  };

  // ══════════════════════════════════════════════════════════════
  //  API PÚBLICA
  // ══════════════════════════════════════════════════════════════
  return {
    loadMB51,
    buildAggregation,
    isLoaded: () => _loaded,
  };

})();
