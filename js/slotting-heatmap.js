/**
 * SLOTTING HEATMAP — Visualització interactiva del magatzem
 * Renderitzat en Canvas per rendiment amb moltes ubicacions
 */

const SlottingHeatmap = (() => {
  let canvas = null;
  let ctx = null;
  let binData = [];
  let hoveredBin = null;
  let selectedBin = null;
  let highlightedBins = [];
  let tooltip = null;
  let onBinClick = null;

  // Dimensions i layout
  const CONFIG = {
    cellSize: 18,
    cellGap: 2,
    aisleGap: 24,
    zoneGap: 36,
    levelGap: 4,
    padding: 40,
    labelWidth: 70,
    levelLabelHeight: 20,
    cornerRadius: 3,
  };

  // Colors per zona
  const ZONE_COLORS = {
    A: { bg: "#FFF8E1", border: "#FFB300", label: "#F57F17", name: "Gold" },
    B: { bg: "#E3F2FD", border: "#42A5F5", label: "#1565C0", name: "Silver" },
    C: { bg: "#F3E5F5", border: "#AB47BC", label: "#6A1B9A", name: "Bronze" },
    F: { bg: "#E0F7FA", border: "#26C6DA", label: "#00838F", name: "Fresc" },
    T: { bg: "#EFEBE9", border: "#8D6E63", label: "#4E342E", name: "Terra" },
  };

  // Colors per velocitat (heatmap)
  const HEAT_COLORS = {
    high:   "#E53935",  // Vermell — molt alta rotació
    medium: "#FB8C00",  // Taronja — mitja rotació
    low:    "#43A047",  // Verd — baixa rotació
    none:   "#E0E0E0",  // Gris — buit
  };

  // ══════════════════════════════════════════════════════════════
  //  INICIALITZACIÓ
  // ══════════════════════════════════════════════════════════════
  const init = (canvasId, tooltipId, clickCallback) => {
    canvas = document.getElementById(canvasId);
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    tooltip = document.getElementById(tooltipId);
    onBinClick = clickCallback;

    // Events
    canvas.addEventListener("mousemove", handleMouseMove);
    canvas.addEventListener("click", handleClick);
    canvas.addEventListener("mouseleave", () => {
      hoveredBin = null;
      if (tooltip) tooltip.style.display = "none";
      render();
    });

    // Responsiu
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
  };

  const resizeCanvas = () => {
    if (!canvas) return;
    const container = canvas.parentElement;
    canvas.width = container.clientWidth - 4;
    canvas.height = Math.max(420, container.clientHeight);
    render();
  };

  // ══════════════════════════════════════════════════════════════
  //  CÀLCUL DE POSICIONS
  // ══════════════════════════════════════════════════════════════
  const calculateLayout = () => {
    if (!binData.length) return [];

    // Agrupar per zona i passadís
    const zones = {};
    binData.forEach(bin => {
      if (!zones[bin.zone]) zones[bin.zone] = {};
      if (!zones[bin.zone][bin.aisle]) zones[bin.zone][bin.aisle] = [];
      zones[bin.zone][bin.aisle].push(bin);
    });

    const positions = [];
    const cell = CONFIG.cellSize;
    const gap = CONFIG.cellGap;
    let yOffset = CONFIG.padding + CONFIG.levelLabelHeight;

    const zoneOrder = ["A", "B", "C", "F", "T"];

    zoneOrder.forEach(zoneId => {
      if (!zones[zoneId]) return;
      const zoneAisles = zones[zoneId];
      const aisleKeys = Object.keys(zoneAisles).sort();

      // Zone label
      positions.push({
        type: "zone-label",
        zone: zoneId,
        x: 8,
        y: yOffset,
        text: `${ZONE_COLORS[zoneId]?.name || zoneId}`
      });

      yOffset += 22;

      aisleKeys.forEach(aisleId => {
        const aisleBins = zoneAisles[aisleId];

        // Trobar dimensions del passadís
        const maxPos = Math.max(...aisleBins.map(b => b.position));
        const maxLvl = Math.max(...aisleBins.map(b => b.level));

        // Label del passadís
        positions.push({
          type: "aisle-label",
          x: 8,
          y: yOffset + (maxLvl * (cell + gap)) / 2,
          text: `P${aisleId}`
        });

        // Ubicacions del passadís
        aisleBins.forEach(bin => {
          const x = CONFIG.labelWidth + (bin.position - 1) * (cell + gap);
          const y = yOffset + (bin.level - 1) * (cell + gap);

          positions.push({
            type: "bin",
            bin,
            x, y,
            w: cell,
            h: cell
          });
        });

        yOffset += maxLvl * (cell + gap) + CONFIG.aisleGap;
      });

      yOffset += CONFIG.zoneGap - CONFIG.aisleGap;
    });

    return positions;
  };

  // ══════════════════════════════════════════════════════════════
  //  RENDERITZAT
  // ══════════════════════════════════════════════════════════════
  const render = () => {
    if (!ctx || !canvas) return;

    const positions = calculateLayout();
    const w = canvas.width;
    const h = canvas.height;

    // Clear
    ctx.clearRect(0, 0, w, h);

    // Fons
    ctx.fillStyle = "#FAFBFC";
    ctx.fillRect(0, 0, w, h);

    positions.forEach(item => {
      if (item.type === "zone-label") {
        const zc = ZONE_COLORS[item.zone] || {};
        ctx.fillStyle = zc.label || "#333";
        ctx.font = "bold 13px 'Inter', 'Segoe UI', sans-serif";
        ctx.textBaseline = "middle";
        ctx.fillText(`● ${item.text}`, item.x, item.y);
      }
      else if (item.type === "aisle-label") {
        ctx.fillStyle = "#78909C";
        ctx.font = "11px 'Inter', 'Segoe UI', sans-serif";
        ctx.textBaseline = "middle";
        ctx.fillText(item.text, item.x, item.y);
      }
      else if (item.type === "bin") {
        drawBin(item);
      }
    });
  };

  const drawBin = (item) => {
    const { bin, x, y, w, h } = item;
    const r = CONFIG.cornerRadius;

    // Color base segons velocitat
    let color;
    if (!bin.occupied) {
      color = "#F5F5F5";
    } else {
      color = HEAT_COLORS[bin.heatLevel] || HEAT_COLORS.none;
    }

    // Highlight si és recomanat
    const isHighlighted = highlightedBins.includes(bin.code);
    const isHovered = hoveredBin && hoveredBin.code === bin.code;
    const isSelected = selectedBin && selectedBin.code === bin.code;

    // Fons
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();

    // Vora
    if (isSelected) {
      ctx.strokeStyle = "#1565C0";
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (isHighlighted) {
      ctx.strokeStyle = "#FFD600";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Pols animat
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = "#FFD600";
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (isHovered) {
      ctx.strokeStyle = "#333";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.strokeStyle = bin.occupied ? "rgba(0,0,0,0.12)" : "rgba(0,0,0,0.06)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Indicador ADR
    if (bin.adrClass) {
      ctx.fillStyle = "#FF5722";
      ctx.beginPath();
      ctx.arc(x + w - 3, y + 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  // ══════════════════════════════════════════════════════════════
  //  INTERACCIÓ
  // ══════════════════════════════════════════════════════════════
  const handleMouseMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const positions = calculateLayout();
    let found = null;

    for (const item of positions) {
      if (item.type === "bin") {
        if (mx >= item.x && mx <= item.x + item.w &&
            my >= item.y && my <= item.y + item.h) {
          found = item.bin;
          break;
        }
      }
    }

    if (found !== hoveredBin) {
      hoveredBin = found;
      canvas.style.cursor = found ? "pointer" : "default";

      if (found && tooltip) {
        showTooltip(e, found);
      } else if (tooltip) {
        tooltip.style.display = "none";
      }

      render();
    }
  };

  const handleClick = (e) => {
    if (hoveredBin) {
      selectedBin = hoveredBin;
      if (onBinClick) onBinClick(hoveredBin);
      render();
    }
  };

  const showTooltip = (e, bin) => {
    if (!tooltip) return;

    let html = `<strong>${bin.code}</strong><br>`;
    html += `Zona: ${bin.zoneName || bin.zone}<br>`;

    if (bin.occupied) {
      html += `<span style="color:#1565C0">● Ocupat</span><br>`;
      html += `Material: ${bin.materialCode}<br>`;
      if (bin.materialDesc) {
        html += `<small>${bin.materialDesc}</small><br>`;
      }
      html += `Pes: ${bin.currentWeight}/${bin.maxWeight} kg<br>`;
      if (bin.adrClass) {
        html += `<span style="color:#E53935">⚠ ADR Classe ${bin.adrClass}</span>`;
      }
    } else {
      html += `<span style="color:#43A047">● Lliure</span><br>`;
      html += `Cap. màx: ${bin.maxWeight} kg`;
    }

    tooltip.innerHTML = html;
    tooltip.style.display = "block";
    tooltip.style.left = (e.clientX + 12) + "px";
    tooltip.style.top = (e.clientY - 10) + "px";
  };

  // ══════════════════════════════════════════════════════════════
  //  API PÚBLICA
  // ══════════════════════════════════════════════════════════════
  return {
    init,

    setData(data) {
      binData = data;
      render();
    },

    highlightBins(binCodes) {
      highlightedBins = binCodes || [];
      render();
    },

    clearHighlight() {
      highlightedBins = [];
      selectedBin = null;
      render();
    },

    selectBin(binCode) {
      selectedBin = binData.find(b => b.code === binCode) || null;
      render();
    },

    getCanvas() { return canvas; },
    render,
    resizeCanvas,
  };
})();
