/* ============================================================
   MODEL
   Λογική πάνω στα δεδομένα (καλώδια/ίνες/κολλήσεις) + γεωμετρία
   βοηθητικών υπολογισμών. ΔΕΝ αγγίζει το SVG/DOM.
   Αν αλλάζεις πώς συμπεριφέρονται οι κολλήσεις/ίνες, εδώ είναι.
   ============================================================ */

function getCable(id) { return state.cables.find(c => c.id === id); }

// Μέγεθος (σε ίνες) κάθε module αυτού του καλωδίου. Όλα τα κανονικά
// καλώδια (12/24/48/72/96/144) έχουν modules των 12 ινών· ο ειδικός
// τύπος "12 ίνες (διπλό module)" έχει 2 modules των 6 ινών, με τη δική
// του χρωματική παλέτα (DOUBLE_MODULE_FIBER_COLORS στο constants.js).
function moduleSizeOf(cable) { return (cable && cable.moduleSize) || 12; }

function moduleCount(cable) { return Math.ceil(cable.fiberCount / moduleSizeOf(cable)); }
function moduleIndex(cable, fiberIndex) { return Math.floor(fiberIndex / moduleSizeOf(cable)); }

// Η βασική (παλέτα) χρωματική σειρά ινών αυτού του καλωδιού, πριν από
// τυχόν χειροκίνητη παράκαμψη ανά ίνα.
function basePaletteFor(cable) {
  return moduleSizeOf(cable) === 6 ? DOUBLE_MODULE_FIBER_COLORS : FIBER_COLORS;
}
function baseFiberColor(cable, index) {
  // Custom καλώδια: καμία αυτόματη παλέτα - όλες οι ίνες ξεκινούν "άχρωμες"
  // μέχρι ο χρήστης να ορίσει χειροκίνητα το χρώμα της καθεμιάς.
  if (cable && cable.isCustom) {
    return { name: t("color_colorless"), hex: COLORLESS_FIBER_HEX };
  }
  const palette = basePaletteFor(cable);
  const c = palette[index % palette.length];
  return { name: colorName(c.key), hex: c.hex };
}
function findColorName(hex) {
  const all = FIBER_COLORS.concat(DOUBLE_MODULE_FIBER_COLORS);
  const match = all.find(c => c.hex.toLowerCase() === (hex || "").toLowerCase());
  return match ? colorName(match.key) : t("custom_color");
}
// Το χρώμα που ΤΕΛΙΚΑ εμφανίζεται για μια ίνα: αν έχει οριστεί χειροκίνητη
// παράκαμψη (cable.fiberColorOverrides[index]) αυτή υπερισχύει, αλλιώς
// χρησιμοποιείται η βασική παλέτα του καλωδίου.
// Για splitters (cable.isSplitter): η θύρα 0 είναι πάντα η ΕΙΣΟΔΟΣ (χρώμα
// πορτοκαλί, ταιριάζει με το τυπικό pigtail-χρώμα), οι υπόλοιπες είναι οι
// ΕΞΟΔΟΙ 1..Ν (κυκλική χρήση της βασικής παλέτας FIBER_COLORS).
function fiberColor(cable, index) {
  const override = cable.fiberColorOverrides && cable.fiberColorOverrides[index];
  if (override) return { name: findColorName(override), hex: override };
  if (cable.isSplitter) {
    if (index === 0) return { name: t("input_port"), hex: "#f97316" };
    return { name: t("output_port_n", { n: index }), hex: "#5b6572" };
  }
  return baseFiberColor(cable, index);
}
// Ετικέτα που εμφανίζεται μέσα στο κουτάκι της θύρας/ίνας: για splitters
// "IN" για την είσοδο και 1..Ν για τις εξόδους· για κανονικά καλώδια ο
// αριθμός ίνας (1-based) όπως πάντα.
function fiberDisplayLabel(cable, index) {
  if (cable.isSplitter) return index === 0 ? "IN" : String(index);
  return String(index + 1);
}
function setFiberColorOverride(cable, index, hex) {
  if (!cable.fiberColorOverrides) cable.fiberColorOverrides = {};
  cable.fiberColorOverrides[index] = hex;
}
function clearFiberColorOverride(cable, index) {
  if (cable.fiberColorOverrides) delete cable.fiberColorOverrides[index];
}
function moduleCountRaw(fiberCount, moduleSize) { return Math.ceil(fiberCount / (moduleSize || 12)); }

// "facing" = which edge of the cable block the fiber ends point to before
// they are connected: "right" (default), "left", "top", "bottom".
// top/bottom => the block is drawn horizontally (landscape); left/right => vertical (portrait).
function facingOf(cable) { return cable.facing || "right"; }
function isHorizontalCable(cable) {
  const f = facingOf(cable);
  return f === "top" || f === "bottom";
}
function flowExtent(cable) {
  // Για splitters η θύρα IN (index 0) πλέον σχεδιάζεται σε ξεχωριστό tab
  // πάνω/πλάι στο block (βλ. drawSplitterInTab στο 04-render.js), όχι σαν
  // κανονική στήλη μέσα στη σειρά θυρών — άρα το πλάτος υπολογίζεται μόνο
  // από τις ΕΞΟΔΟΥΣ (fiberCount - 1), όχι από όλες τις "ίνες".
  const cols = cable.isSplitter ? Math.max(1, cable.fiberCount - 1) : cable.fiberCount;
  return cols * COL_W;
}
// thickness across the 3 bands (name + module + fiber)
const BANDS_THICKNESS = NAME_BAND_H + MODULE_BAND_H + FIBER_BAND_H;
function cableBoxW(cable) { return isHorizontalCable(cable) ? flowExtent(cable) : BANDS_THICKNESS; }
function cableBoxH(cable) { return isHorizontalCable(cable) ? BANDS_THICKNESS : flowExtent(cable); }

// Picks black or white text so it stays readable on a given background hex
function textColorFor(hex) {
  const c = hex.replace("#", "");
  const r = parseInt(c.substring(0, 2), 16);
  const g = parseInt(c.substring(2, 4), 16);
  const b = parseInt(c.substring(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? "#111" : "#fff";
}

function findSpliceForFiber(cableId, fiberIndex) {
  return state.splices.find(s =>
    (s.a && s.a.cableId === cableId && s.a.fiberIndex === fiberIndex) ||
    (s.b && s.b.cableId === cableId && s.b.fiberIndex === fiberIndex)
  );
}

function otherEnd(splice, cableId, fiberIndex) {
  if (splice.a.cableId === cableId && splice.a.fiberIndex === fiberIndex) return splice.b;
  return splice.a;
}

function cableOrderedList() {
  return state.cables;
}

function overlaps(aMin, aMax, bMin, bMax) {
  return aMin <= bMax && bMin <= aMax;
}

// ---- polyline helpers for right-angle, two-color splice lines ----
function polylineLength(points) {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x, dy = points[i + 1].y - points[i].y;
    total += Math.sqrt(dx * dx + dy * dy);
  }
  return total;
}

// Splits a polyline at a given ratio (0..1) of its total length, inserting
// an exact vertex there. Returns { pts1, pts2 } (pts1 ends at the split
// point, pts2 starts at it), so each half can be drawn/colored separately.
function splitPolyline(points, ratio) {
  const total = polylineLength(points);
  const target = total * ratio;
  let acc = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].x - points[i].x, dy = points[i + 1].y - points[i].y;
    const segLen = Math.sqrt(dx * dx + dy * dy);
    if (acc + segLen >= target || i === points.length - 2) {
      const t = segLen === 0 ? 0 : (target - acc) / segLen;
      const splitPoint = { x: points[i].x + dx * t, y: points[i].y + dy * t };
      const pts1 = points.slice(0, i + 1).concat([splitPoint]);
      const pts2 = [splitPoint].concat(points.slice(i + 1));
      return { pts1, pts2 };
    }
    acc += segLen;
  }
  return { pts1: points, pts2: [points[points.length - 1]] };
}

function pointsToPath(points) {
  return points.map((p, i) => (i === 0 ? "M " : "L ") + p.x + " " + p.y).join(" ");
}

// Splits a right-angle splice polyline so the COLOR CHANGE always sits
// exactly at the bend — not wherever the 50%-of-total-length point happens
// to land (which drifts away from the corner when the two fiber positions
// don't line up, e.g. a blue fiber spliced to an orange one).
//  - 3 points (one corner):  split exactly AT the corner.
//  - 4 points (two corners): split at the midpoint of the middle segment.
//  - anything else (bypass paths): fall back to a plain 50%-length split.
function splitPolylineForColor(points) {
  if (points.length === 3) {
    const corner = points[1];
    return { pts1: [points[0], corner], pts2: [corner, points[2]] };
  }
  if (points.length === 4) {
    const c1 = points[1], c2 = points[2];
    const mid = { x: (c1.x + c2.x) / 2, y: (c1.y + c2.y) / 2 };
    return { pts1: [points[0], c1, mid], pts2: [mid, c2, points[3]] };
  }
  return splitPolyline(points, 0.5);
}

// Checks if the straight segment p1->p2 passes through cable's bounding box
function segmentBlockedByCable(p1, p2, cable) {
  const rx = cable.x, ry = cable.y, rw = cableBoxW(cable), rh = cableBoxH(cable);
  const segMinX = Math.min(p1.x, p2.x), segMaxX = Math.max(p1.x, p2.x);
  if (!overlaps(segMinX, segMaxX, rx, rx + rw)) return false;
  const xStart = Math.max(segMinX, rx);
  const xEnd = Math.min(segMaxX, rx + rw);
  if (xStart > xEnd) return false;
  const dx = (p2.x - p1.x) || 1;
  const t0 = (xStart - p1.x) / dx;
  const t1 = (xEnd - p1.x) / dx;
  const y0 = p1.y + t0 * (p2.y - p1.y);
  const y1 = p1.y + t1 * (p2.y - p1.y);
  const segYMin = Math.min(y0, y1), segYMax = Math.max(y0, y1);
  return overlaps(segYMin, segYMax, ry, ry + rh);
}

// Default module colors per cable size:
//  - 24F, ή 12F "διπλό module" -> module 1 red, module 2 green
//  - 144F -> one module per fiber-color, in the same order as FIBER_COLORS
//            (blue ... aqua), so module colors visually match fiber colors
//  - anything else -> the plain default gray for every module
function defaultModuleColors(fiberCount, nMod, moduleSize, isCustom) {
  if (isCustom) {
    return Array.from({ length: nMod }, () => DEFAULT_MODULE_COLOR);
  }
  if (fiberCount === 24 || (fiberCount === 12 && moduleSize === 6)) {
    return ["#dc2626", "#16a34a"]; // Κόκκινο, Πράσινο
  }
  if (fiberCount === 144) {
    return FIBER_COLORS.slice(0, nMod).map(fc => fc.hex); // Μπλε ... Aqua
  }
  return Array.from({ length: nMod }, () => DEFAULT_MODULE_COLOR);
}

// ------------------------------------------------------------
// Θέση νέου καλωδίου/splitter: ΚΑΤΩ από τα υπάρχοντα (όχι δεξιά), κοντά
// στο x του πρώτου καλωδίου. Αν κάποιο υπάρχον καλώδιο έχει ήδη κόλληση
// (splice), το νέο πάει ΚΑΤΩ ΚΑΙ από αυτά (ώστε να μην κόβει/κολλάει πάνω
// σε γραμμές κόλλησης) — αλλιώς, απλά κάτω από το χαμηλότερο καλώδιο.
// ------------------------------------------------------------
function nextCablePosition() {
  if (state.cables.length === 0) {
    return { x: START_X, y: START_Y };
  }
  const splicedIds = new Set();
  state.splices.forEach(s => { splicedIds.add(s.a.cableId); splicedIds.add(s.b.cableId); });
  const spliced = state.cables.filter(c => splicedIds.has(c.id));
  const relevant = spliced.length > 0 ? spliced : state.cables;
  const bottom = Math.max(...relevant.map(c => c.y + cableHeight(c)));
  return { x: state.cables[0].x, y: bottom + CABLE_GAP_Y };
}

// ------------------------------------------------------------
// Cable creation / deletion
// ------------------------------------------------------------
function addCable(fiberCount, name, moduleSize, isCustom) {
  moduleSize = moduleSize || 12;
  const nMod = moduleCountRaw(fiberCount, moduleSize);
  const pos = nextCablePosition();
  const cable = {
    id: uid("cable"),
    name: name || t("cable_default_name", { n: state.cables.length + 1 }),
    fiberCount: fiberCount,
    moduleSize: moduleSize,
    moduleColors: defaultModuleColors(fiberCount, nMod, moduleSize, isCustom),
    fiberColorOverrides: {},
    x: pos.x,
    y: pos.y,
    facing: "bottom",
  };
  if (isCustom) cable.isCustom = true;
  state.cables.push(cable);
  render();
}

// Ένας splitter αναπαρίσταται ΣΑΝ ειδικό "καλώδιο" μέσα στο state.cables
// (με isSplitter:true) αντί για ξεχωριστή δομή δεδομένων — έτσι ΟΛΗ η
// υπάρχουσα μηχανική (μετακίνηση με σύρσιμο, περιστροφή/facing, κόλληση
// ινών, "Αποστολή ινών", export/import JSON) δουλεύει αυτόματα και για
// splitters, χωρίς να χρειάζεται να ξαναγραφτεί.
// Θύρα 0 = ΕΙΣΟΔΟΣ (1 μόνο), θύρες 1..outputs = ΕΞΟΔΟΙ.
function addSplitter(outputsCount, name) {
  const fiberCount = outputsCount + 1; // 1 είσοδος + Ν έξοδοι
  const pos = nextCablePosition();
  const cable = {
    id: uid("cable"),
    name: name || ("Splitter 1/" + outputsCount),
    fiberCount: fiberCount,
    moduleSize: fiberCount, // όλες οι θύρες μετράνε σαν "1 module"
    moduleColors: [DEFAULT_MODULE_COLOR],
    fiberColorOverrides: {},
    x: pos.x,
    y: pos.y,
    facing: "bottom",
    isSplitter: true,
    splitterOutputs: outputsCount,
  };
  state.cables.push(cable);
  render();
}

// Δημιουργεί ΑΝΤΙΓΡΑΦΟ ενός υπάρχοντος καλωδίου: ίδιο πλήθος ινών/modules
// και ΙΔΙΑ χρώματα (module colors + χειροκίνητες παρακάμψεις ίνας) όπως
// τα έχει ορίσει ο χρήστης στο πηγαίο καλώδιο. Οι κολλήσεις (splices) του
// πηγαίου καλωδίου ΑΓΝΟΟΥΝΤΑΙ σκόπιμα - το αντίγραφο δεν έχει καμία
// κόλληση, μιας και οι κολλήσεις αποθηκεύονται ξεχωριστά ανά cableId.
function duplicateCable(sourceId) {
  const source = getCable(sourceId);
  if (!source) return;
  const pos = nextCablePosition();
  const cable = {
    id: uid("cable"),
    name: source.name + t("cable_copy_suffix"),
    fiberCount: source.fiberCount,
    moduleSize: source.moduleSize,
    moduleColors: source.moduleColors.slice(),
    fiberColorOverrides: Object.assign({}, source.fiberColorOverrides),
    x: pos.x,
    y: pos.y,
    facing: source.facing || "bottom",
  };
  if (source.isCustom) cable.isCustom = true;
  if (source.isSplitter) {
    cable.isSplitter = true;
    cable.splitterOutputs = source.splitterOutputs;
  }
  state.cables.push(cable);
  render();
  return cable;
}

function deleteCable(cableId) {
  state.splices = state.splices.filter(s =>
    s.a.cableId !== cableId && (!s.b || s.b.cableId !== cableId)
  );
  state.cables = state.cables.filter(c => c.id !== cableId);
  render();
}

// Removes every splice (and defected mark) that touches this cable's fibers,
// but keeps the cable itself intact.
function deleteAllSplicesForCable(cableId) {
  state.splices = state.splices.filter(s =>
    s.a.cableId !== cableId && (!s.b || s.b.cableId !== cableId)
  );
  render();
}

// ------------------------------------------------------------
// Splice management
// ------------------------------------------------------------
// Όταν η μία άκρη είναι η ΕΙΣΟΔΟΣ (θύρα 0) ενός splitter, η ΑΛΛΗ άκρη
// (η ίνα του κανονικού καλωδίου) σημαδεύεται αυτόματα ως "pigtail": στην
// πραγματικότητα ένα splitter τροφοδοτείται πάντα μέσω pigtail, οπότε η
// σύνδεση φτιάχνεται κανονικά (γραμμή κόλλησης) ΚΑΙ επιπλέον αποθηκεύεται
// αυτό το flag (εμφανίζεται στις ρυθμίσεις ίνας ως "σύνδεση μέσω pigtail").
function addSplice(cableA, fiberA, cableB, fiberB) {
  // remove any pre-existing splice on either endpoint
  removeSpliceForFiber(cableA, fiberA);
  removeSpliceForFiber(cableB, fiberB);
  const entityA = getCable(cableA), entityB = getCable(cableB);
  const aEnd = { cableId: cableA, fiberIndex: fiberA };
  const bEnd = { cableId: cableB, fiberIndex: fiberB };
  if (entityB && entityB.isSplitter && fiberB === 0) aEnd.pigtail = true;
  if (entityA && entityA.isSplitter && fiberA === 0) bEnd.pigtail = true;
  state.splices.push({
    id: uid("splice"),
    a: aEnd,
    b: bEnd,
    defected: false,
  });
  render();
}

function removeSpliceForFiber(cableId, fiberIndex) {
  state.splices = state.splices.filter(s =>
    !((s.a && s.a.cableId === cableId && s.a.fiberIndex === fiberIndex) ||
      (s.b && s.b.cableId === cableId && s.b.fiberIndex === fiberIndex))
  );
}

function markDefected(cableId, fiberIndex) {
  removeSpliceForFiber(cableId, fiberIndex);
  state.splices.push({
    id: uid("splice"),
    a: { cableId: cableId, fiberIndex: fiberIndex },
    b: null,
    defected: true,
  });
  render();
}

function clearDefected(cableId, fiberIndex) {
  state.splices = state.splices.filter(s =>
    !(s.defected && s.a.cableId === cableId && s.a.fiberIndex === fiberIndex && !s.b)
  );
  render();
}

// ------------------------------------------------------------
// Pigtail (τερματισμός ίνας με pigtail, χωρίς άλλη σύνδεση)
// Ίδια λογική/θέση με το "defected": ένας standalone δείκτης (b:null) πάνω
// στην ίνα. Αν η ίνα είχε ήδη κόλληση με άλλη ίνα, αυτή αφαιρείται πρώτα
// (removeSpliceForFiber) και αντικαθίσταται από τον δείκτη pigtail.
// ------------------------------------------------------------
function markPigtail(cableId, fiberIndex) {
  removeSpliceForFiber(cableId, fiberIndex);
  state.splices.push({
    id: uid("splice"),
    a: { cableId: cableId, fiberIndex: fiberIndex },
    b: null,
    defected: false,
    pigtail: true,
  });
  render();
}

// Επιστρέφει την κόλληση (splice) πάνω στην οποία ΑΥΤΗ η άκρη (cableId,
// fiberIndex) έχει σημαδευτεί ως pigtail — είτε standalone τερματισμός
// (b:null, pigtail:true) είτε ως άκρη μιας κανονικής σύνδεσης προς την
// είσοδο ενός splitter (βλ. addSplice). Επιστρέφει null αν δεν υπάρχει.
function fiberPigtailInfo(cableId, fiberIndex) {
  const s = findSpliceForFiber(cableId, fiberIndex);
  if (!s) return null;
  if (!s.b) return s.pigtail ? s : null;
  if (s.a.cableId === cableId && s.a.fiberIndex === fiberIndex && s.a.pigtail) return s;
  if (s.b.cableId === cableId && s.b.fiberIndex === fiberIndex && s.b.pigtail) return s;
  return null;
}

function clearPigtail(cableId, fiberIndex) {
  const s = findSpliceForFiber(cableId, fiberIndex);
  if (!s) return;
  if (!s.b) {
    if (s.pigtail) state.splices = state.splices.filter(x => x.id !== s.id);
  } else {
    if (s.a.cableId === cableId && s.a.fiberIndex === fiberIndex) delete s.a.pigtail;
    if (s.b.cableId === cableId && s.b.fiberIndex === fiberIndex) delete s.b.pigtail;
  }
  render();
}