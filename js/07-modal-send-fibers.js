/* ============================================================
   MODAL: Αποστολή ινών
   Compact grid από χρωματιστά κουτάκια (ένα ανά ίνα), με
   επιλογή/αποεπιλογή. Κάθε module πηγής έχει ΔΙΚΟ ΤΟΥ dropdown
   με το module-προορισμού· by default ταιριάζει module με το
   ΙΔΙΟ χρώμα στο καλώδιο-στόχο (αν δεν βρεθεί, ίδιο index, αλλιώς
   το πρώτο διαθέσιμο module) — αλλά ο χρήστης μπορεί να το αλλάξει
   ελεύθερα ώστε π.χ. να στείλει πράσινο module -> κόκκινο module.
   Λειτουργεί και όταν το μέγεθος module διαφέρει ανάμεσα στα δύο
   καλώδια (π.χ. καλώδιο 12F/διπλό-module με modules των 6 ινών).

   ΣΗΜΑΝΤΙΚΟ: όταν 2+ source modules (π.χ. τα δύο 6-ίνα modules ενός
   12F/διπλού-module καλωδίου) στοχεύουν το ΙΔΙΟ target module (π.χ.
   ένα κανονικό 12F module), δεν αρκεί το "posInModule" (0-5) για να
   βρεθεί η θέση μέσα στο target module — αλλιώς και τα δύο source
   modules θα έπεφταν πάνω στις ίδιες πρώτες 6 θέσεις του target.
   Γι' αυτό υπολογίζουμε ένα OFFSET ανά source module: πόσες ίνες
   έχουν ήδη "γεμίσει" σε αυτό το target module από PROHGOUMENA
   (μικρότερου index) source modules που στοχεύουν το ίδιο target.
   ============================================================ */

let sendFibersSelected = new Set();
// moduleIndex (του source cable) -> moduleIndex (του target cable)
let sendFibersModuleTarget = {};

function openSendFibersModal(cableId) {
  ctx.sendFibersCableId = cableId;
  const cable = getCable(cableId);

  const targetSelect = document.getElementById("sendTargetCable");
  targetSelect.innerHTML = "";
  state.cables.filter(c => c.id !== cableId).forEach(c => {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.name;
    targetSelect.appendChild(opt);
  });

  if (targetSelect.options.length === 0) {
    alert(t("need_another_cable"));
    return;
  }

  sendFibersSelected = new Set();
  sendFibersModuleTarget = {};
  renderSendFiberChecklist();
  targetSelect.onchange = () => {
    sendFibersSelected = new Set();
    sendFibersModuleTarget = {};
    renderSendFiberChecklist();
  };

  showModal("modalSendFibers");
}

// Βρίσκει το πιο λογικό module-στόχο για ένα δοσμένο module πηγής:
//  1) module του στόχου με ΤΟ ΙΔΙΟ χρώμα (π.χ. πράσινο -> πράσινο)
//  2) αν δεν υπάρχει, το module με τον ίδιο index (module 2 -> module 2)
//  3) αλλιώς το πρώτο διαθέσιμο module του στόχου (0)
function defaultTargetModuleFor(sourceCable, sourceModuleIndex, targetCable) {
  const nTargetMod = moduleCount(targetCable);
  const srcColor = (sourceCable.moduleColors[sourceModuleIndex] || DEFAULT_MODULE_COLOR).toLowerCase();

  for (let m = 0; m < nTargetMod; m++) {
    const c = (targetCable.moduleColors[m] || DEFAULT_MODULE_COLOR).toLowerCase();
    if (c === srcColor) return m;
  }
  // ΣΗΜΑΝΤΙΚΟ: όχι πάντα "return 0" εδώ — αλλιώς π.χ. ένα 144άρι (12 source
  // modules) πάνω σε ένα 24άρι (2 target modules) θα έδινε default ΟΛΑ τα
  // modules από το 3ο και μετά στο ΙΔΙΟ target module 1, "γεμίζοντάς" το
  // στα χαρτιά και αφήνοντας τα υπόλοιπα modules μπλοκαρισμένα by default.
  // Με round-robin (modulo) οι default τιμές μοιράζονται, αλλά -όπως και
  // πριν- ο χρήστης μπορεί ελεύθερα να αλλάξει το dropdown κάθε module.
  return sourceModuleIndex % nTargetMod;
}

// Υπολογίζει, για κάθε source module, το OFFSET (θέση εκκίνησης) μέσα
// στο target module που του έχει ανατεθεί — ώστε πολλαπλά source modules
// που στοχεύουν το ΙΔΙΟ target module να "στοιβάζονται" διαδοχικά αντί
// να πέφτουν όλα στις ίδιες πρώτες θέσεις.
// π.χ. 12F διπλό-module (2 x 6 ίνες) -> 12F κανονικό (1 x 12 ίνες):
//   Module 1 (source) -> offset 0  (θέσεις 0-5 του target module)
//   Module 2 (source) -> offset 6  (θέσεις 6-11 του target module)
function computeModuleOffsets(cable, moduleTargetMap, targetModSize) {
  const srcModSize = moduleSizeOf(cable);
  const nMod = moduleCount(cable);
  const offsets = {};

  // Το "στοίβαγμα" (πολλά source modules -> ίδιο target module, το ένα μετά
  // το άλλο) έχει νόημα ΜΟΝΟ όταν τα source modules είναι πραγματικά πιο
  // μικρά από το target module (π.χ. 12F διπλό-module με modules των 6 ίνες
  // -> κανονικό 12F module) — τότε χρειάζεται να "χωρέσουν" 2 μικρά μέσα σε
  // 1 μεγάλο. Όταν το source module είναι ΙΣΟ ή ΜΕΓΑΛΥΤΕΡΟ από το target
  // module (π.χ. 144άρι -> 24άρι, modules των 12 ινών και στα δύο), ΚΑΘΕ
  // source module πρέπει να μπορεί να στοχεύσει ΟΠΟΙΟΔΗΠΟΤΕ target module
  // ανεξάρτητα από τα υπόλοιπα modules — αλλιώς modules που κανείς δεν
  // επέλεξε να στείλει "κλειδώνουν" άλλα modules μπλοκάροντάς τα εντελώς.
  if (!targetModSize || srcModSize >= targetModSize) {
    for (let m = 0; m < nMod; m++) offsets[m] = 0;
    return offsets;
  }

  const usedPerTarget = {}; // targetModuleIndex -> πόσες θέσεις έχουν ήδη πιαστεί
  for (let m = 0; m < nMod; m++) {
    const t = moduleTargetMap[m];
    if (t === undefined) continue;
    if (usedPerTarget[t] === undefined) usedPerTarget[t] = 0;
    offsets[m] = usedPerTarget[t];

    const modStart = m * srcModSize;
    const modEnd = Math.min(modStart + srcModSize, cable.fiberCount);
    usedPerTarget[t] += (modEnd - modStart);
  }
  return offsets;
}

// ------------------------------------------------------------
// Μία και μοναδική "πηγή αλήθειας" για το ΠΟΥ πάει κάθε ίνα πηγής —
// χρησιμοποιείται και στο render του checklist, και στο "επιλογή όλων",
// και στο τελικό confirm, ώστε τα 3 σημεία να δείχνουν/κάνουν ΠΑΝΤΑ το
// ίδιο ακριβώς πράγμα. Επιστρέφει Map(sourceFiberIndex -> targetFiberIndex
// ή null αν δεν υπάρχει διαθέσιμος στόχος για αυτή την ίνα).
function buildSendFiberTargetMap(cable, targetCable, moduleTargetMap) {
  const map = new Map();
  if (!targetCable) return map;

  // --- ΣΤΟΧΟΣ είναι splitter -------------------------------------------
  // Οι θύρες εξόδου ενός splitter δεν έχουν πια "modules"/χρώματα, οπότε
  // δεν έχει νόημα module-to-module αντιστοίχιση θέσης· απλά γεμίζουμε
  // διαδοχικά τις ΠΡΩΤΕΣ ΕΛΕΥΘΕΡΕΣ θύρες εξόδου (ποτέ τη θύρα 0 = IN),
  // π.χ. αν οι θύρες 1 και 3 είναι ήδη πιασμένες, οι επόμενες ίνες που
  // στέλνουμε πιάνουν 2, 4, 5, ...
  //
  // ΣΗΜΑΝΤΙΚΟ: η αντιστοίχιση ΔΕΝ πρέπει να βασίζεται στον απόλυτο αριθμό
  // της ίνας-πηγής (π.χ. ίνα 19 -> θύρα 19), αλλιώς αν στείλεις μόνο τις
  // ίνες 19-24 (χωρίς τις 1-18) θα "δεσμεύονταν" νοητά οι πρώτες 18 θύρες
  // για ίνες που δεν στέλνονται καν. Γι' αυτό οι ΗΔΗ ΕΠΙΛΕΓΜΕΝΕΣ ίνες (με
  // σειρά index) παίρνουν πάντα πρώτες τις πρώτες ελεύθερες θύρες· οι μη
  // επιλεγμένες παίρνουν (μόνο για προεπισκόπηση) ό,τι απομένει.
  if (targetCable.isSplitter) {
    const freePorts = [];
    for (let p = 1; p < targetCable.fiberCount; p++) {
      if (!findSpliceForFiber(targetCable.id, p)) freePorts.push(p);
    }

    const eligible = [];
    for (let i = 0; i < cable.fiberCount; i++) {
      if (cable.isSplitter && i === 0) { map.set(i, null); continue; } // ποτέ η IN ως πηγή
      eligible.push(i);
    }

    const selected = eligible.filter(i => sendFibersSelected.has(i));
    const unselected = eligible.filter(i => !sendFibersSelected.has(i));
    const ordered = selected.concat(unselected);

    ordered.forEach((i, k) => {
      map.set(i, k < freePorts.length ? freePorts[k] : null);
    });
    return map;
  }

  // --- Κανονική περίπτωση: στόχος κανονικό καλώδιο ---------------------
  const srcModSize = moduleSizeOf(cable);
  const nMod = moduleCount(cable);
  const targetModSize = moduleSizeOf(targetCable);
  const moduleOffsets = computeModuleOffsets(cable, moduleTargetMap, targetModSize);

  for (let m = 0; m < nMod; m++) {
    const modStart = (cable.isSplitter && m === 0) ? 1 : m * srcModSize;
    const modEnd = Math.min(m * srcModSize + srcModSize, cable.fiberCount);
    const targetModule = moduleTargetMap[m];

    for (let i = modStart; i < modEnd; i++) {
      if (targetModule === undefined) { map.set(i, null); continue; }
      const posInModule = (cable.isSplitter && m === 0) ? (i - 1) : (i % srcModSize);
      const targetPosInModule = (moduleOffsets[m] || 0) + posInModule;

      let targetIndex;
      if (cable.isSplitter) {
        // Splitter ΠΗΓΗ -> κανονικό καλώδιο: οι θύρες εξόδου "τρέχουν"
        // συνεχόμενα, ξεχειλίζοντας αυτόματα στο ΕΠΟΜΕΝΟ module του
        // στόχου όταν γεμίσει το τρέχον — δεν κολλάνε στο μέγεθος ΕΝΟΣ
        // και μόνο target module.
        const modAdd = Math.floor(targetPosInModule / targetModSize);
        const posActual = targetPosInModule % targetModSize;
        targetIndex = (targetModule + modAdd) * targetModSize + posActual;
      } else {
        targetIndex = targetPosInModule < targetModSize
          ? targetModule * targetModSize + targetPosInModule
          : null;
      }
      map.set(i, (targetIndex !== null && targetIndex < targetCable.fiberCount) ? targetIndex : null);
    }
  }
  return map;
}


// Compact grid: one small colored box per fiber, number inside, click to
// toggle selection. Grouped by module (μέγεθος module ανά καλώδιο), με ένα
// dropdown ανά module για να επιλέγεις σε ΠΟΙΟ module του καλωδίου-στόχου θα πάει
// (εκτός αν ο στόχος είναι splitter — τότε γεμίζει αυτόματα τις πρώτες
// ελεύθερες θύρες εξόδου, χωρίς dropdown).
function renderSendFiberChecklist() {
  const cable = getCable(ctx.sendFibersCableId);
  const targetId = document.getElementById("sendTargetCable").value;
  const targetCable = getCable(targetId);
  const listEl = document.getElementById("sendFiberChecklist");
  listEl.innerHTML = "";

  const srcModSize = moduleSizeOf(cable);
  const nMod = moduleCount(cable);
  const nTargetMod = targetCable ? moduleCount(targetCable) : 0;
  const targetIsSplitter = !!(targetCable && targetCable.isSplitter);

  // 1ο πέρασμα: βεβαιώσου ότι ΟΛΑ τα source modules έχουν target module
  // ανατεθειμένο (άχρηστο όταν ο στόχος είναι splitter, αλλά δεν πειράζει).
  if (targetCable && !targetIsSplitter) {
    for (let m = 0; m < nMod; m++) {
      if (sendFibersModuleTarget[m] === undefined) {
        sendFibersModuleTarget[m] = defaultTargetModuleFor(cable, m, targetCable);
      }
    }
  }
  const targetMap = buildSendFiberTargetMap(cable, targetCable, sendFibersModuleTarget);

  for (let m = 0; m < nMod; m++) {
    // Για splitters η θύρα 0 (IN) ΔΕΝ πρέπει ποτέ να εμφανίζεται εδώ ως
    // στελνόμενη ίνα — μόνο οι ΕΞΟΔΟΙ (1..Ν). Η IN συνδέεται ΜΟΝΟ χειροκίνητα
    // (κλικ στο δικό της tab -> Ρυθμίσεις ίνας). Γι' αυτό ξεκινάμε από τη
    // θύρα 1, ώστε η πρώτη ίνα να είναι πάντα η πρώτη ΕΞΟΔΟΣ, όχι η IN.
    const modStart = (cable.isSplitter && m === 0) ? 1 : m * srcModSize;
    const modEnd = Math.min(m * srcModSize + srcModSize, cable.fiberCount);
    const targetModule = targetCable ? sendFibersModuleTarget[m] : null;

    const group = document.createElement("div");
    group.className = "fiber-module-group";
    group.style.borderLeftColor = cable.moduleColors[m] || DEFAULT_MODULE_COLOR;

    const header = document.createElement("div");
    header.className = "fiber-module-header";
    const swatch = document.createElement("span");
    swatch.className = "fiber-module-swatch";
    swatch.style.background = cable.moduleColors[m] || DEFAULT_MODULE_COLOR;
    header.appendChild(swatch);
    header.appendChild(document.createTextNode("Module " + (m + 1)));

    if (targetIsSplitter) {
      // Στόχος splitter: καμία επιλογή module, γεμίζει αυτόματα τις πρώτες
      // ελεύθερες θύρες εξόδου — απλή ενημερωτική ετικέτα αντί για dropdown.
      header.appendChild(document.createTextNode(" " + t("next_free_port")));
    } else if (targetCable && nTargetMod > 0) {
      // --- Dropdown: module-στόχος στο καλώδιο προορισμού ---
      header.appendChild(document.createTextNode(" \u2192 "));
      const modSelect = document.createElement("select");
      modSelect.className = "fiber-module-target-select";
      for (let tm = 0; tm < nTargetMod; tm++) {
        const opt = document.createElement("option");
        opt.value = tm;
        opt.textContent = "Module " + (tm + 1);
        opt.style.background = targetCable.moduleColors[tm] || DEFAULT_MODULE_COLOR;
        if (tm === targetModule) opt.selected = true;
        modSelect.appendChild(opt);
      }
      modSelect.addEventListener("change", () => {
        sendFibersModuleTarget[m] = parseInt(modSelect.value, 10);
        renderSendFiberChecklist();
      });
      header.appendChild(modSelect);
    }

    group.appendChild(header);

    const cellsWrap = document.createElement("div");
    cellsWrap.className = "fiber-module-cells";

    for (let i = modStart; i < modEnd; i++) {
      const fc = fiberColor(cable, i);
      const targetIndex = targetMap.has(i) ? targetMap.get(i) : null;
      const alreadySpliced = !!findSpliceForFiber(cable.id, i);
      const targetHasMatch = targetIndex !== null;
      const targetAlreadySpliced = targetHasMatch && !!findSpliceForFiber(targetCable.id, targetIndex);

      const cell = document.createElement("div");
      cell.className = "fiber-cell"
        + (!targetHasMatch ? " disabled" : "")
        + ((alreadySpliced || targetAlreadySpliced) ? " taken" : "")
        + (sendFibersSelected.has(i) ? " selected" : "");
      cell.style.background = fc.hex;
      if (fc.hex === "#f5f5f5") cell.style.color = "#111";
      cell.textContent = fiberDisplayLabel(cable, i);

      let titleTxt = (i + 1) + ". " + fc.name;
      if (targetHasMatch) titleTxt += t("arrow_to_fiber", { cable: targetCable.name, n: targetIndex + 1 });
      if (!targetHasMatch) titleTxt += " " + (targetIsSplitter ? t("no_free_ports") : t("no_target_in_module"));
      else if (alreadySpliced && targetAlreadySpliced) titleTxt += " " + t("both_already_spliced");
      else if (alreadySpliced) titleTxt += " " + t("already_spliced_move");
      else if (targetAlreadySpliced) titleTxt += " " + t("target_already_spliced");
      cell.title = titleTxt;

      if (targetHasMatch) {
        cell.addEventListener("click", () => {
          if (sendFibersSelected.has(i)) sendFibersSelected.delete(i);
          else sendFibersSelected.add(i);
          // Ξαναφτιάχνουμε ολόκληρη τη λίστα ώστε η προεπισκόπηση θύρας-στόχου
          // (ειδικά όταν ο στόχος είναι splitter) να ενημερώνεται ζωντανά με
          // βάση τις ΤΡΕΧΟΥΣΕΣ επιλογές.
          renderSendFiberChecklist();
        });
      }

      cellsWrap.appendChild(cell);
    }

    group.appendChild(cellsWrap);
    listEl.appendChild(group);
  }
}

document.getElementById("sendFibersCancel").addEventListener("click", hideAllModals);
document.getElementById("sendFibersConfirm").addEventListener("click", () => {
  const cable = getCable(ctx.sendFibersCableId);
  const targetId = document.getElementById("sendTargetCable").value;
  const targetCable = getCable(targetId);
  const targetMap = buildSendFiberTargetMap(cable, targetCable, sendFibersModuleTarget);

  sendFibersSelected.forEach(i => {
    const targetIndex = targetMap.get(i);
    if (targetIndex === undefined || targetIndex === null) return;
    addSplice(cable.id, i, targetCable.id, targetIndex);
  });

  sendFibersSelected = new Set();
  hideAllModals();
});

document.getElementById("sendFibersSelectAll").addEventListener("click", () => {
  const cable = getCable(ctx.sendFibersCableId);
  const targetId = document.getElementById("sendTargetCable").value;
  const targetCable = getCable(targetId);
  const targetMap = buildSendFiberTargetMap(cable, targetCable, sendFibersModuleTarget);

  const startI = cable.isSplitter ? 1 : 0; // ποτέ η IN (θύρα 0) του splitter
  for (let i = startI; i < cable.fiberCount; i++) {
    const targetIndex = targetMap.get(i);
    if (targetIndex !== undefined && targetIndex !== null) {
      sendFibersSelected.add(i);
    }
  }
  renderSendFiberChecklist();
});

document.getElementById("sendFibersDeselectAll").addEventListener("click", () => {
  sendFibersSelected.clear();
  renderSendFiberChecklist();
});