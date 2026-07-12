/* ============================================================
   MODAL: Ρυθμίσεις καλωδίου
   Μετονομασία, χρώματα module, κατεύθυνση ινών (facing arrows),
   αποστολή ινών (άνοιγμα), διαγραφή καλωδίου.
   ============================================================ */

function openCableSettings(cableId) {
  ctx.cableSettingsId = cableId;
  const cable = getCable(cableId);
  document.getElementById("cableRenameInput").value = cable.name;

  const currentFacing = facingOf(cable);
  document.querySelectorAll("#facingArrows .facing-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.facing === currentFacing);
  });

  const listEl = document.getElementById("moduleColorList");
  listEl.innerHTML = "";
  const modSize = moduleSizeOf(cable);
  cable.moduleColors.forEach((color, i) => {
    const row = document.createElement("div");
    row.className = "module-color-row";
    const label = document.createElement("span");
    const rangeStart = i * modSize + 1;
    const rangeEnd = Math.min((i + 1) * modSize, cable.fiberCount);
    const rangeLabel = cable.isSplitter ? t("all_ports") : t("fibers_range", { start: rangeStart, end: rangeEnd });
    label.textContent = t("module_color_row_label", { n: i + 1, range: rangeLabel });
    const input = document.createElement("input");
    input.type = "color";
    input.value = color;
    input.addEventListener("input", () => { cable.moduleColors[i] = input.value; });
    row.appendChild(label);
    row.appendChild(input);
    listEl.appendChild(row);
  });

  showModal("modalCableSettings");
}
document.getElementById("cableSettingsClose").addEventListener("click", hideAllModals);
document.getElementById("cableSettingsSave").addEventListener("click", () => {
  const cable = getCable(ctx.cableSettingsId);
  const newName = document.getElementById("cableRenameInput").value.trim();
  if (newName) cable.name = newName;
  hideAllModals();
  render();
});
document.getElementById("cableDeleteBtn").addEventListener("click", () => {
  if (confirm(t("confirm_delete_cable"))) {
    deleteCable(ctx.cableSettingsId);
    hideAllModals();
  }
});
document.getElementById("cableDeleteSplicesBtn").addEventListener("click", () => {
  if (confirm(t("confirm_delete_splices"))) {
    deleteAllSplicesForCable(ctx.cableSettingsId);
    hideAllModals();
  }
});
document.getElementById("cableSendFibersBtn").addEventListener("click", () => {
  openSendFibersModal(ctx.cableSettingsId);
});
document.getElementById("cableDuplicateBtn").addEventListener("click", () => {
  duplicateCable(ctx.cableSettingsId);
  hideAllModals();
});

document.querySelectorAll("#facingArrows .facing-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const cable = getCable(ctx.cableSettingsId);
    if (!cable) return;
    cable.facing = btn.dataset.facing; // always set the absolute target orientation
    document.querySelectorAll("#facingArrows .facing-btn").forEach(b => b.classList.toggle("active", b === btn));
    render();
  });
});