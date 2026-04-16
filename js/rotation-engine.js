/**
 * ROTATION ENGINE — Classificació Fast / Medium / Slow runners
 * Fase 1 del sistema de Slotting
 *
 * Criteri: sortides/setmana = lines601 / setmanes del període
 * Fast   : >= threshFast  sortides/setmana
 * Slow   : <  threshSlow  sortides/setmana
 * Medium : entre els dos llindars
 */

const RotationEngine = (() => {

  // ── Calcula setmanes entre dues dates ──
  const weeksBetween = (d1, d2) => {
    const ms = Math.abs(d2 - d1);
    return Math.max(1, ms / (1000 * 60 * 60 * 24 * 7));
  };

  // ── Extreu el pes d'envàs de la descripció ──
  // "DIPROPILENGLICOL (DPG) 25" → 25
  // "FC JACQ N/6 0,1"           → 0.1
  const extractPackSize = (desc) => {
    if (!desc) return null;
    // Busca número al final de la descripció (pot tenir decimals amb , o .)
    const m = desc.trim().match(/(\d+[,\.]?\d*)\s*$/);
    if (!m) return null;
    const n = parseFloat(m[1].replace(",", "."));
    return isNaN(n) || n === 0 ? null : n;
  };

  // ══════════════════════════════════════════════════════════════
  //  CLASSIFICAR
  // ══════════════════════════════════════════════════════════════
  const classify = (items, dateMin, dateMax, threshFast = 1, threshSlow = 0.25) => {
    const weeks = weeksBetween(dateMin, dateMax);

    return items.map(item => {
      const sortidesPerWeek = +(item.lines601 / weeks).toFixed(3);
      const packSize        = extractPackSize(item.desc);
      const envasos         = packSize && item.uom === "KG"
        ? +(item.kgNets / packSize).toFixed(1)
        : null;

      let rotation;
      if (sortidesPerWeek >= threshFast)       rotation = "FAST";
      else if (sortidesPerWeek >= threshSlow)  rotation = "MEDIUM";
      else                                     rotation = "SLOW";

      return {
        ...item,
        weeks:            +weeks.toFixed(1),
        sortidesPerWeek,
        packSize,
        envasos,
        rotation,
      };
    }).sort((a, b) => b.sortidesPerWeek - a.sortidesPerWeek);
  };

  // ══════════════════════════════════════════════════════════════
  //  ESTADÍSTIQUES DE DISTRIBUCIÓ
  //  Útil per suggerir llindars automàtics
  // ══════════════════════════════════════════════════════════════
  const getDistribution = (classified) => {
    const counts = { FAST: 0, MEDIUM: 0, SLOW: 0 };
    classified.forEach(i => counts[i.rotation]++);
    const total = classified.length;

    // Percentils de sortides/setmana
    const vals = classified.map(i => i.sortidesPerWeek).sort((a, b) => b - a);
    const p10  = vals[Math.floor(vals.length * 0.10)] || 0;
    const p25  = vals[Math.floor(vals.length * 0.25)] || 0;
    const p50  = vals[Math.floor(vals.length * 0.50)] || 0;
    const p75  = vals[Math.floor(vals.length * 0.75)] || 0;

    return { counts, total, p10, p25, p50, p75 };
  };

  return { classify, getDistribution, extractPackSize, weeksBetween };

})();
