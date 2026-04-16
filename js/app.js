/**
 * APP — Controlador principal Fase 1: Rotació de Materials
 */

const App = (() => {

  let _classified = [];
  let _dateMin    = null;
  let _dateMax    = null;
  let _filtered   = [];

  // ══════════════════════════════════════════════════════════════
  //  INIT
  // ══════════════════════════════════════════════════════════════
  const init = () => {
    document.getElementById("btnImport")
      .addEventListener("click", handleImport);

    document.getElementById("btnReclassify")
      .addEventListener("click", reclassify);

    document.getElementById("threshFast")
      .addEventListener("input", (e) => {
        document.getElementById("threshFastVal").textContent = e.target.value;
      });

    document.getElementById("threshSlow")
      .addEventListener("input", (e) => {
        document.getElementById("threshSlowVal").textContent = e.target.value;
      });

    document.getElementById("searchBox")
      .addEventListener("input", renderTable);

    document.getElementById("filterClass")
      .addEventListener("change", renderTable);

    document.getElementById("btnExport")
      .addEventListener("click", exportCSV);
  };

  // ══════════════════════════════════════════════════════════════
  //  IMPORTAR
  // ══════════════════════════════════════════════════════════════
  const handleImport = async () => {
    const file = document.getElementById("fileMB51").files[0];
    if (!file) {
      showStatus("warning", "Selecciona un fitxer MB51 primer.");
      return;
    }

    showStatus("loading", "⏳ Llegint fitxer...");
    document.getElementById("btnImport").disabled = true;

    try {
      const nRows = await SapImporter.loadMB51(file);
      showStatus("loading", `⏳ Processant ${nRows.toLocaleString()} línies...`);

      const { items, dateMin, dateMax } = SapImporter.buildAggregation();
      _dateMin = dateMin;
      _dateMax = dateMax;

      if (!items.length) {
        showStatus("error", "No s'han trobat sortides (601) als magatzems 1010/101X.");
        document.getElementById("btnImport").disabled = false;
        return;
      }

      // Classificar amb llindars per defecte
      _classified = RotationEngine.classify(items, dateMin, dateMax);

      const dist = RotationEngine.getDistribution(_classified);
      const fmt  = (d) => d ? d.toLocaleDateString("ca-ES", { day:"2-digit", month:"2-digit", year:"numeric" }) : "—";
      const weeks = RotationEngine.weeksBetween(dateMin, dateMax).toFixed(1);

      showStatus("ok",
        `✅ ${nRows.toLocaleString()} línies importades · ` +
        `${items.length} materials · ` +
        `Període: ${fmt(dateMin)} – ${fmt(dateMax)} (${weeks} setmanes)`
      );

      // Actualitzar badge header
      const badge = document.getElementById("dataSourceBadge");
      badge.innerHTML = `<span class="status-dot" style="background:#43a047"></span><span>SAP MB51</span>`;

      renderKPIs(dist, weeks);
      document.getElementById("kpiSection").style.display = "block";
      renderTable();

      // Suggerir llindars basats en percentils reals
      suggestThresholds(dist);

    } catch (err) {
      console.error(err);
      showStatus("error", `Error llegint el fitxer: ${err.message}`);
    }

    document.getElementById("btnImport").disabled = false;
  };

  // ══════════════════════════════════════════════════════════════
  //  RECALCULAR AMB NOUS LLINDARS
  // ══════════════════════════════════════════════════════════════
  const reclassify = () => {
    if (!_classified.length) return;
    const threshFast = parseFloat(document.getElementById("threshFast").value);
    const threshSlow = parseFloat(document.getElementById("threshSlow").value);

    if (threshSlow >= threshFast) {
      showToast("⚠️ El llindar Slow ha de ser menor que el Fast");
      return;
    }

    const { items } = SapImporter.buildAggregation();
    _classified = RotationEngine.classify(items, _dateMin, _dateMax, threshFast, threshSlow);
    const dist  = RotationEngine.getDistribution(_classified);
    const weeks = RotationEngine.weeksBetween(_dateMin, _dateMax).toFixed(1);
    renderKPIs(dist, weeks);
    renderTable();
    showToast("✅ Classificació actualitzada");
  };

  // ══════════════════════════════════════════════════════════════
  //  KPIs
  // ══════════════════════════════════════════════════════════════
  const renderKPIs = (dist, weeks) => {
    const fmt = (d) => d ? d.toLocaleDateString("ca-ES", { day:"2-digit", month:"2-digit", year:"numeric" }) : "—";
    setEl("kpiTotal",  dist.total.toLocaleString());
    setEl("kpiFast",   dist.counts.FAST.toLocaleString());
    setEl("kpiMedium", dist.counts.MEDIUM.toLocaleString());
    setEl("kpiSlow",   dist.counts.SLOW.toLocaleString());
    setEl("kpiPeriod", `${fmt(_dateMin)} – ${fmt(_dateMax)}`);
    setEl("kpiWeeks",  weeks);
  };

  // ══════════════════════════════════════════════════════════════
  //  SUGGERIR LLINDARS (percentil 25 i 75)
  // ══════════════════════════════════════════════════════════════
  const suggestThresholds = (dist) => {
    // Fast  = top 25% → p25
    // Slow  = bottom 25% (p75 de la llista ordenada desc) → p75
    const fast = Math.max(0.1, +dist.p25.toFixed(2));
    const slow = Math.max(0.05, +dist.p75.toFixed(2));

    if (slow < fast) {
      document.getElementById("threshFast").value = fast;
      document.getElementById("threshFastVal").textContent = fast;
      document.getElementById("threshSlow").value = slow;
      document.getElementById("threshSlowVal").textContent = slow;
    }
  };

  // ══════════════════════════════════════════════════════════════
  //  TAULA
  // ══════════════════════════════════════════════════════════════
  const renderTable = () => {
    const search = (document.getElementById("searchBox").value || "").toLowerCase().trim();
    const filter = document.getElementById("filterClass").value;

    _filtered = _classified.filter(item => {
      if (filter && item.rotation !== filter) return false;
      if (search && !item.material.includes(search) && !item.desc.toLowerCase().includes(search)) return false;
      return true;
    });

    const rotConfig = {
      FAST:   { label: "🔴 Fast",   color: "#e53935", bg: "#ffebee" },
      MEDIUM: { label: "🟠 Medium", color: "#fb8c00", bg: "#fff3e0" },
      SLOW:   { label: "🟢 Slow",   color: "#43a047", bg: "#e8f5e9" },
    };

    const tbody = document.getElementById("rotationBody");
    tbody.innerHTML = _filtered.map(item => {
      const r = rotConfig[item.rotation];
      return `
        <tr>
          <td><strong>${item.material}</strong></td>
          <td>${item.desc}</td>
          <td style="text-align:center">
            <span style="
              display:inline-block; padding:3px 10px; border-radius:12px;
              font-size:0.78rem; font-weight:600;
              background:${r.bg}; color:${r.color}; border:1px solid ${r.color}40;
            ">${r.label}</span>
          </td>
          <td style="text-align:right">${item.lines601.toLocaleString()}</td>
          <td style="text-align:right">${item.sortidesPerWeek}</td>
          <td style="text-align:right">${item.daysActive}</td>
          <td style="text-align:right">${item.kgNets.toLocaleString("ca-ES", {maximumFractionDigits:1})}</td>
        </tr>`;
    }).join("");

    setEl("tableFooter",
      `Mostrant ${_filtered.length.toLocaleString()} de ${_classified.length.toLocaleString()} materials`
    );
  };

  // ══════════════════════════════════════════════════════════════
  //  EXPORTAR CSV
  // ══════════════════════════════════════════════════════════════
  const exportCSV = () => {
    if (!_filtered.length) return;

    const header = ["Codi","Descripcio","Rotacio","Linies_601","Sortides_setmana","Dies_actiu","Total_KG"];
    const rows   = _filtered.map(i => [
      i.material,
      `"${i.desc.replace(/"/g, "'")}"`,
      i.rotation,
      i.lines601,
      i.sortidesPerWeek,
      i.daysActive,
      i.kgNets,
    ]);

    const csv  = [header, ...rows].map(r => r.join(";")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href     = url;
    a.download = `rotacio_materials_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ══════════════════════════════════════════════════════════════
  //  UTILS
  // ══════════════════════════════════════════════════════════════
  const setEl = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  const showStatus = (type, msg) => {
    const el = document.getElementById("importStatus");
    if (!el) return;
    const styles = {
      ok:      "background:#e8f5e9;border:1px solid #a5d6a7;color:#2e7d32;",
      error:   "background:#ffebee;border:1px solid #ef9a9a;color:#c62828;",
      loading: "background:#e3f2fd;border:1px solid #90caf9;color:#1565c0;",
      warning: "background:#fff8e1;border:1px solid #ffe082;color:#f57f17;",
    };
    el.style.cssText = `padding:10px 14px;border-radius:6px;font-size:0.85rem;${styles[type]||""}`;
    el.textContent   = msg;
    el.style.display = "block";
  };

  const showToast = (msg) => {
    const t = document.createElement("div");
    t.className   = "toast-notification";
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 300); }, 3000);
  };

  return { init };

})();

document.addEventListener("DOMContentLoaded", App.init);
