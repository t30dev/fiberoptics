/* ============================================================
   STATE
   Η "μνήμη" της εφαρμογής: καλώδια, κολλήσεις, ρυθμίσεις.
   Αν προσθέσεις νέο πεδίο σε cable/splice, ξεκίνα από εδώ
   (και μετά model.js για τη λογική του).
   ============================================================ */

let state = {
  cables: [],   // { id, name, fiberCount, moduleColors:[], x, y, facing }
  splices: [],  // { id, a:{cableId,fiberIndex}, b:{cableId,fiberIndex}|null, defected:bool }
};

let uidCounter = 1;
function uid(prefix) { return prefix + "_" + (uidCounter++) + "_" + Date.now().toString(36); }

let showFiberNumbers = true;
let zoomLevel = 1;

// currently open context (for modals)
let ctx = {
  cableSettingsId: null,
  sendFibersCableId: null,
  fiberSettings: null, // {cableId, fiberIndex}
};

// ------------------------------------------------------------
// DOM refs (shared across all files)
// ------------------------------------------------------------
const svg = document.getElementById("canvas");
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const cableListEl = document.getElementById("cableList");
const spliceTooltip = document.getElementById("spliceTooltip");
