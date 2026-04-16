/**
 * SLOTTING ENGINE — Motor de classificació i recomanació d'ubicacions
 * Per a magatzem de distribució d'aromes i fragàncies
 */

const SlottingEngine = (() => {
  let slottingMap = {};   // materialCode -> { abc, xyz, zone, recommendedBins }
  let materialsIndex = []; // Per cerca ràpida

  // ══════════════════════════════════════════════════════════════
  //  CLASSIFICACIÓ ABC
  // ══════════════════════════════════════════════════════════════
  const classifyABC = (materials, thresholdA = 0.80, thresholdB = 0.95) => {
    const sorted = [...materials].sort((a, b) => b.picks12m - a.picks12m);
    const totalPicks = sorted.reduce((sum, m) => sum + m.picks12m, 0);

    let cumulative = 0;
    return sorted.map(mat => {
      cumulative += mat.picks12m;
      const pct = cumulative / totalPicks;
      let abc;
      if (pct <= thresholdA) abc = "A";
      else if (pct <= thresholdB) abc = "B";
      else abc = "C";
      return { ...mat, abc, cumulativePct: +(pct * 100).toFixed(1) };
    });
  };

  // ══════════════════════════════════════════════════════════════
  //  CLASSIFICACIÓ XYZ (Variabilitat de la demanda)
  // ══════════════════════════════════════════════════════════════
  const classifyXYZ = (materials, monthlyMovements) => {
    return materials.map(mat => {
      const monthlyPicks = monthlyMovements.map(month => month[mat.code] || 0);
      const avg = monthlyPicks.reduce((s, v) => s + v, 0) / monthlyPicks.length;
      const variance = monthlyPicks.reduce((s, v) => s + Math.pow(v - avg, 2), 0) / monthlyPicks.length;
      const stdDev = Math.sqrt(variance);
      const cv = avg > 0 ? stdDev / avg : 999;

      let xyz;
      if (cv < 0.5) xyz = "X";
      else if (cv < 1.0) xyz = "Y";
      else xyz = "Z";

      return {
        ...mat,
        xyz,
        cv: +cv.toFixed(3),
        avgMonthly: +avg.toFixed(1),
        stdDev: +stdDev.toFixed(1),
        monthlyPicks
      };
    });
  };

  // ══════════════════════════════════════════════════════════════
  //  ASSIGNACIÓ DE ZONA
  // ══════════════════════════════════════════════════════════════
  const assignZone = (mat) => {
    // Primer: restriccions obligatòries
    if (mat.tempReq === "FRES") return "F";
    if (mat.packaging === "IBC") return "T";
    if (mat.weight >= 100) return "T";

    // Després: per classificació ABC
    switch (mat.abc) {
      case "A": return "A";
      case "B": return "B";
      case "C": return "C";
      default: return "C";
    }
  };

  // ══════════════════════════════════════════════════════════════
  //  RECOMANACIÓ D'UBICACIÓ
  // ══════════════════════════════════════════════════════════════
  const findBestBins = (mat, bins, count = 3) => {
    const targetZone = assignZone(mat);

    // Filtrar ubicacions candidates
    let candidates = bins.filter(b => {
      if (b.occupied) return false;
      if (b.zone !== targetZone) return false;
      if (b.maxWeight < mat.weight) return false;
      if (b.maxVolume < mat.volume) return false;
      return true;
    });

    // Si la zona principal no té espai, buscar alternatives
    if (candidates.length === 0) {
      const fallbackZones = {
        "A": ["B", "C"],
        "B": ["A", "C"],
        "C": ["B"],
        "F": [],  // No hi ha alternativa per temperatura controlada
        "T": [],  // No hi ha alternativa per IBCs
      };

      for (const fbZone of (fallbackZones[targetZone] || [])) {
        candidates = bins.filter(b => {
          if (b.occupied) return false;
          if (b.zone !== fbZone) return false;
          if (b.maxWeight < mat.weight) return false;
          return true;
        });
        if (candidates.length > 0) break;
      }
    }

    // Ordenar per prioritat: nivell ergonòmic (2,3 > 1,4), distància, capacitat
    candidates.sort((a, b) => {
      // Preferir nivells 2 i 3 (ergonòmics) 
      const ergA = (a.level === 2 || a.level === 3) ? 0 : 1;
      const ergB = (b.level === 2 || b.level === 3) ? 0 : 1;
      if (ergA !== ergB) return ergA - ergB;

      // Preferir més a prop del moll
      if (a.distanceFromDock !== b.distanceFromDock) {
        return a.distanceFromDock - b.distanceFromDock;
      }

      // Preferir ubicacions amb menys espai buit (optimitzar espai)
      return (a.maxWeight - mat.weight) - (b.maxWeight - mat.weight);
    });

    return candidates.slice(0, count);
  };

  // ══════════════════════════════════════════════════════════════
  //  COMPATIBILITAT ADR
  // ══════════════════════════════════════════════════════════════
  const checkADRCompatibility = (material, binCode, bins, materials, adrMatrix) => {
    if (!material.adrClass) return { compatible: true, warnings: [] };

    const targetBin = bins.find(b => b.code === binCode);
    if (!targetBin) return { compatible: true, warnings: [] };

    const warnings = [];
    const matAdr = adrMatrix[material.adrClass];
    if (!matAdr) return { compatible: true, warnings: [] };

    // Revisar ubicacions properes (mateix passadís, ±3 posicions)
    const nearbyBins = bins.filter(b =>
      b.occupied &&
      b.aisle === targetBin.aisle &&
      Math.abs(b.position - targetBin.position) <= 3
    );

    nearbyBins.forEach(nb => {
      const nearMat = materials.find(m => m.code === nb.materialCode);
      if (nearMat && nearMat.adrClass && matAdr.incompatible.includes(nearMat.adrClass)) {
        warnings.push({
          type: "INCOMPATIBLE",
          severity: "HIGH",
          binCode: nb.code,
          materialCode: nearMat.code,
          materialDesc: nearMat.desc,
          adrClass: nearMat.adrClass,
          message: `⚠️ Producte incompatible a ${nb.code}: ${nearMat.desc} (Classe ${nearMat.adrClass})`
        });
      }
    });

    return {
      compatible: warnings.length === 0,
      warnings,
      notes: matAdr.notes
    };
  };

  // ══════════════════════════════════════════════════════════════
  //  GENERAR MAPA DE SLOTTING COMPLET
  // ══════════════════════════════════════════════════════════════
  const generateSlottingMap = (materials, bins, monthlyMovements, adrMatrix, config = {}) => {
    const thresholdA = config.thresholdA || 0.80;
    const thresholdB = config.thresholdB || 0.95;

    // 1. Classificació ABC
    let classified = classifyABC(materials, thresholdA, thresholdB);

    // 2. Classificació XYZ
    classified = classifyXYZ(classified, monthlyMovements);

    // 3. Per cada material, assignar zona i trobar ubicacions
    const map = {};
    classified.forEach(mat => {
      const zone = assignZone(mat);
      const recommended = findBestBins(mat, bins, 3);
      const matrixClass = mat.abc + mat.xyz; // e.g., "AX", "BY", "CZ"

      map[mat.code] = {
        material: mat,
        abc: mat.abc,
        xyz: mat.xyz,
        matrixClass,
        cv: mat.cv,
        avgMonthly: mat.avgMonthly,
        cumulativePct: mat.cumulativePct,
        assignedZone: zone,
        recommendedBins: recommended.map(b => b.code),
        recommendedBinsDetail: recommended,
        picksPerDay: +(mat.picks12m / 250).toFixed(1), // 250 dies laborables
        monthlyPicks: mat.monthlyPicks
      };
    });

    slottingMap = map;
    materialsIndex = classified;

    return map;
  };

  // ══════════════════════════════════════════════════════════════
  //  HEATMAP DATA
  // ══════════════════════════════════════════════════════════════
  const getHeatmapData = (bins, materials) => {
    return bins.map(bin => {
      let velocity = 0;
      let adrClass = "";
      let materialDesc = "";

      if (bin.occupied && bin.materialCode) {
        const mat = materials.find(m => m.code === bin.materialCode);
        if (mat) {
          velocity = mat.picks12m;
          adrClass = mat.adrClass;
          materialDesc = mat.desc;
        }
      }

      return {
        ...bin,
        velocity,
        adrClass,
        materialDesc,
        heatLevel: velocity > 1000 ? "high" :
                   velocity > 500 ? "medium" :
                   velocity > 100 ? "low" : "none"
      };
    });
  };

  // ══════════════════════════════════════════════════════════════
  //  ESTADÍSTIQUES
  // ══════════════════════════════════════════════════════════════
  const getStatistics = (slottingMap, bins) => {
    const entries = Object.values(slottingMap);

    const abcCounts = { A: 0, B: 0, C: 0 };
    const xyzCounts = { X: 0, Y: 0, Z: 0 };
    const zoneCounts = { A: 0, B: 0, C: 0, F: 0, T: 0 };
    const matrixCounts = {};

    entries.forEach(e => {
      abcCounts[e.abc] = (abcCounts[e.abc] || 0) + 1;
      xyzCounts[e.xyz] = (xyzCounts[e.xyz] || 0) + 1;
      zoneCounts[e.assignedZone] = (zoneCounts[e.assignedZone] || 0) + 1;
      matrixCounts[e.matrixClass] = (matrixCounts[e.matrixClass] || 0) + 1;
    });

    const totalBins = bins.length;
    const occupiedBins = bins.filter(b => b.occupied).length;
    const occupancyPct = +((occupiedBins / totalBins) * 100).toFixed(1);

    const adrMaterials = entries.filter(e => e.material.adrClass).length;
    const tempControlled = entries.filter(e => e.material.tempReq === "FRES").length;

    return {
      totalMaterials: entries.length,
      abcCounts,
      xyzCounts,
      zoneCounts,
      matrixCounts,
      totalBins,
      occupiedBins,
      freeBins: totalBins - occupiedBins,
      occupancyPct,
      adrMaterials,
      tempControlled,
      avgPicksPerDay: +(entries.reduce((s, e) => s + e.picksPerDay, 0) / entries.length).toFixed(1),
    };
  };

  // ══════════════════════════════════════════════════════════════
  //  API PÚBLICA
  // ══════════════════════════════════════════════════════════════
  return {
    generateSlottingMap,
    classifyABC,
    classifyXYZ,
    assignZone,
    findBestBins,
    checkADRCompatibility,
    getHeatmapData,
    getStatistics,

    getRecommendation(materialCode, bins, materials, adrMatrix) {
      const entry = slottingMap[materialCode];
      if (!entry) return null;

      const recommended = findBestBins(entry.material, bins, 3);
      const adrChecks = recommended.map(bin => ({
        bin,
        adr: checkADRCompatibility(entry.material, bin.code, bins, materials, adrMatrix)
      }));

      return {
        ...entry,
        recommendedBins: recommended,
        adrChecks,
        hasADRIssues: adrChecks.some(c => !c.adr.compatible)
      };
    },

    getSlottingMap() {
      return slottingMap;
    },

    getMaterialsIndex() {
      return materialsIndex;
    },

    searchMaterial(query) {
      const q = query.toLowerCase().trim();
      if (!q) return [];
      return materialsIndex.filter(m =>
        m.code.includes(q) || m.desc.toLowerCase().includes(q)
      ).slice(0, 15);
    }
  };
})();
