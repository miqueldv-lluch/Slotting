/**
 * SLOTTING — Dades de Mostra
 * Simulació realista per a magatzem de distribució d'aromes i fragàncies
 * En producció, aquestes dades vindran de les exportacions SAP (Excel → JSON)
 */

const SampleData = (() => {

  // ── Materials (simulació de ~70 SKUs d'aromes i fragàncies) ──
  const materials = [
    // === ALTA ROTACIÓ (A) — Productes estrella ===
    { code: "100001", desc: "VAINILLA NATURAL MADAGASCAR 25KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 25, volume: 0.03, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 1850, daysWithMovement: 240 },
    { code: "100002", desc: "LAVANDA FINA PROVENÇA 10KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 65, tempReq: "AMB", lotManaged: true, picks12m: 1720, daysWithMovement: 235 },
    { code: "100003", desc: "LLIMONA SICÍLIA COLD PRESS 20KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 20, volume: 0.023, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 48, tempReq: "AMB", lotManaged: true, picks12m: 1680, daysWithMovement: 230 },
    { code: "100004", desc: "MENTA PIPERITA USA 5KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 5, volume: 0.006, packaging: "LLAUNA", adrClass: "3", adrGroup: "III", flashPoint: 70, tempReq: "AMB", lotManaged: true, picks12m: 1590, daysWithMovement: 228 },
    { code: "100005", desc: "ROSA DAMASCENA TURQUIA 1KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 1, volume: 0.0015, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "FRES", lotManaged: true, picks12m: 1520, daysWithMovement: 225 },
    { code: "100006", desc: "TARONJA DOLÇA BRASIL 25KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 25, volume: 0.03, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 46, tempReq: "AMB", lotManaged: true, picks12m: 1480, daysWithMovement: 222 },
    { code: "100007", desc: "EUCALIPTUS GLOBULUS XINA 10KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 52, tempReq: "AMB", lotManaged: true, picks12m: 1410, daysWithMovement: 218 },
    { code: "100008", desc: "CEDRE ATLAS MARROC 5KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 5, volume: 0.006, packaging: "LLAUNA", adrClass: "", adrGroup: "", flashPoint: 93, tempReq: "AMB", lotManaged: true, picks12m: 1350, daysWithMovement: 210 },
    { code: "100009", desc: "GERANI BOURBON REUNIÓ 5KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 5, volume: 0.006, packaging: "LLAUNA", adrClass: "", adrGroup: "", flashPoint: 88, tempReq: "AMB", lotManaged: true, picks12m: 1280, daysWithMovement: 205 },
    { code: "100010", desc: "BERGAMOTA CALÀBRIA 10KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 55, tempReq: "AMB", lotManaged: true, picks12m: 1220, daysWithMovement: 200 },
    { code: "100011", desc: "YLANG-YLANG COMORES 1KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 1, volume: 0.0015, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: 100, tempReq: "AMB", lotManaged: true, picks12m: 1180, daysWithMovement: 198 },
    { code: "100012", desc: "CANYELLA CEYLAN SRI LANKA 5KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 5, volume: 0.006, packaging: "LLAUNA", adrClass: "3", adrGroup: "III", flashPoint: 76, tempReq: "AMB", lotManaged: true, picks12m: 1150, daysWithMovement: 195 },
    { code: "100013", desc: "ARBRE DE TE AUSTRÀLIA 10KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 56, tempReq: "AMB", lotManaged: true, picks12m: 1100, daysWithMovement: 192 },
    { code: "100014", desc: "ROMANÍ CT CINEOL ESPANYA 10KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 44, tempReq: "AMB", lotManaged: true, picks12m: 980, daysWithMovement: 185 },
    { code: "100015", desc: "PATCHOULI INDONÈSIA 10KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: 100, tempReq: "AMB", lotManaged: true, picks12m: 1050, daysWithMovement: 190 },

    // === DISSOLVENTS I BASES — Alta rotació, ADR important ===
    { code: "600001", desc: "ETANOL 96% DESNATURALITZAT 200L", family: "DISSOLVENT", uom: "L", weight: 160, volume: 0.2, packaging: "BIDÓ", adrClass: "3", adrGroup: "II", flashPoint: 13, tempReq: "AMB", lotManaged: true, picks12m: 1650, daysWithMovement: 238 },
    { code: "600002", desc: "DIPROPILENGLICOL (DPG) 200KG", family: "DISSOLVENT", uom: "KG", weight: 200, volume: 0.19, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: 135, tempReq: "AMB", lotManaged: true, picks12m: 1420, daysWithMovement: 225 },
    { code: "600003", desc: "ISOPROPIL MIRISTAT (IPM) 25KG", family: "DISSOLVENT", uom: "KG", weight: 25, volume: 0.028, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: 167, tempReq: "AMB", lotManaged: true, picks12m: 980, daysWithMovement: 190 },
    { code: "600004", desc: "PROPILENGLICOL USP 200KG", family: "DISSOLVENT", uom: "KG", weight: 200, volume: 0.19, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: 99, tempReq: "AMB", lotManaged: true, picks12m: 1380, daysWithMovement: 220 },
    { code: "600005", desc: "ACETAT D'ETIL NATURAL 200L", family: "DISSOLVENT", uom: "L", weight: 180, volume: 0.2, packaging: "BIDÓ", adrClass: "3", adrGroup: "II", flashPoint: -4, tempReq: "AMB", lotManaged: true, picks12m: 850, daysWithMovement: 170 },
    { code: "600006", desc: "TRIETIL CITRAT 25KG", family: "DISSOLVENT", uom: "KG", weight: 25, volume: 0.028, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: 151, tempReq: "AMB", lotManaged: true, picks12m: 420, daysWithMovement: 95 },

    // === MITJA ROTACIÓ (B) — Químics aromàtics i compostos ===
    { code: "200001", desc: "LINALOL NATURAL 98% 25KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 25, volume: 0.03, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 76, tempReq: "AMB", lotManaged: true, picks12m: 820, daysWithMovement: 165 },
    { code: "200002", desc: "LIMONÈ D-(+) 95% 20KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 20, volume: 0.024, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 48, tempReq: "AMB", lotManaged: true, picks12m: 780, daysWithMovement: 158 },
    { code: "200003", desc: "CITRAL NATURAL 95% 10KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 91, tempReq: "AMB", lotManaged: true, picks12m: 720, daysWithMovement: 150 },
    { code: "200004", desc: "EUGENOL NATURAL 99% 5KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 5, volume: 0.006, packaging: "LLAUNA", adrClass: "", adrGroup: "", flashPoint: 112, tempReq: "AMB", lotManaged: true, picks12m: 680, daysWithMovement: 142 },
    { code: "200005", desc: "GERANIOL 98% 10KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 101, tempReq: "AMB", lotManaged: true, picks12m: 650, daysWithMovement: 135 },
    { code: "200006", desc: "CITRONELOL 95% 10KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 98, tempReq: "AMB", lotManaged: true, picks12m: 620, daysWithMovement: 130 },
    { code: "200007", desc: "ACETAT DE LINALIL FCC 25KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 25, volume: 0.03, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 85, tempReq: "AMB", lotManaged: true, picks12m: 580, daysWithMovement: 125 },
    { code: "200008", desc: "MENTOL L-(-) CRISTALLS 5KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 5, volume: 0.008, packaging: "CAIXA", adrClass: "", adrGroup: "", flashPoint: 93, tempReq: "FRES", lotManaged: true, picks12m: 550, daysWithMovement: 118 },
    { code: "200009", desc: "VAINILLINA SINTÈTICA 10KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 10, volume: 0.015, packaging: "SAC", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 520, daysWithMovement: 112 },
    { code: "200010", desc: "CUMARINA PURA 5KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 5, volume: 0.007, packaging: "CAIXA", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 490, daysWithMovement: 105 },
    { code: "200011", desc: "ALFA-PINÈ 95% 20KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 20, volume: 0.024, packaging: "BIDÓ", adrClass: "3", adrGroup: "II", flashPoint: 33, tempReq: "AMB", lotManaged: true, picks12m: 460, daysWithMovement: 98 },
    { code: "200012", desc: "BETA-CARIOFILÈ 80% 10KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: 110, tempReq: "AMB", lotManaged: true, picks12m: 430, daysWithMovement: 92 },
    { code: "200018", desc: "ISO E SUPER 25KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 25, volume: 0.03, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: 100, tempReq: "AMB", lotManaged: true, picks12m: 480, daysWithMovement: 108 },
    { code: "200019", desc: "GALAXOLIDE 50% DEP 25KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 25, volume: 0.03, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: 100, tempReq: "AMB", lotManaged: true, picks12m: 520, daysWithMovement: 115 },

    // === COMPOSICIONS / FRAGÀNCIES ===
    { code: "300001", desc: "FRAGÀNCIA FLORAL PREMIUM FR-201", family: "COMPOSICIO", uom: "KG", weight: 25, volume: 0.03, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 72, tempReq: "AMB", lotManaged: true, picks12m: 950, daysWithMovement: 188 },
    { code: "300002", desc: "FRAGÀNCIA FRESH AQUA FR-105", family: "COMPOSICIO", uom: "KG", weight: 25, volume: 0.03, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 60, tempReq: "AMB", lotManaged: true, picks12m: 890, daysWithMovement: 180 },
    { code: "300003", desc: "FRAGÀNCIA WOODY ORIENT FR-330", family: "COMPOSICIO", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 80, tempReq: "AMB", lotManaged: true, picks12m: 720, daysWithMovement: 155 },
    { code: "300004", desc: "FRAGÀNCIA CITRUS BURST FR-088", family: "COMPOSICIO", uom: "KG", weight: 25, volume: 0.03, packaging: "BIDÓ", adrClass: "3", adrGroup: "III", flashPoint: 52, tempReq: "AMB", lotManaged: true, picks12m: 680, daysWithMovement: 148 },
    { code: "300005", desc: "AROMA VAINILLA DOLÇA AR-012", family: "COMPOSICIO", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 850, daysWithMovement: 175 },
    { code: "300006", desc: "AROMA MENTA GLACIAL AR-045", family: "COMPOSICIO", uom: "KG", weight: 5, volume: 0.006, packaging: "LLAUNA", adrClass: "3", adrGroup: "III", flashPoint: 68, tempReq: "AMB", lotManaged: true, picks12m: 620, daysWithMovement: 135 },
    { code: "300007", desc: "AROMA FRESA NATURAL AR-078", family: "COMPOSICIO", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "FRES", lotManaged: true, picks12m: 580, daysWithMovement: 128 },
    { code: "300008", desc: "FRAGÀNCIA MUSK BLANC FR-440", family: "COMPOSICIO", uom: "KG", weight: 5, volume: 0.006, packaging: "LLAUNA", adrClass: "", adrGroup: "", flashPoint: 95, tempReq: "AMB", lotManaged: true, picks12m: 540, daysWithMovement: 120 },
    { code: "300009", desc: "AROMA CAFÉ TORRAT AR-091", family: "COMPOSICIO", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 500, daysWithMovement: 110 },

    // === EXTRACTES NATURALS ===
    { code: "400001", desc: "EXTRACTE VAINILLA BOURBON 10X 5KG", family: "EXTRACTE", uom: "KG", weight: 5, volume: 0.006, packaging: "LLAUNA", adrClass: "3", adrGroup: "III", flashPoint: 38, tempReq: "FRES", lotManaged: true, picks12m: 920, daysWithMovement: 185 },
    { code: "400002", desc: "OLEORESINA PIMENTÓ 10KG", family: "EXTRACTE", uom: "KG", weight: 10, volume: 0.012, packaging: "BIDÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 380, daysWithMovement: 85 },
    { code: "400003", desc: "ABSOLUT DE ROSA MARROQUÍ 1KG", family: "EXTRACTE", uom: "KG", weight: 1, volume: 0.0015, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "FRES", lotManaged: true, picks12m: 340, daysWithMovement: 78 },
    { code: "400004", desc: "ABSOLUT DE JASMI INDI 1KG", family: "EXTRACTE", uom: "KG", weight: 1, volume: 0.0015, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "FRES", lotManaged: true, picks12m: 310, daysWithMovement: 72 },

    // === BAIXA ROTACIÓ (C) — Especialitats nicho ===
    { code: "500001", desc: "OLI VETIVER HAITÍ 1KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 1, volume: 0.0015, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 180, daysWithMovement: 48 },
    { code: "500002", desc: "OLI NEROLI TUNÍSIA 0.5KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 0.5, volume: 0.001, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "FRES", lotManaged: true, picks12m: 150, daysWithMovement: 42 },
    { code: "500003", desc: "SÀNDAL INDI MYSORE 1KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 1, volume: 0.0015, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 120, daysWithMovement: 35 },
    { code: "500004", desc: "ABSOLUT TUBEROSA INDI 0.5KG", family: "EXTRACTE", uom: "KG", weight: 0.5, volume: 0.001, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "FRES", lotManaged: true, picks12m: 95, daysWithMovement: 28 },
    { code: "500005", desc: "OLI OUD ASSAM 0.1KG", family: "OLI_ESSENCIAL", uom: "KG", weight: 0.1, volume: 0.0002, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "FRES", lotManaged: true, picks12m: 75, daysWithMovement: 22 },
    { code: "500006", desc: "IRIS CONCRET ITÀLIA 0.5KG", family: "EXTRACTE", uom: "KG", weight: 0.5, volume: 0.001, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "FRES", lotManaged: true, picks12m: 60, daysWithMovement: 18 },
    { code: "500007", desc: "AMBERGRIS SINTÈTIC 1KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 1, volume: 0.0015, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 45, daysWithMovement: 15 },
    { code: "500008", desc: "CIVETA SINTÈTIC 0.5KG", family: "QUIMIC_AROMATIC", uom: "KG", weight: 0.5, volume: 0.001, packaging: "FLASCÓ", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 35, daysWithMovement: 12 },

    // === IBCs / Grans formats ===
    { code: "700001", desc: "BASE PERFUM COSMÈTIC 1000KG", family: "BASE", uom: "KG", weight: 1000, volume: 1.0, packaging: "IBC", adrClass: "", adrGroup: "", flashPoint: null, tempReq: "AMB", lotManaged: true, picks12m: 320, daysWithMovement: 75 },
    { code: "700002", desc: "ETANOL ABSOLUT 99.9% 1000L", family: "DISSOLVENT", uom: "L", weight: 790, volume: 1.0, packaging: "IBC", adrClass: "3", adrGroup: "II", flashPoint: 13, tempReq: "AMB", lotManaged: true, picks12m: 280, daysWithMovement: 68 },
    { code: "700003", desc: "DPG GRAU PERFUMERIA 1000KG", family: "DISSOLVENT", uom: "KG", weight: 1000, volume: 0.97, packaging: "IBC", adrClass: "", adrGroup: "", flashPoint: 135, tempReq: "AMB", lotManaged: true, picks12m: 240, daysWithMovement: 58 },
  ];

  // ── Estructura del magatzem (8 passadissos, 20 posicions, 4 nivells) ──
  const generateWarehouseBins = () => {
    const bins = [];
    const zones = [
      { id: "A", name: "Zona A — Gold (Alta Rotació)", aisles: ["01", "02"], type: "CONVENCIONAL", tempControl: false },
      { id: "B", name: "Zona B — Silver (Mitja Rotació)", aisles: ["03", "04", "05"], type: "CONVENCIONAL", tempControl: false },
      { id: "C", name: "Zona C — Bronze (Baixa Rotació)", aisles: ["06", "07"], type: "CONVENCIONAL", tempControl: false },
      { id: "F", name: "Zona F — Temperatura Controlada", aisles: ["08"], type: "CAMBRA", tempControl: true },
      { id: "T", name: "Zona T — Terra (IBCs/Palets)", aisles: ["T1", "T2"], type: "TERRA", tempControl: false },
    ];

    zones.forEach(zone => {
      zone.aisles.forEach(aisle => {
        const positions = zone.type === "TERRA" ? 10 : 20;
        const levels = zone.type === "TERRA" ? 1 : 4;

        for (let pos = 1; pos <= positions; pos++) {
          for (let lvl = 1; lvl <= levels; lvl++) {
            const posStr = String(pos).padStart(2, "0");
            const binCode = `${zone.id}-${aisle}-${posStr}-${lvl}`;

            bins.push({
              code: binCode,
              zone: zone.id,
              zoneName: zone.name,
              aisle: aisle,
              position: pos,
              level: lvl,
              type: zone.type,
              tempControl: zone.tempControl,
              maxWeight: zone.type === "TERRA" ? 1500 : (zone.type === "CAMBRA" ? 100 : 200),
              maxVolume: zone.type === "TERRA" ? 1.5 : (zone.type === "CAMBRA" ? 0.12 : 0.25),
              currentWeight: 0,
              currentVolume: 0,
              occupied: false,
              materialCode: null,
              adrRestriction: false,
              distanceFromDock: zone.type === "TERRA" ? 5 :
                (zone.id === "A" ? 10 + parseInt(aisle) * 3 :
                 zone.id === "B" ? 20 + parseInt(aisle) * 3 :
                 zone.id === "F" ? 45 : 30 + parseInt(aisle) * 3)
            });
          }
        }
      });
    });

    return bins;
  };

  // ── Simula ocupació actual (~60%) ──
  const simulateOccupancy = (bins, mats) => {
    const occupiedBins = JSON.parse(JSON.stringify(bins));
    const shuffled = [...mats].sort(() => Math.random() - 0.5);

    let mi = 0;
    occupiedBins.forEach(bin => {
      if (Math.random() < 0.6 && mi < shuffled.length * 3) {
        const mat = shuffled[mi % shuffled.length];
        bin.occupied = true;
        bin.materialCode = mat.code;
        bin.currentWeight = Math.round(mat.weight * (0.3 + Math.random() * 0.7));
        bin.currentVolume = +(mat.volume * (0.3 + Math.random() * 0.7)).toFixed(4);
        mi++;
      }
    });

    return occupiedBins;
  };

  // ── Matriu de compatibilitat ADR ──
  const adrCompatibilityMatrix = {
    "3":   { incompatible: ["5.1", "5.2", "4.1"], notes: "Inflamables: separar d'oxidants i reactius" },
    "5.1": { incompatible: ["3", "4.1", "4.2", "4.3"], notes: "Oxidants: separar de combustibles" },
    "5.2": { incompatible: ["3", "4.1"], notes: "Peròxids orgànics: zona segregada" },
    "4.1": { incompatible: ["3", "5.1", "5.2"], notes: "Sòlids inflamables" },
    "8":   { incompatible: ["3", "5.1"], notes: "Corrosius: cubeta de retenció necessària" },
    "9":   { incompatible: [], notes: "Miscel·lanis: sense restriccions especials" },
    "6.1": { incompatible: ["3", "5.1"], notes: "Tòxics: zona segregada, ventilació" },
  };

  // ── Famílies de productes ──
  const productFamilies = {
    "OLI_ESSENCIAL":   { name: "Olis Essencials",        icon: "🌿", color: "#27ae60" },
    "QUIMIC_AROMATIC": { name: "Químics Aromàtics",      icon: "⚗️", color: "#2980b9" },
    "COMPOSICIO":      { name: "Composicions/Fragàncies", icon: "🌸", color: "#8e44ad" },
    "EXTRACTE":        { name: "Extractes Naturals",      icon: "🍃", color: "#16a085" },
    "DISSOLVENT":      { name: "Dissolvents i Bases",     icon: "🧪", color: "#e67e22" },
    "BASE":            { name: "Bases",                   icon: "📦", color: "#95a5a6" },
  };

  // ── Moviments mensuals simulats (per XYZ) ──
  const generateMonthlyMovements = (mats) => {
    const months = [];
    for (let m = 0; m < 12; m++) {
      const monthData = {};
      mats.forEach(mat => {
        const avg = mat.picks12m / 12;
        const variability = mat.picks12m > 1000 ? 0.15 :
                           mat.picks12m > 500 ? 0.35 :
                           mat.picks12m > 200 ? 0.6 : 0.9;
        const season = 1 + 0.2 * Math.sin((m / 12) * 2 * Math.PI);
        monthData[mat.code] = Math.max(0, Math.round(
          avg * season * (1 + (Math.random() - 0.5) * 2 * variability)
        ));
      });
      months.push(monthData);
    }
    return months;
  };

  // ── Build & Export ──
  const rawBins = generateWarehouseBins();
  const bins = simulateOccupancy(rawBins, materials);
  const monthlyMovements = generateMonthlyMovements(materials);

  return {
    materials,
    bins,
    rawBins,
    adrCompatibilityMatrix,
    productFamilies,
    monthlyMovements,

    getMaterial(code) {
      return materials.find(m => m.code === code);
    },

    searchMaterials(query) {
      const q = query.toLowerCase();
      return materials.filter(m =>
        m.code.includes(q) || m.desc.toLowerCase().includes(q)
      ).slice(0, 20);
    },

    getBin(code) {
      return bins.find(b => b.code === code);
    },

    getZoneBins(zoneId) {
      return bins.filter(b => b.zone === zoneId);
    },

    getAvailableBins(zoneId) {
      return bins.filter(b => b.zone === zoneId && !b.occupied);
    }
  };
})();
