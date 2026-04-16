/**
 * SLOTTING APP — Controlador principal de la interfície
 * Integra motor de slotting, heatmap i UI
 */

const SlottingApp = (() => {
  let slottingMap = null;
  let stats = null;
  let currentRecommendation = null;

  // ══════════════════════════════════════════════════════════════
  //  INICIALITZACIÓ
  // ══════════════════════════════════════════════════════════════
  const init = () => {
    // 1. Generar mapa de slotting
    slottingMap = SlottingEngine.generateSlottingMap(
      SampleData.materials,
      SampleData.bins,
      SampleData.monthlyMovements,
      SampleData.adrCompatibilityMatrix
    );

    stats = SlottingEngine.getStatistics(slottingMap, SampleData.bins);

    // 2. Renderitzar estadístiques
    renderStats();

    // 3. Inicialitzar heatmap
    const heatmapData = SlottingEngine.getHeatmapData(SampleData.bins, SampleData.materials);
    SlottingHeatmap.init("warehouseCanvas", "heatmapTooltip", handleBinClick);
    SlottingHeatmap.setData(heatmapData);

    // 4. Events de cerca
    setupSearch();

    // 5. Renderitzar taula de classificació
    renderClassificationTable();

    // 6. Tab navigation
    setupTabs();

    // 7. Config
    setupConfig();

    console.log("✅ Slotting App inicialitzat", stats);
  };

  // ══════════════════════════════════════════════════════════════
  //  ESTADÍSTIQUES (KPI Cards)
  // ══════════════════════════════════════════════════════════════
  const renderStats = () => {
    // KPI cards
    setElement("statTotalSku", stats.totalMaterials.toLocaleString());
    setElement("statOccupancy", stats.occupancyPct + "%");
    setElement("statFreeBins", stats.freeBins.toLocaleString());
    setElement("statAdrCount", stats.adrMaterials.toLocaleString());
    setElement("statAvgPicks", stats.avgPicksPerDay.toLocaleString());
    setElement("statTempCtrl", stats.tempControlled.toLocaleString());

    // ABC chart
    renderABCChart();

    // Matrix chart
    renderMatrixBadges();
  };

  const renderABCChart = () => {
    const container = document.getElementById("abcChart");
    if (!container) return;

    const total = stats.totalMaterials;
    const data = [
      { label: "A", count: stats.abcCounts.A, color: "#FFB300", desc: "Alta rotació" },
      { label: "B", count: stats.abcCounts.B, color: "#42A5F5", desc: "Mitja rotació" },
      { label: "C", count: stats.abcCounts.C, color: "#AB47BC", desc: "Baixa rotació" },
    ];

    let html = '<div class="abc-bars">';
    data.forEach(d => {
      const pct = ((d.count / total) * 100).toFixed(0);
      html += `
        <div class="abc-bar-row">
          <span class="abc-label" style="background:${d.color}">${d.label}</span>
          <div class="abc-bar-track">
            <div class="abc-bar-fill" style="width:${pct}%;background:${d.color}"></div>
          </div>
          <span class="abc-value">${d.count} <small>(${pct}%)</small></span>
        </div>`;
    });
    html += '</div>';
    container.innerHTML = html;

    // Animate bars
    requestAnimationFrame(() => {
      container.querySelectorAll('.abc-bar-fill').forEach(bar => {
        bar.style.transition = 'width 0.8s cubic-bezier(0.4, 0, 0.2, 1)';
      });
    });
  };

  const renderMatrixBadges = () => {
    const container = document.getElementById("matrixChart");
    if (!container) return;

    const classes = ["AX", "AY", "AZ", "BX", "BY", "BZ", "CX", "CY", "CZ"];
    const colors = {
      AX: "#F57F17", AY: "#FFB300", AZ: "#FFD54F",
      BX: "#1565C0", BY: "#42A5F5", BZ: "#90CAF9",
      CX: "#6A1B9A", CY: "#AB47BC", CZ: "#CE93D8",
    };

    let html = '<div class="matrix-grid">';
    html += '<div class="matrix-header"><span></span><span>X</span><span>Y</span><span>Z</span></div>';

    ["A", "B", "C"].forEach(abc => {
      html += `<div class="matrix-row"><span class="matrix-row-label">${abc}</span>`;
      ["X", "Y", "Z"].forEach(xyz => {
        const cls = abc + xyz;
        const count = stats.matrixCounts[cls] || 0;
        html += `<span class="matrix-cell" style="background:${colors[cls]}20;color:${colors[cls]};border:1px solid ${colors[cls]}40">${count}</span>`;
      });
      html += '</div>';
    });
    html += '</div>';
    container.innerHTML = html;
  };

  // ══════════════════════════════════════════════════════════════
  //  CERCA DE MATERIALS
  // ══════════════════════════════════════════════════════════════
  const setupSearch = () => {
    const input = document.getElementById("materialSearch");
    const results = document.getElementById("searchResults");
    if (!input || !results) return;

    let debounceTimer;

    input.addEventListener("input", (e) => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const query = e.target.value.trim();
        if (query.length < 2) {
          results.innerHTML = "";
          results.style.display = "none";
          return;
        }

        const matches = SlottingEngine.searchMaterial(query);
        if (matches.length === 0) {
          results.innerHTML = '<div class="search-item empty">Cap resultat trobat</div>';
          results.style.display = "block";
          return;
        }

        results.innerHTML = matches.map(m => {
          const entry = slottingMap[m.code];
          const abcBadge = `<span class="badge badge-${entry?.abc?.toLowerCase() || 'c'}">${entry?.abc || '?'}</span>`;
          const family = SampleData.productFamilies[m.family];
          return `
            <div class="search-item" data-code="${m.code}">
              <div class="search-item-main">
                ${abcBadge}
                <span class="search-code">${m.code}</span>
                <span class="search-desc">${m.desc}</span>
              </div>
              <div class="search-item-meta">
                <span>${family?.icon || ''} ${family?.name || m.family}</span>
                <span>${m.picks12m} picks/any</span>
                ${m.adrClass ? `<span class="adr-tag">ADR ${m.adrClass}</span>` : ''}
              </div>
            </div>`;
        }).join("");
        results.style.display = "block";

        // Click events
        results.querySelectorAll(".search-item[data-code]").forEach(item => {
          item.addEventListener("click", () => {
            selectMaterial(item.dataset.code);
            results.style.display = "none";
            input.value = "";
          });
        });
      }, 200);
    });

    // Tancar resultats en clicar fora
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".search-container")) {
        results.style.display = "none";
      }
    });

    // Enter key
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const firstResult = results.querySelector(".search-item[data-code]");
        if (firstResult) {
          selectMaterial(firstResult.dataset.code);
          results.style.display = "none";
          input.value = "";
        }
      }
    });
  };

  // ══════════════════════════════════════════════════════════════
  //  SELECCIÓ DE MATERIAL → RECOMANACIÓ
  // ══════════════════════════════════════════════════════════════
  const selectMaterial = (code) => {
    const entry = slottingMap[code];
    if (!entry) return;

    currentRecommendation = SlottingEngine.getRecommendation(
      code,
      SampleData.bins,
      SampleData.materials,
      SampleData.adrCompatibilityMatrix
    );

    renderRecommendation(currentRecommendation);

    // Highlight al heatmap
    const binCodes = currentRecommendation.recommendedBins.map(b => b.code);
    SlottingHeatmap.highlightBins(binCodes);

    // Scroll fins a la secció
    document.getElementById("recommendationSection")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const renderRecommendation = (rec) => {
    const section = document.getElementById("recommendationSection");
    if (!section) return;

    const mat = rec.material;
    const family = SampleData.productFamilies[mat.family];
    const zoneInfo = {
      A: { medal: "🥇", name: "GOLD", class: "zone-gold" },
      B: { medal: "🥈", name: "SILVER", class: "zone-silver" },
      C: { medal: "🥉", name: "BRONZE", class: "zone-bronze" },
      F: { medal: "❄️", name: "FRESC", class: "zone-fresh" },
      T: { medal: "📦", name: "TERRA", class: "zone-ground" },
    };
    const zone = zoneInfo[rec.assignedZone] || zoneInfo.C;

    // Material info
    let html = `
      <div class="rec-material-card">
        <div class="rec-material-header">
          <div class="rec-material-icon">${family?.icon || '📦'}</div>
          <div class="rec-material-info">
            <h3>${mat.code} — ${mat.desc}</h3>
            <div class="rec-material-tags">
              <span class="badge badge-${rec.abc.toLowerCase()}">${rec.abc}</span>
              <span class="badge badge-xyz">${rec.xyz}</span>
              <span class="tag">${family?.name || mat.family}</span>
              <span class="tag">${mat.packaging} · ${mat.weight} ${mat.uom}</span>
              <span class="tag">${rec.picksPerDay} picks/dia</span>
              ${mat.adrClass ? `<span class="adr-tag">⚠ ADR Classe ${mat.adrClass} (GE ${mat.adrGroup})</span>` : ''}
              ${mat.tempReq === 'FRES' ? '<span class="temp-tag">❄️ Temp. controlada</span>' : ''}
            </div>
          </div>
        </div>
      </div>`;

    // Ubicació principal
    if (rec.recommendedBins.length > 0) {
      const mainBin = rec.recommendedBins[0];
      html += `
        <div class="rec-main-location ${zone.class}">
          <div class="rec-zone-badge">${zone.medal}<br><strong>${zone.name}</strong></div>
          <div class="rec-location-detail">
            <div class="rec-bin-code">${mainBin.code}</div>
            <div class="rec-bin-desc">
              Zona ${mainBin.zone} · Passadís ${mainBin.aisle} · Posició ${mainBin.position} · Nivell ${mainBin.level}
            </div>
            <div class="rec-bin-capacity">
              Capacitat disponible: ${mainBin.maxWeight - mainBin.currentWeight} kg
              <span class="capacity-ok">✅</span>
            </div>
          </div>
        </div>`;

      // Alternatives
      if (rec.recommendedBins.length > 1) {
        html += '<div class="rec-alternatives"><h4>📋 Alternatives:</h4><div class="rec-alt-list">';
        rec.recommendedBins.slice(1).forEach((bin, i) => {
          const altZone = zoneInfo[bin.zone] || zoneInfo.C;
          html += `
            <div class="rec-alt-item" data-bin="${bin.code}">
              <span class="rec-alt-medal">${altZone.medal}</span>
              <span class="rec-alt-code">${bin.code}</span>
              <span class="rec-alt-cap">${bin.maxWeight - bin.currentWeight} kg lliures</span>
            </div>`;
        });
        html += '</div></div>';
      }
    } else {
      html += `
        <div class="rec-no-location">
          <span class="icon">⚠️</span>
          <p>No s'han trobat ubicacions disponibles per a aquest material.</p>
          <p>Cal alliberar espai a la ${zone.name} o revisar la configuració de zones.</p>
        </div>`;
    }

    // Alertes ADR
    if (rec.hasADRIssues) {
      html += '<div class="rec-adr-warnings"><h4>⚠️ Alertes de Compatibilitat ADR:</h4>';
      rec.adrChecks.forEach(check => {
        check.adr.warnings.forEach(w => {
          html += `<div class="adr-warning-item">${w.message}</div>`;
        });
      });
      if (rec.adrChecks[0]?.adr.notes) {
        html += `<div class="adr-note">ℹ️ ${rec.adrChecks[0].adr.notes}</div>`;
      }
      html += '</div>';
    }

    // Botons d'acció
    html += `
      <div class="rec-actions">
        <button class="btn btn-primary" id="btnConfirmLocation" onclick="SlottingApp.confirmPlacement()">
          ✅ Confirmar Ubicació
        </button>
        <button class="btn btn-secondary" id="btnManualLocation" onclick="SlottingApp.showManualInput()">
          📝 Ubicació Manual
        </button>
        <button class="btn btn-ghost" id="btnClearRec" onclick="SlottingApp.clearRecommendation()">
          ✕ Netejar
        </button>
      </div>`;

    section.innerHTML = html;
    section.style.display = "block";

    // Events per alternatives
    section.querySelectorAll(".rec-alt-item").forEach(item => {
      item.addEventListener("click", () => {
        SlottingHeatmap.selectBin(item.dataset.bin);
      });
    });
  };

  // ══════════════════════════════════════════════════════════════
  //  TAULA DE CLASSIFICACIÓ
  // ══════════════════════════════════════════════════════════════
  const renderClassificationTable = () => {
    const tbody = document.getElementById("classificationBody");
    if (!tbody) return;

    const entries = Object.values(slottingMap)
      .sort((a, b) => b.material.picks12m - a.material.picks12m);

    tbody.innerHTML = entries.map(e => {
      const mat = e.material;
      const family = SampleData.productFamilies[mat.family];
      const bins = e.recommendedBins.join(", ") || "—";

      return `
        <tr class="clickable-row" data-code="${mat.code}">
          <td><strong>${mat.code}</strong></td>
          <td>${mat.desc}</td>
          <td><span class="badge badge-${e.abc.toLowerCase()}">${e.abc}</span></td>
          <td><span class="badge badge-xyz">${e.xyz}</span></td>
          <td>${e.matrixClass}</td>
          <td class="text-right">${mat.picks12m.toLocaleString()}</td>
          <td class="text-right">${e.picksPerDay}</td>
          <td>${e.assignedZone}</td>
          <td class="bin-cell">${bins}</td>
          <td>${mat.adrClass ? `<span class="adr-tag">Cl.${mat.adrClass}</span>` : '—'}</td>
        </tr>`;
    }).join("");

    // Click per seleccionar material
    tbody.querySelectorAll('.clickable-row').forEach(row => {
      row.addEventListener('click', () => {
        selectMaterial(row.dataset.code);
      });
    });
  };

  // ══════════════════════════════════════════════════════════════
  //  TABS
  // ══════════════════════════════════════════════════════════════
  const setupTabs = () => {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.tab;

        // Deactivar tots
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));

        // Activar el seleccionat
        btn.classList.add('active');
        document.getElementById(target)?.classList.add('active');

        // Re-render heatmap si cal
        if (target === 'tabHeatmap') {
          setTimeout(() => SlottingHeatmap.resizeCanvas(), 100);
        }
      });
    });
  };

  // ══════════════════════════════════════════════════════════════
  //  CONFIGURACIÓ
  // ══════════════════════════════════════════════════════════════
  const setupConfig = () => {
    // Botó recalcular (paràmetres ABC)
    const btnRecalc = document.getElementById("btnRecalculate");
    if (btnRecalc) {
      btnRecalc.addEventListener("click", () => {
        recalculate();
        showToast("✅ Slotting recalculat amb èxit");
      });
    }

    // Botó importar SAP
    const btnImport = document.getElementById("btnImportSAP");
    if (btnImport) {
      btnImport.addEventListener("click", () => importSAP());
    }

    // Botó tornar a demo
    const btnSample = document.getElementById("btnUseSample");
    if (btnSample) {
      btnSample.addEventListener("click", () => {
        recalculate(SampleData.materials, SampleData.monthlyMovements);
        setImportStatus("demo", "Dades de demostració actives");
        showToast("🔄 Tornat a dades de demostració");
      });
    }
  };

  // ── Importació SAP ──
  const importSAP = async () => {
    const fileMB51 = document.getElementById("fileMB51")?.files[0];
    const fileMB52 = document.getElementById("fileMB52")?.files[0];

    if (!fileMB51) {
      showToast("⚠️ Cal seleccionar el fitxer MB51");
      return;
    }

    setImportStatus("loading", "Llegint fitxers...");

    try {
      // Carregar MB51 (obligatori)
      const n51 = await SapImporter.loadMB51(fileMB51);
      let statusMsg = `MB51: ${n51} files`;

      // Carregar MB52 (opcional)
      if (fileMB52) {
        const n52 = await SapImporter.loadMB52(fileMB52);
        statusMsg += ` · MB52: ${n52} files`;
      }

      // Construir materials
      const { materials, warnings } = SapImporter.buildMaterials();
      if (!materials.length) {
        setImportStatus("error", "No s'han trobat materials al magatzem 1010");
        showToast("❌ Cap material trobat al magatzem 1010");
        return;
      }

      // Construir moviments mensuals
      const { monthlyMovements, months } = SapImporter.buildMonthlyMovements(materials);

      // Estadístiques d'importació
      const impStats = SapImporter.getImportStats();
      const period = `${impStats.periodFrom} → ${impStats.periodTo}`;

      statusMsg += ` · ${materials.length} materials · Període: ${period}`;
      if (months && months.length < 3) {
        statusMsg += ` · ⚠️ Menys de 3 mesos: XYZ poc fiable`;
      }
      if (warnings.length) {
        console.warn("Avisos importació:", warnings);
      }

      // Recalcular slotting amb dades SAP
      recalculate(materials, monthlyMovements.length ? monthlyMovements : null);
      setImportStatus("ok", `✅ Dades SAP importades — ${statusMsg}`);
      showToast(`✅ ${materials.length} materials importats de SAP`);

    } catch (err) {
      console.error("Error importació SAP:", err);
      setImportStatus("error", `Error llegint fitxer: ${err.message}`);
      showToast("❌ Error llegint el fitxer Excel");
    }
  };

  // ── Recalcular slotting (amb les dades actives) ──
  const recalculate = (materials, monthlyMovements) => {
    const mats    = materials        || SampleData.materials;
    const monthly = monthlyMovements || SampleData.monthlyMovements;
    const thresholdA = parseFloat(document.getElementById("cfgThresholdA")?.value || 80) / 100;
    const thresholdB = parseFloat(document.getElementById("cfgThresholdB")?.value || 95) / 100;

    slottingMap = SlottingEngine.generateSlottingMap(
      mats,
      SampleData.bins,
      monthly,
      SampleData.adrCompatibilityMatrix,
      { thresholdA, thresholdB }
    );

    stats = SlottingEngine.getStatistics(slottingMap, SampleData.bins);
    renderStats();
    renderClassificationTable();

    // Actualitzar heatmap
    const heatmapData = SlottingEngine.getHeatmapData(SampleData.bins, mats);
    SlottingHeatmap.setData(heatmapData);
  };

  // ── Banner d'estat d'importació ──
  const setImportStatus = (type, msg) => {
    const el = document.getElementById("importStatus");
    if (!el) return;
    const styles = {
      ok:      "background:#e8f5e9;border:1px solid #a5d6a7;color:#2e7d32;",
      error:   "background:#ffebee;border:1px solid #ef9a9a;color:#c62828;",
      loading: "background:#e3f2fd;border:1px solid #90caf9;color:#1565c0;",
      demo:    "background:#fff8e1;border:1px solid #ffe082;color:#f57f17;",
    };
    el.style.cssText = `padding:10px 14px;border-radius:6px;font-size:0.85rem;${styles[type] || ""}`;
    el.textContent = msg;
    el.style.display = "block";
  };

  // ══════════════════════════════════════════════════════════════
  //  ACCIONS
  // ══════════════════════════════════════════════════════════════
  const confirmPlacement = () => {
    if (!currentRecommendation) return;
    const mat = currentRecommendation.material;
    const bin = currentRecommendation.recommendedBins[0];
    showToast(`✅ ${mat.code} ubicat a ${bin?.code || 'N/A'}`);
    clearRecommendation();
  };

  const showManualInput = () => {
    const binCode = prompt("Introdueix el codi d'ubicació manual:");
    if (binCode) {
      showToast(`📝 Ubicació manual registrada: ${binCode}`);
      clearRecommendation();
    }
  };

  const clearRecommendation = () => {
    currentRecommendation = null;
    const section = document.getElementById("recommendationSection");
    if (section) {
      section.innerHTML = "";
      section.style.display = "none";
    }
    SlottingHeatmap.clearHighlight();
  };

  const handleBinClick = (bin) => {
    console.log("Bin clicked:", bin);
  };

  // ══════════════════════════════════════════════════════════════
  //  UTILS
  // ══════════════════════════════════════════════════════════════
  const setElement = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };

  const showToast = (message) => {
    const toast = document.createElement("div");
    toast.className = "toast-notification";
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  };

  // ══════════════════════════════════════════════════════════════
  //  API PÚBLICA
  // ══════════════════════════════════════════════════════════════
  return {
    init,
    selectMaterial,
    confirmPlacement,
    showManualInput,
    clearRecommendation,
  };
})();

// Inicialitzar quan el DOM estigui llest
document.addEventListener("DOMContentLoaded", SlottingApp.init);
