/* ============================================================
   MODAL: Ρυθμίσεις ίνας
   Δημιουργία/αλλαγή/διαγραφή κόλλησης, δήλωση defected, και
   χειροκίνητη παράκαμψη του χρώματος της ίνας (πέραν των
   στάνταρ επιλογών παλέτας).
   ============================================================ */

function openFiberSettings(cableId, fiberIndex) {
  ctx.fiberSettings = { cableId, fiberIndex };
  const cable = getCable(cableId);
  const fc = fiberColor(cable, fiberIndex);
  const splice = findSpliceForFiber(cableId, fiberIndex);
  const pigInfo = fiberPigtailInfo(cableId, fiberIndex);

  const portLabel = cable.isSplitter
    ? (fiberIndex === 0 ? t("input_port") : t("output_port_n", { n: fiberIndex }))
    : t("fiber_n", { n: fiberIndex + 1 });

  const infoBox = document.getElementById("fiberInfoBox");
  let html = `<b>${cable.name}</b><br>${portLabel} — ${fc.name}`;

  document.getElementById("fiberSpliceChooser").classList.add("hidden");
  document.getElementById("fiberPigtailBtn").textContent = pigInfo ? t("remove_pigtail_btn") : t("add_pigtail_btn");

  if (splice && splice.defected) {
    html += `<br><span style="color:#ff6b6b">${t("status_defected")}</span>`;
    document.getElementById("fiberNoSpliceActions").classList.add("hidden");
    document.getElementById("fiberSpliceActions").classList.add("hidden");
    document.getElementById("fiberDefectedBtn").textContent = t("undo_defected_btn");
  } else if (splice && !splice.b && splice.pigtail) {
    html += `<br><span style="color:#3b82f6">${t("status_pigtail")}</span>`;
    document.getElementById("fiberNoSpliceActions").classList.add("hidden");
    document.getElementById("fiberSpliceActions").classList.add("hidden");
    document.getElementById("fiberDefectedBtn").textContent = t("mark_defected_btn");
  } else if (splice && splice.b) {
    const other = otherEnd(splice, cableId, fiberIndex);
    const otherCable = getCable(other.cableId);
    const otherColor = fiberColor(otherCable, other.fiberIndex);
    const otherLabel = otherCable.isSplitter
      ? (other.fiberIndex === 0 ? t("input_port") : t("output_port_n", { n: other.fiberIndex }))
      : t("fiber_n", { n: other.fiberIndex + 1 });
    html += `<br>${t("spliced_with")} <b>${otherCable.name}</b>, ${otherLabel} (${otherColor.name})`;
    if (pigInfo) html += `<br><span style="color:#3b82f6">${t("via_pigtail")}</span>`;
    document.getElementById("fiberNoSpliceActions").classList.add("hidden");
    document.getElementById("fiberSpliceActions").classList.remove("hidden");
    document.getElementById("fiberDefectedBtn").textContent = t("mark_defected_btn");
  } else {
    html += `<br>${t("status_unspliced")}`;
    document.getElementById("fiberNoSpliceActions").classList.remove("hidden");
    document.getElementById("fiberSpliceActions").classList.add("hidden");
    document.getElementById("fiberDefectedBtn").textContent = t("mark_defected_btn");
  }

  infoBox.innerHTML = html;

  // --- Χειροκίνητη παράκαμψη χρώματος ίνας ---
  const colorInput = document.getElementById("fiberColorOverrideInput");
  colorInput.value = fc.hex === "#f5f5f5" ? "#f5f5f5" : fc.hex; // color inputs need a valid hex
  const hasOverride = !!(cable.fiberColorOverrides && cable.fiberColorOverrides[fiberIndex]);
  document.getElementById("fiberColorResetBtn").classList.toggle("hidden", !hasOverride);

  showModal("modalFiberSettings");
}

document.getElementById("fiberSettingsClose").addEventListener("click", hideAllModals);

document.getElementById("fiberColorOverrideInput").addEventListener("input", (e) => {
  const { cableId, fiberIndex } = ctx.fiberSettings;
  const cable = getCable(cableId);
  setFiberColorOverride(cable, fiberIndex, e.target.value);
  document.getElementById("fiberColorResetBtn").classList.remove("hidden");
  render();
});
document.getElementById("fiberColorResetBtn").addEventListener("click", () => {
  const { cableId, fiberIndex } = ctx.fiberSettings;
  const cable = getCable(cableId);
  clearFiberColorOverride(cable, fiberIndex);
  const fc = fiberColor(cable, fiberIndex);
  document.getElementById("fiberColorOverrideInput").value = fc.hex;
  document.getElementById("fiberColorResetBtn").classList.add("hidden");
  render();
});

document.getElementById("fiberDefectedBtn").addEventListener("click", () => {
  const { cableId, fiberIndex } = ctx.fiberSettings;
  const splice = findSpliceForFiber(cableId, fiberIndex);
  if (splice && splice.defected) {
    clearDefected(cableId, fiberIndex);
  } else {
    markDefected(cableId, fiberIndex);
  }
  hideAllModals();
});

document.getElementById("fiberPigtailBtn").addEventListener("click", () => {
  const { cableId, fiberIndex } = ctx.fiberSettings;
  const pigInfo = fiberPigtailInfo(cableId, fiberIndex);
  if (pigInfo) {
    clearPigtail(cableId, fiberIndex);
  } else {
    markPigtail(cableId, fiberIndex);
  }
  hideAllModals();
});

document.getElementById("fiberDeleteSpliceBtn").addEventListener("click", () => {
  const { cableId, fiberIndex } = ctx.fiberSettings;
  removeSpliceForFiber(cableId, fiberIndex);
  render();
  hideAllModals();
});

document.getElementById("fiberCreateSpliceBtn").addEventListener("click", openSpliceChooser);
document.getElementById("fiberChangeSpliceBtn").addEventListener("click", openSpliceChooser);

function openSpliceChooser() {
  const { cableId } = ctx.fiberSettings;
  const targetSelect = document.getElementById("spliceTargetCable");
  targetSelect.innerHTML = "";
  state.cables.filter(c => c.id !== cableId).forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.name;
    targetSelect.appendChild(opt);
  });
  if (targetSelect.options.length === 0) {
    alert(t("no_other_cable"));
    return;
  }
  targetSelect.onchange = renderSpliceTargetModuleOptions;
  renderSpliceTargetModuleOptions();
  document.getElementById("fiberSpliceChooser").classList.remove("hidden");
}

// Module-προορισμού dropdown: by default προτείνει το module του καλωδίου
// στόχου με το ΙΔΙΟ χρώμα με το module της ίνας-πηγής (ίδια λογική με το
// "Αποστολή ινών"), αλλά ο χρήστης μπορεί να διαλέξει οποιοδήποτε άλλο.
function renderSpliceTargetModuleOptions() {
  const { cableId, fiberIndex } = ctx.fiberSettings;
  const sourceCable = getCable(cableId);
  const targetCableId = document.getElementById("spliceTargetCable").value;
  const targetCable = getCable(targetCableId);
  const moduleSelect = document.getElementById("spliceTargetModule");
  moduleSelect.innerHTML = "";

  const sourceModule = moduleIndex(sourceCable, fiberIndex);
  const nTargetMod = moduleCount(targetCable);
  const defaultModule = defaultTargetModuleFor(sourceCable, sourceModule, targetCable);

  for (let m = 0; m < nTargetMod; m++) {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = "Module " + (m + 1);
    opt.style.background = targetCable.moduleColors[m] || DEFAULT_MODULE_COLOR;
    if (m === defaultModule) opt.selected = true;
    moduleSelect.appendChild(opt);
  }

  moduleSelect.onchange = renderSpliceTargetFiberOptions;
  renderSpliceTargetFiberOptions();
}

function renderSpliceTargetFiberOptions() {
  const { cableId, fiberIndex } = ctx.fiberSettings;
  const sourceCable = getCable(cableId);
  const targetCableId = document.getElementById("spliceTargetCable").value;
  const targetCable = getCable(targetCableId);
  const targetModule = parseInt(document.getElementById("spliceTargetModule").value, 10);
  const fiberSelect = document.getElementById("spliceTargetFiber");
  fiberSelect.innerHTML = "";

  const targetModSize = moduleSizeOf(targetCable);
  const srcModSize = moduleSizeOf(sourceCable);
  const modStart = targetModule * targetModSize;
  const modEnd = Math.min(modStart + targetModSize, targetCable.fiberCount);
  const sourcePos = fiberIndex % srcModSize; // θέση/χρώμα μέσα στο module πηγής

  for (let i = modStart; i < modEnd; i++) {
    const fc = fiberColor(targetCable, i);
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent = fiberDisplayLabel(targetCable, i) + ". " + fc.name;
    if ((i % targetModSize) === sourcePos) opt.selected = true; // default: ίδια θέση/χρώμα
    fiberSelect.appendChild(opt);
  }
}

document.getElementById("spliceChooserCancel").addEventListener("click", () => {
  document.getElementById("fiberSpliceChooser").classList.add("hidden");
});
document.getElementById("spliceChooserConfirm").addEventListener("click", () => {
  const { cableId, fiberIndex } = ctx.fiberSettings;
  const targetCableId = document.getElementById("spliceTargetCable").value;
  const targetFiberIndex = parseInt(document.getElementById("spliceTargetFiber").value, 10);
  addSplice(cableId, fiberIndex, targetCableId, targetFiberIndex);
  hideAllModals();
});
