/* ============================================================
   RENDER
   Όλη η σχεδίαση σε SVG (καλώδια, ίνες, γραμμές κόλλησης) +
   το drag & drop των καλωδίων. Αν κάτι δεν "φαίνεται" σωστά
   στον χάρτη, το πρόβλημα είναι πιθανότατα εδώ.
   Δεν αλλάζει state.cables/state.splices (αυτό είναι δουλειά
   του model.js) — απλά τα διαβάζει και τα ζωγραφίζει.
   ============================================================ */

function svgEl(tag, attrs) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
}

function getSvgPoint(evt) {
  const pt = svg.createSVGPoint();
  pt.x = evt.clientX;
  pt.y = evt.clientY;
  const ctm = svg.getScreenCTM().inverse();
  return pt.matrixTransform(ctm);
}

// ------------------------------------------------------------
// Splice hover tooltip (follows the mouse, shows "Καλώδιο Α (χρώμα)
// ↔ Καλώδιο Β (χρώμα)" while hovering over a splice line)
// ------------------------------------------------------------
function showSpliceTooltip(text, evt) {
  spliceTooltip.textContent = text;
  spliceTooltip.classList.remove("hidden");
  moveSpliceTooltip(evt);
}
function moveSpliceTooltip(evt) {
  spliceTooltip.style.left = evt.clientX + "px";
  spliceTooltip.style.top = evt.clientY + "px";
}
function hideSpliceTooltip() {
  spliceTooltip.classList.add("hidden");
}

// ------------------------------------------------------------
// Drag & drop cables (click without moving opens settings)
// ------------------------------------------------------------
let dragState = null;
const DRAG_THRESHOLD = 4; // svg units

function startCableDrag(e, cableId) {
  e.stopPropagation();
  e.preventDefault();
  const pt = getSvgPoint(e);
  const cable = getCable(cableId);
  dragState = {
    cableId: cableId,
    startX: pt.x, startY: pt.y,
    origX: cable.x, origY: cable.y,
    moved: false,
  };
  document.addEventListener("pointermove", onCableDragMove);
  document.addEventListener("pointerup", onCableDragEnd);
}

// Πόσο κοντά (σε svg units) πρέπει να έρθει το καλώδιο στην ευθυγράμμιση
// για να "κολλήσει" (sticky snap) μόνο του. Αρκετά γενναιόδωρο ώστε να
// δουλεύει άνετα και με το δάχτυλο σε κινητό, όχι μόνο με ποντίκι.
const ALIGN_SNAP_THRESHOLD = 10;

// Αν το καλώδιο που σέρνουμε έχει κόλληση (splice) με άλλο καλώδιο της
// ΙΔΙΑΣ κατεύθυνσης (και τα δύο landscape ή και τα δύο portrait), αυτές
// οι κολλήσεις σχεδιάζονται με μια "γωνία" (bend) στη μέση (βλ. axisA===axisB
// στο drawSplices παρακάτω). Η γωνία εξαφανίζεται (η γραμμή γίνεται τελείως
// ίσια) ΜΟΝΟ όταν το πραγματικό σημείο σύνδεσης της ίνας μας (fiberPoint)
// πέσει ακριβώς πάνω στο αντίστοιχο σημείο του άλλου καλωδιού πάνω στον
// άξονα που "κινείται" με στήλη/σειρά (x για landscape, y για portrait) —
// ΟΧΙ στην σταθερή άκρη του block. Εδώ υπολογίζουμε πόσο μας λείπει για να
// τα δύο σημεία συμπέσουν πάνω σε αυτόν τον άξονα και κάνουμε snap εκεί.
// Δεν αλλάζει τίποτα άλλο εκτός από cable.x/y.
function computeCableAlignSnap(cable) {
  const horizontal = isHorizontalCable(cable);
  const relevant = state.splices.filter(s => s.a.cableId === cable.id || s.b.cableId === cable.id);

  for (const s of relevant) {
    const isA = s.a.cableId === cable.id;
    const mySide = isA ? s.a : s.b;
    const otherSide = isA ? s.b : s.a;
    const other = getCable(otherSide.cableId);
    if (!other) continue;
    if (isHorizontalCable(other) !== horizontal) continue; // πρέπει ίδιος άξονας (αλλιώς δεν υπάρχει "γωνία" να ισιώσει)

    const myPoint = fiberPoint(cable.id, mySide.fiberIndex);
    const otherPoint = fiberPoint(other.id, otherSide.fiberIndex);

    if (horizontal) {
      const diff = otherPoint.x - myPoint.x; // πόσο μας λείπει στο x για να ευθυγραμμιστούν οι στήλες
      if (Math.abs(diff) <= ALIGN_SNAP_THRESHOLD) {
        return { axis: "x", value: Math.max(0, cable.x + diff) };
      }
    } else {
      const diff = otherPoint.y - myPoint.y; // πόσο μας λείπει στο y για να ευθυγραμμιστούν οι σειρές
      if (Math.abs(diff) <= ALIGN_SNAP_THRESHOLD) {
        return { axis: "y", value: Math.max(0, cable.y + diff) };
      }
    }
  }
  return null;
}

function onCableDragMove(e) {
  if (!dragState) return;
  const pt = getSvgPoint(e);
  const dx = pt.x - dragState.startX;
  const dy = pt.y - dragState.startY;
  if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
    dragState.moved = true;
  }
  if (dragState.moved) {
    const cable = getCable(dragState.cableId);
    cable.x = Math.max(0, dragState.origX + dx);
    cable.y = Math.max(0, dragState.origY + dy);

    const snap = computeCableAlignSnap(cable);
    if (snap) {
      if (snap.axis === "y") cable.y = snap.value;
      else cable.x = snap.value;
    }

    render();
  }
}

function onCableDragEnd(e) {
  document.removeEventListener("pointermove", onCableDragMove);
  document.removeEventListener("pointerup", onCableDragEnd);
  if (dragState && !dragState.moved) {
    openCableSettings(dragState.cableId);
  }
  dragState = null;
}

// ------------------------------------------------------------
// Geometry: cable box size + fiber connector point
// ------------------------------------------------------------
function cableHeight(cable) {
  return isHorizontalCable(cable) ? cableBoxH(cable) : flowExtent(cable);
}

// Σημείο σύνδεσης της θύρας IN ενός splitter: ΞΕΧΩΡΙΣΤΟ tab που προεξέχει
// από την ΕΞΩΤΕΡΙΚΗ πλευρά της μπάρας ονόματος (την απέναντι πλευρά από
// τις εξόδους) — όχι μέσα στη σειρά θυρών σαν να ήταν ίνα.
const SPLITTER_IN_TAB_LEN = 18;
const SPLITTER_IN_TAB_W = 30;
function splitterInTabPoint(cable) {
  const boxW = cableBoxW(cable), boxH = cableBoxH(cable);
  const facing = facingOf(cable);
  if (isHorizontalCable(cable)) {
    const mirrored = facing === "top";
    const cx = cable.x + boxW / 2;
    return mirrored
      ? { x: cx, y: cable.y + boxH + SPLITTER_IN_TAB_LEN }
      : { x: cx, y: cable.y - SPLITTER_IN_TAB_LEN };
  } else {
    const mirrored = facing === "left";
    const cy = cable.y + boxH / 2;
    return mirrored
      ? { x: cable.x + boxW + SPLITTER_IN_TAB_LEN, y: cy }
      : { x: cable.x - SPLITTER_IN_TAB_LEN, y: cy };
  }
}

// Returns the point where a fiber's loose end / splice attaches, based on
// the cable's own facing direction (not the position of its partner cable).
// The connector always sits at the outward edge of the FIBER band (the
// colored-number band), regardless of which side the name/module bands are on.
// Για splitters: η θύρα 0 (IN) έχει το δικό της ξεχωριστό σημείο (tab πάνω
// στο block)· οι έξοδοι (index >= 1) μετατοπίζονται κατά μία στήλη προς
// τα αριστερά, αφού η IN δεν πιάνει πια θέση μέσα στη σειρά θυρών.
function fiberPoint(cableId, fiberIndex) {
  const cable = getCable(cableId);
  if (cable.isSplitter && fiberIndex === 0) {
    return splitterInTabPoint(cable);
  }
  const col = cable.isSplitter ? fiberIndex - 1 : fiberIndex;
  const facing = facingOf(cable);
  if (!isHorizontalCable(cable)) {
    const rowY = cable.y + col * COL_W + COL_W / 2;
    const px = facing === "left" ? cable.x : cable.x + cableBoxW(cable);
    return { x: px, y: rowY };
  } else {
    const colX = cable.x + col * COL_W + COL_W / 2;
    const py = facing === "top" ? cable.y : cable.y + cableBoxH(cable);
    return { x: colX, y: py };
  }
}

// Σχεδιάζει το ξεχωριστό "IN" tab ενός splitter, προεξέχον από την
// εξωτερική πλευρά της μπάρας ονόματος (δεν καβαλάει το όνομα).
function drawSplitterInTab(g, cable) {
  const boxW = cableBoxW(cable), boxH = cableBoxH(cable);
  const facing = facingOf(cable);
  const fc = fiberColor(cable, 0); // πάντα το πορτοκαλί "Είσοδος" χρώμα
  const horizontal = isHorizontalCable(cable);

  let tx, ty, tw, th;
  if (horizontal) {
    const mirrored = facing === "top";
    tw = SPLITTER_IN_TAB_W; th = SPLITTER_IN_TAB_LEN;
    tx = cable.x + boxW / 2 - tw / 2;
    ty = mirrored ? cable.y + boxH : cable.y - th;
  } else {
    const mirrored = facing === "left";
    tw = SPLITTER_IN_TAB_LEN; th = SPLITTER_IN_TAB_W;
    ty = cable.y + boxH / 2 - th / 2;
    tx = mirrored ? cable.x + boxW : cable.x - tw;
  }

  const tab = svgEl("rect", { x: tx, y: ty, width: tw, height: th, rx: 4, fill: fc.hex });
  tab.style.cursor = "pointer";
  tab.addEventListener("click", () => openFiberSettings(cable.id, 0));
  g.appendChild(tab);

  const label = svgEl("text", {
    x: tx + tw / 2, y: ty + th / 2 + 4, "text-anchor": "middle",
    fill: textColorFor(fc.hex), "font-size": "10", "font-weight": "700",
  });
  label.textContent = "IN";
  label.style.pointerEvents = "none";
  g.appendChild(label);
}

// ------------------------------------------------------------
// Pigtail terminator icon: μικρό μπλε κύκλωμα με βελάκι, ζωγραφισμένο
// ΕΞΩ από το block, στο σημείο όπου θα ξεκινούσε μια γραμμή κόλλησης —
// δείχνει ότι η ίνα τερματίζει σε pigtail (χωρίς άλλη σύνδεση).
// ------------------------------------------------------------
function drawPigtailIcon(parentGroup, point, facing, colorHex, cableId, fiberIndex) {
  const dir = { top: { dx: 0, dy: -1 }, bottom: { dx: 0, dy: 1 }, left: { dx: -1, dy: 0 }, right: { dx: 1, dy: 0 } }[facing] || { dx: 0, dy: 1 };
  const stubLen = 16;
  const cx = point.x + dir.dx * stubLen;
  const cy = point.y + dir.dy * stubLen;

  const stub = svgEl("line", { x1: point.x, y1: point.y, x2: cx, y2: cy, stroke: colorHex, "stroke-width": 2 });
  stub.style.pointerEvents = "none";
  parentGroup.appendChild(stub);

  const circle = svgEl("circle", { cx, cy, r: 6, fill: "#3b82f6", stroke: "#1d4ed8", "stroke-width": 1 });
  circle.style.cursor = "pointer";
  circle.addEventListener("click", () => openFiberSettings(cableId, fiberIndex));
  parentGroup.appendChild(circle);

  const arrow = svgEl("path", {
    d: `M ${cx - 3} ${cy - 2} L ${cx} ${cy + 3} L ${cx + 3} ${cy - 2}`,
    stroke: "#fff", "stroke-width": 1.5, fill: "none",
  });
  arrow.style.pointerEvents = "none";
  parentGroup.appendChild(arrow);
}

// ------------------------------------------------------------
// Main render
// ------------------------------------------------------------
function render() {
  svg.innerHTML = "";

  const list = cableOrderedList();
  let maxRight = START_X;
  let maxBottom = START_Y;

  // groups for z-order: splices behind cables? we want splice lines visible between blocks,
  // cables drawn on top so lines appear to originate from block edges.
  const splicesGroup = svgEl("g", { id: "splicesGroup" });
  const cablesGroup = svgEl("g", { id: "cablesGroup" });

  // --- draw cables ---
  list.forEach(cable => {
    const x = cable.x;
    const y = cable.y;
    const facing = facingOf(cable);
    const horizontal = isHorizontalCable(cable);
    const boxW = cableBoxW(cable);
    const boxH = cableBoxH(cable);
    maxRight = Math.max(maxRight, x + boxW + (cable.isSplitter && !horizontal ? SPLITTER_IN_TAB_LEN : 0));
    maxBottom = Math.max(maxBottom, y + boxH + (cable.isSplitter && horizontal ? SPLITTER_IN_TAB_LEN : 0));

    const g = svgEl("g", { class: "cable-group", "data-cable-id": cable.id });

    // background block
    const bg = svgEl("rect", {
      x: x, y: y, width: boxW, height: boxH, rx: 6,
      class: "cable-block-bg",
    });
    g.appendChild(bg);

    const nMod = cable.moduleColors.length;
    const rowsPerModule = moduleSizeOf(cable);

    if (!horizontal) {
      // ---------------- PORTRAIT (facing left/right) ----------------
      // 3 vertical strips side by side: name | module | fiber-numbers.
      // mirrored=true (facing left) puts the fiber strip on the LEFT so the
      // open connector faces left; otherwise it's on the RIGHT (facing right).
      const mirrored = facing === "left";
      const nameX = mirrored ? x + FIBER_BAND_H + MODULE_BAND_H : x;
      const moduleX = mirrored ? x + FIBER_BAND_H : x + NAME_BAND_H;
      const fiberX = mirrored ? x : x + NAME_BAND_H + MODULE_BAND_H;

      // -- name band --
      const header = svgEl("rect", {
        x: nameX, y: y, width: NAME_BAND_H, height: boxH, rx: 6,
        fill: "#111214", stroke: "none", style: "cursor:grab;touch-action:none",
      });
      header.addEventListener("pointerdown", (e) => startCableDrag(e, cable.id));
      g.appendChild(header);

      const titleX = nameX + NAME_BAND_H / 2 + 4;
      const titleY = y + boxH / 2;
      const title = svgEl("text", {
        x: titleX, y: titleY,
        class: "cable-title-text",
        transform: `rotate(-90 ${titleX} ${titleY})`,
        "text-anchor": "middle",
      });
      title.textContent = cable.name;
      title.style.cursor = "grab"; title.style.touchAction = "none";
      title.addEventListener("pointerdown", (e) => startCableDrag(e, cable.id));
      g.appendChild(title);

      // -- module color band --
      for (let m = 0; m < nMod; m++) {
        let barY, barH;
        if (cable.isSplitter) {
          barY = y;
          barH = (cable.fiberCount - 1) * COL_W;
        } else {
          const modStartRow = m * rowsPerModule;
          const modRows = Math.min(rowsPerModule, cable.fiberCount - modStartRow);
          barY = y + modStartRow * COL_W;
          barH = modRows * COL_W;
        }
        g.appendChild(svgEl("rect", { x: moduleX, y: barY, width: MODULE_BAND_H, height: barH, fill: cable.moduleColors[m] }));
      }

      // -- fiber band (color swatch + number, no color name) --
      // Για splitters η θύρα 0 (IN) ΔΕΝ μπαίνει σε αυτή τη σειρά (έχει δικό
      // της tab, βλ. drawSplitterInTab) — η σειρά ξεκινά από την έξοδο 1,
      // μετατοπισμένη κατά μία στήλη αριστερά ώστε να μη μείνει κενό.
      const portStart = cable.isSplitter ? 1 : 0;
      for (let i = portStart; i < cable.fiberCount; i++) {
        const col = cable.isSplitter ? (i - 1) : i;
        const rowY = y + col * COL_W;
        const fc = fiberColor(cable, i);

        const hit = svgEl("rect", { x: fiberX, y: rowY, width: FIBER_BAND_H, height: COL_W, class: "fiber-row-hit" });
        hit.addEventListener("click", () => openFiberSettings(cable.id, i));
        g.appendChild(hit);

        const swatch = svgEl("rect", {
          x: fiberX + 2, y: rowY + 2, width: FIBER_BAND_H - 4, height: COL_W - 4, rx: 3,
          fill: fc.hex, stroke: fc.hex === "#f5f5f5" ? "#888" : "none",
        });
        swatch.style.pointerEvents = "none";
        g.appendChild(swatch);

        const splice = findSpliceForFiber(cable.id, i);
        const pigInfo = fiberPigtailInfo(cable.id, i);
        const cx = fiberX + FIBER_BAND_H / 2, cy = rowY + COL_W / 2 + 4;
        if (splice && splice.defected) {
          const xMark = svgEl("text", { x: cx, y: cy, "text-anchor": "middle", fill: "#ff3b3b", "font-size": "13", "font-weight": "bold" });
          xMark.textContent = "✕";
          xMark.style.pointerEvents = "none";
          g.appendChild(xMark);
        } else if (pigInfo) {
          const pLabel = svgEl("text", { x: cx, y: cy, "text-anchor": "middle", fill: "#3b82f6", "font-size": "10", "font-weight": "bold" });
          pLabel.textContent = "P";
          pLabel.style.pointerEvents = "none";
          g.appendChild(pLabel);
        } else if (showFiberNumbers) {
          const numLabel = svgEl("text", {
            x: cx, y: cy, "text-anchor": "middle",
            fill: textColorFor(fc.hex), "font-size": "10", "font-weight": "700",
          });
          numLabel.textContent = fiberDisplayLabel(cable, i);
          numLabel.style.pointerEvents = "none";
          g.appendChild(numLabel);
        }
        if (pigInfo) {
          drawPigtailIcon(g, fiberPoint(cable.id, i), facing, fc.hex, cable.id, i);
        }
      }
      if (cable.isSplitter) drawSplitterInTab(g, cable);
    } else {
      // ---------------- LANDSCAPE (facing top/bottom) ----------------
      // 3 horizontal bands stacked: name | module | fiber-numbers, matching
      // the reference layout (name on top, spanning the full width).
      // mirrored=true (facing top) puts the fiber band on TOP so the open
      // connector faces up; otherwise it's on the BOTTOM (facing bottom).
      const mirrored = facing === "top";
      const nameY = mirrored ? y + FIBER_BAND_H + MODULE_BAND_H : y;
      const moduleY = mirrored ? y + FIBER_BAND_H : y + NAME_BAND_H;
      const fiberY = mirrored ? y : y + NAME_BAND_H + MODULE_BAND_H;

      // -- name band (full width, spans the top) --
      const header = svgEl("rect", {
        x: x, y: nameY, width: boxW, height: NAME_BAND_H, rx: 6,
        fill: "#111214", stroke: "none", style: "cursor:grab;touch-action:none",
      });
      header.addEventListener("pointerdown", (e) => startCableDrag(e, cable.id));
      g.appendChild(header);

      const title = svgEl("text", {
        x: x + boxW / 2, y: nameY + NAME_BAND_H / 2 + 5,
        class: "cable-title-text",
        "text-anchor": "middle",
      });
      title.textContent = cable.name;
      title.style.cursor = "grab"; title.style.touchAction = "none";
      title.addEventListener("pointerdown", (e) => startCableDrag(e, cable.id));
      g.appendChild(title);

      // -- module color band --
      for (let m = 0; m < nMod; m++) {
        let barX, barW;
        if (cable.isSplitter) {
          barX = x;
          barW = (cable.fiberCount - 1) * COL_W;
        } else {
          const modStartCol = m * rowsPerModule;
          const modCols = Math.min(rowsPerModule, cable.fiberCount - modStartCol);
          barX = x + modStartCol * COL_W;
          barW = modCols * COL_W;
        }
        g.appendChild(svgEl("rect", { x: barX, y: moduleY, width: barW, height: MODULE_BAND_H, fill: cable.moduleColors[m] }));
      }

      // -- fiber band (color swatch + number, no color name) --
      // Για splitters η θύρα 0 (IN) ΔΕΝ μπαίνει σε αυτή τη σειρά (έχει δικό
      // της tab, βλ. drawSplitterInTab) — η σειρά ξεκινά από την έξοδο 1,
      // μετατοπισμένη κατά μία στήλη αριστερά ώστε να μη μείνει κενό.
      const portStart = cable.isSplitter ? 1 : 0;
      for (let i = portStart; i < cable.fiberCount; i++) {
        const col = cable.isSplitter ? (i - 1) : i;
        const colX = x + col * COL_W;
        const fc = fiberColor(cable, i);

        const hit = svgEl("rect", { x: colX, y: fiberY, width: COL_W, height: FIBER_BAND_H, class: "fiber-row-hit" });
        hit.addEventListener("click", () => openFiberSettings(cable.id, i));
        g.appendChild(hit);

        const swatch = svgEl("rect", {
          x: colX + 2, y: fiberY + 2, width: COL_W - 4, height: FIBER_BAND_H - 4, rx: 3,
          fill: fc.hex, stroke: fc.hex === "#f5f5f5" ? "#888" : "none",
        });
        swatch.style.pointerEvents = "none";
        g.appendChild(swatch);

        const splice = findSpliceForFiber(cable.id, i);
        const pigInfo = fiberPigtailInfo(cable.id, i);
        const cx = colX + COL_W / 2, cy = fiberY + FIBER_BAND_H / 2 + 4;
        if (splice && splice.defected) {
          const xMark = svgEl("text", { x: cx, y: cy, "text-anchor": "middle", fill: "#ff3b3b", "font-size": "13", "font-weight": "bold" });
          xMark.textContent = "✕";
          xMark.style.pointerEvents = "none";
          g.appendChild(xMark);
        } else if (pigInfo) {
          const pLabel = svgEl("text", { x: cx, y: cy, "text-anchor": "middle", fill: "#3b82f6", "font-size": "10", "font-weight": "bold" });
          pLabel.textContent = "P";
          pLabel.style.pointerEvents = "none";
          g.appendChild(pLabel);
        } else if (showFiberNumbers) {
          const numLabel = svgEl("text", {
            x: cx, y: cy, "text-anchor": "middle",
            fill: textColorFor(fc.hex), "font-size": "10", "font-weight": "700",
          });
          numLabel.textContent = fiberDisplayLabel(cable, i);
          numLabel.style.pointerEvents = "none";
          g.appendChild(numLabel);
        }
        if (pigInfo) {
          drawPigtailIcon(g, fiberPoint(cable.id, i), facing, fc.hex, cable.id, i);
        }
      }
      if (cable.isSplitter) drawSplitterInTab(g, cable);
    }

    cablesGroup.appendChild(g);
  });

  // --- draw splice lines (only real a<->b splices) ---
  const drawn = new Set();
  state.splices.forEach(s => {
    if (!s.b) return; // defected marker only, no line
    if (drawn.has(s.id)) return;
    drawn.add(s.id);

    const cableA = getCable(s.a.cableId);
    const cableB = getCable(s.b.cableId);
    if (!cableA || !cableB) return;

    const p1 = fiberPoint(s.a.cableId, s.a.fiberIndex);
    const p2 = fiberPoint(s.b.cableId, s.b.fiberIndex);

    // find left/right ordering for blocking test + bypass path
    const left = p1.x <= p2.x ? p1 : p2;
    const right = p1.x <= p2.x ? p2 : p1;

    const blockers = state.cables.filter(c =>
      c.id !== s.a.cableId && c.id !== s.b.cableId &&
      segmentBlockedByCable(left, right, c)
    );

    // Build a right-angle (elbow) polyline from p1 to p2, so the route is
    // always readable with the eye — no curves.
    // The number of corners depends on each cable's own connector direction
    // (its "facing"), not just the raw distance between the two points:
    //  - same axis on both ends (e.g. two landscape cables, both vertical
    //    connectors) -> needs 2 corners, bending symmetrically in the middle.
    //  - perpendicular axes (one vertical, one horizontal connector) -> a
    //    single corner is enough and correct.
    const axisA = isHorizontalCable(cableA) ? "vertical" : "horizontal";
    const axisB = isHorizontalCable(cableB) ? "vertical" : "horizontal";

    let points;
    if (blockers.length === 0) {
      // Small per-color "lane" offset so parallel splices between the same
      // two cables don't sit exactly on top of each other at the bend —
      // each fiber color gets its own slightly separated middle segment.
      const LANE_GAP = 8;
      const modSizeA = moduleSizeOf(cableA);
      const lane = (s.a.fiberIndex % modSizeA) - (modSizeA - 1) / 2; // centers the lanes around 0

      if (axisA === axisB) {
        if (axisA === "vertical") {
          const midY = (p1.y + p2.y) / 2 + lane * LANE_GAP;
          points = [p1, { x: p1.x, y: midY }, { x: p2.x, y: midY }, p2];
        } else {
          const midX = (p1.x + p2.x) / 2 + lane * LANE_GAP;
          points = [p1, { x: midX, y: p1.y }, { x: midX, y: p2.y }, p2];
        }
      } else {
        // perpendicular connector directions -> a single corner is enough
        const corner = axisA === "vertical" ? { x: p1.x, y: p2.y } : { x: p2.x, y: p1.y };
        points = [p1, corner, p2];
      }
    } else {
      // bypass: go under the blocking cable(s), forming a rectangular dip (Π-like detour)
      const xBlockMin = Math.min(...blockers.map(c => c.x)) - 16;
      const xBlockMax = Math.max(...blockers.map(c => c.x + cableBoxW(c))) + 16;
      const yDetour = Math.max(...blockers.map(c => c.y + cableBoxH(c))) + 24;
      const p1IsLeft = p1.x <= p2.x;
      const nearX = p1IsLeft ? xBlockMin : xBlockMax;
      const farX = p1IsLeft ? xBlockMax : xBlockMin;
      points = [
        p1,
        { x: nearX, y: p1.y },
        { x: nearX, y: yDetour },
        { x: farX, y: yDetour },
        { x: farX, y: p2.y },
        p2,
      ];
      maxBottom = Math.max(maxBottom, yDetour);
    }

    // Color each half of the line with the color of the fiber on that end,
    // switching color exactly at the midpoint turn — so a splice between
    // e.g. a blue fiber and a cyan fiber shows half blue / half cyan.
    const fcA = fiberColor(cableA, s.a.fiberIndex);
    const fcB = fiberColor(cableB, s.b.fiberIndex);
    const { pts1, pts2 } = splitPolylineForColor(points);
    const tooltipText = cableA.name + " (" + fcA.name + ")  \u2194  " + cableB.name + " (" + fcB.name + ")";

    // Splices που αγγίζουν splitter δεν χωρίζονται μισό-μισό: βάφονται ΟΛΕΣ
    // με ΕΝΑ χρώμα — πάντα το χρώμα της ΜΗ-splitter πλευράς (του πραγματικού
    // καλωδίου), είτε πρόκειται για την IN είτε για οποιαδήποτε ΕΞΟΔΟ. Έτσι
    // βλέπεις πάντα σε ποια ίνα (ποιου καλωδίου) καταλήγει η κάθε γραμμή,
    // ανεξάρτητα από τον αριθμό θύρας του splitter.
    let lineColorA = fcA.hex, lineColorB = fcB.hex;
    if (cableA.isSplitter || cableB.isSplitter) {
      const wholeHex = cableA.isSplitter ? fcB.hex : fcA.hex;
      lineColorA = wholeHex;
      lineColorB = wholeHex;
    }

    // Όλα τα κομμάτια αυτής της κόλλησης μπαίνουν σε ΕΝΑ <g>, με το
    // tooltip-κείμενο ως data-attribute (όχι μόνο ως JS closure) — έτσι η
    // πληροφορία "επιβιώνει" ακόμα και μετά από cloneNode/serialize όταν
    // κάνουμε export σε .svg αρχείο (βλ. exportSvgBtn στο 10-export-import.js).
    const spliceGroup = svgEl("g", { class: "splice-group", "data-tooltip": tooltipText });

    // Αόρατο, φαρδύ "hit path" πάνω σε ΟΛΗ τη διαδρομή (όχι μόνο το μισό),
    // ώστε το hover να πιάνεται εύκολα και να αφορά ολόκληρη τη γραμμή —
    // όχι μόνο το χρωματιστό μισό που τυχαίνει να είναι ακριβώς κάτω απ' το ποντίκι.
    const hitPath = svgEl("path", {
      d: pointsToPath(points), class: "splice-hit", "stroke-width": 14,
    });
    spliceGroup.appendChild(hitPath);

    const pathA = svgEl("path", { d: pointsToPath(pts1), class: "splice-line", stroke: lineColorA });
    const pathB = svgEl("path", { d: pointsToPath(pts2), class: "splice-line", stroke: lineColorB });
    pathA.addEventListener("click", () => openFiberSettings(s.a.cableId, s.a.fiberIndex));
    pathB.addEventListener("click", () => openFiberSettings(s.b.cableId, s.b.fiberIndex));
    spliceGroup.appendChild(pathA);
    spliceGroup.appendChild(pathB);
    splicesGroup.appendChild(spliceGroup);

    // Hover σε ΟΠΟΙΟΔΗΠΟΤΕ σημείο της γραμμής (hit path ή ένα από τα δύο
    // ορατά μισά) -> τονίζεται ΟΛΟΚΛΗΡΗ η γραμμή (μέσω της κλάσης στο <g>,
    // που το CSS στοχεύει με ".splice-group.splice-hover-active .splice-line")
    // + tooltip δίπλα στο ποντίκι με "Καλώδιο Α (χρώμα) ↔ Καλώδιο Β (χρώμα)".
    // (mouseenter/mouseleave σε <g> "βλέπουν" σωστά την ένωση των παιδιών του.)
    function onSpliceEnter(e) {
      spliceGroup.classList.add("splice-hover-active");
      showSpliceTooltip(tooltipText, e);
    }
    function onSpliceMove(e) { moveSpliceTooltip(e); }
    function onSpliceLeave() {
      spliceGroup.classList.remove("splice-hover-active");
      hideSpliceTooltip();
    }
    spliceGroup.addEventListener("mouseenter", onSpliceEnter);
    spliceGroup.addEventListener("mousemove", onSpliceMove);
    spliceGroup.addEventListener("mouseleave", onSpliceLeave);
  });

  svg.appendChild(splicesGroup);
  svg.appendChild(cablesGroup);

  const totalW = Math.max(800, maxRight + START_X);
  const totalH = Math.max(500, maxBottom + START_Y);
  svg.setAttribute("viewBox", `0 0 ${totalW} ${totalH}`);
  svg.setAttribute("width", totalW * zoomLevel);
  svg.setAttribute("height", totalH * zoomLevel);

  renderSidebarList();
}

function renderSidebarList() {
  cableListEl.innerHTML = "";
  cableOrderedList().forEach(cable => {
    const li = document.createElement("li");
    const swatch = document.createElement("div");
    swatch.className = "swatch";
    swatch.style.background = cable.moduleColors[0] || DEFAULT_MODULE_COLOR;
    const name = document.createElement("div");
    name.className = "name";
    name.textContent = cable.name;
    li.appendChild(swatch);
    li.appendChild(name);
    li.addEventListener("click", () => openCableSettings(cable.id));
    cableListEl.appendChild(li);
  });
}