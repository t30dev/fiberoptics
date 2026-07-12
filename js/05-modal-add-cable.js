/* ============================================================
   MODAL HELPERS + "Προσθήκη καλωδίου"
   Γενικές show/hide συναρτήσεις για όλα τα modals, και η
   λογική του πρώτου: προσθήκη νέου καλωδίου.
   ============================================================ */

function showModal(id) {
  overlay.classList.remove("hidden");
  document.getElementById(id).classList.remove("hidden");
}
function hideModal(id) {
  overlay.classList.add("hidden");
  document.getElementById(id).classList.add("hidden");
}
function hideAllModals() {
  document.querySelectorAll(".modal").forEach(m => m.classList.add("hidden"));
  overlay.classList.add("hidden");
}

document.getElementById("addCableBtn").addEventListener("click", () => {
  document.getElementById("newCableName").value = "";
  document.getElementById("newCableType").value = "12";
  showModal("modalAddCable");
});
document.getElementById("newCableCancel").addEventListener("click", hideAllModals);

// Επιλογή "Custom καλώδιο" στο dropdown -> αμέσως popup που ζητάει
// αριθμό modules + ίνες ανά module (δεν χρειάζεται να πατηθεί "Προσθήκη").
document.getElementById("newCableType").addEventListener("change", (e) => {
  if (e.target.value === "custom") {
    document.getElementById("customCableModules").value = "1";
    document.getElementById("customCableFibers").value = "12";
    hideModal("modalAddCable");
    showModal("modalCustomCable");
  }
});
document.getElementById("customCableCancel").addEventListener("click", () => {
  document.getElementById("newCableType").value = "12";
  hideModal("modalCustomCable");
  showModal("modalAddCable");
});
document.getElementById("customCableConfirm").addEventListener("click", () => {
  const modules = Math.max(1, parseInt(document.getElementById("customCableModules").value, 10) || 1);
  const fibersPerModule = Math.max(1, parseInt(document.getElementById("customCableFibers").value, 10) || 1);
  const name = document.getElementById("newCableName").value.trim();
  addCable(modules * fibersPerModule, name, fibersPerModule, true); // isCustom -> άχρωμες ίνες, χρώμα χειροκίνητα
  hideAllModals();
});

document.getElementById("newCableConfirm").addEventListener("click", () => {
  const typeVal = document.getElementById("newCableType").value;
  const name = document.getElementById("newCableName").value.trim();
  if (typeVal === "custom") return; // η "Προσθήκη" εδώ δεν εφαρμόζεται σε custom - διαχειρίζεται από το popup
  if (typeVal === "12d") {
    addCable(12, name, 6); // 12 ίνες, 2 modules των 6 ινών, εναλλακτική παλέτα
  } else {
    addCable(parseInt(typeVal, 10), name, 12);
  }
  hideAllModals();
});

document.getElementById("addSplitterBtn").addEventListener("click", () => {
  document.getElementById("newSplitterName").value = "";
  document.getElementById("newSplitterRatio").value = "4";
  showModal("modalAddSplitter");
});
document.getElementById("newSplitterCancel").addEventListener("click", hideAllModals);
document.getElementById("newSplitterConfirm").addEventListener("click", () => {
  const outputs = parseInt(document.getElementById("newSplitterRatio").value, 10);
  const name = document.getElementById("newSplitterName").value.trim();
  addSplitter(outputs, name);
  hideAllModals();
});
