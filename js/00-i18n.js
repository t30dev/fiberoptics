/* ============================================================
   I18N
   Λεξικό μεταφράσεων (Ελληνικά / English) + βοηθητικές συναρτήσεις.
   Πρέπει να φορτώνει ΠΡΩΤΟ - πριν από όλα τα άλλα αρχεία, ώστε η
   t() να είναι διαθέσιμη παντού (constants, model, render, modals).
   ============================================================ */

const translations = {
  el: {
    app_title: "Fiber Splice Map",
    menu_btn_title: "Μενού",
    zoom_aria: "Ζουμ",
    zoom_reset_title: "Επαναφορά προβολής",

    settings_heading: "Ρυθμίσεις",
    bg_color_label: "Χρώμα φόντου",
    language_label: "Γλώσσα",

    add_cable_btn: "+ Προσθήκη καλωδίου",
    add_splitter_btn: "+ Προσθήκη splitter",
    cables_heading: "Καλώδια",
    no_cables_yet: "Δεν υπάρχουν ακόμη καλώδια.",
    show_fiber_numbers: "Εμφάνιση αριθμών ινών",
    export_import_heading: "Export / Import",
    export_import_btn: "Export / Import…",
    modal_export_import_title: "Export / Import",
    export_png_btn: "Export PNG",
    export_svg_btn: "Export SVG",
    share_svg_btn: "Μοιρασμός SVG (κινητό)",
    export_json_btn: "Export JSON",
    import_json_btn: "Import JSON",
    clear_all_btn: "Καθαρισμός όλων",

    modal_add_cable_title: "Προσθήκη καλωδίου",
    cable_type_label: "Τύπος καλωδίου (πλήθος ινών)",
    opt_12: "12 ίνες",
    opt_24: "24 ίνες",
    opt_48: "48 ίνες",
    opt_72: "72 ίνες",
    opt_96: "96 ίνες",
    opt_144: "144 ίνες",
    opt_12d: "12 ίνες (διπλό module 6+6)",
    opt_custom: "Custom καλώδιο",
    cable_name_label: "Όνομα καλωδίου",
    cable_name_placeholder: "π.χ. Καλώδιο Α",
    cancel_btn: "Άκυρο",
    add_btn: "Προσθήκη",

    modal_custom_cable_title: "Custom καλώδιο",
    custom_modules_label: "Αριθμός modules",
    custom_fibers_label: "Ίνες ανά module",

    modal_add_splitter_title: "Προσθήκη splitter",
    splitter_ratio_label: "Λόγος διαχωρισμού (1 είσοδος → Ν έξοδοι)",
    splitter_name_label: "Όνομα splitter",
    splitter_name_placeholder: "π.χ. Splitter 1",

    modal_cable_settings_title: "Ρυθμίσεις καλωδίου",
    name_label: "Όνομα",
    facing_label: "Κατεύθυνση ινών (πριν συνδεθούν)",
    facing_top: "Πάνω",
    facing_left: "Αριστερά",
    facing_right: "Δεξιά",
    facing_bottom: "Κάτω",
    cable_settings_hint: "Σύρε το καλώδιο από τον τίτλο του για να το μετακινήσεις. Ένα απλό κλικ (χωρίς μετακίνηση) ανοίγει αυτό το παράθυρο.",
    send_fibers_btn: "Αποστολή ινών…",
    duplicate_cable_btn: "Duplicate καλωδίου",
    cable_copy_suffix: " (αντίγραφο)",
    delete_splices_btn: "Διαγραφή κολλήσεων",
    delete_cable_btn: "Διαγραφή καλωδίου",
    close_btn: "Κλείσιμο",
    save_btn: "Αποθήκευση",

    modal_send_fibers_title: "Αποστολή ινών",
    target_cable_label: "Καλώδιο προορισμού",
    send_fibers_hint: "Επίλεξε τις ίνες πηγής που θες να συνδεθούν (χρώμα-με-χρώμα) στο καλώδιο προορισμού.",
    select_all_btn: "Επιλογή όλων",
    deselect_all_btn: "Αποεπιλογή όλων",
    splice_selected_btn: "Σύνδεση επιλεγμένων",

    modal_fiber_settings_title: "Ρυθμίσεις ίνας",
    fiber_color_override_label: "Χρώμα ίνας (χειροκίνητα)",
    reset_color_btn: "↺ Αρχικό",
    create_splice_btn: "Δημιουργία κόλλησης…",
    change_splice_btn: "Αλλαγή κόλλησης…",
    delete_splice_btn: "Διαγραφή κόλλησης",
    add_pigtail_btn: "Προσθήκη pigtail",
    remove_pigtail_btn: "Αφαίρεση pigtail",
    mark_defected_btn: "Δήλωση defected",
    undo_defected_btn: "Αναίρεση defected",
    target_module_label: "Module προορισμού",
    target_fiber_label: "Ίνα προορισμού",
    confirm_btn: "Επιβεβαίωση",

    module_color_row_label: "Module {n} ({range}) χρώμα:",
    all_ports: "όλες οι θύρες",
    fibers_range: "ίνες {start}-{end}",
    confirm_delete_cable: "Διαγραφή του καλωδίου και όλων των κολλήσεών του;",
    confirm_delete_splices: "Διαγραφή όλων των κολλήσεων αυτού του καλωδίου; (Το καλώδιο δεν θα διαγραφεί)",
    need_another_cable: "Χρειάζεται τουλάχιστον ένα ακόμη καλώδιο για αποστολή ινών.",
    arrow_to_fiber: " \u2192 {cable} ίνα {n}",
    no_target_in_module: "— δεν υπάρχει στόχος σε αυτό το module",
    both_already_spliced: "— και οι δύο ήδη συνδεδεμένες (θα ξαναγίνει σύνδεση)",
    already_spliced_move: "— ήδη συνδεδεμένη (θα μετακινηθεί)",
    target_already_spliced: "— ο στόχος είναι ήδη συνδεδεμένος (θα αντικατασταθεί)",
    no_other_cable: "Δεν υπάρχει άλλο καλώδιο για σύνδεση.",
    input_port: "Είσοδος",
    output_port_n: "Έξοδος {n}",
    next_free_port: "→ επόμενη ελεύθερη θύρα",
    no_free_ports: "— δεν έχουν μείνει ελεύθερες θύρες στον splitter",
    fiber_n: "Ίνα {n}",
    status_defected: "Κατάσταση: DEFECTED ✕",
    status_pigtail: "Κατάσταση: PIGTAIL (τερματισμός)",
    spliced_with: "Συνδεδεμένη με:",
    via_pigtail: "(σύνδεση μέσω pigtail)",
    status_unspliced: "Κατάσταση: χωρίς κόλληση",
    invalid_json: "Μη έγκυρο αρχείο JSON.",
    share_unsupported: "Η συσκευή/browser σου δεν υποστηρίζει άμεσο διαμοιρασμό. Το SVG αποθηκεύτηκε — άνοιξέ το από τα Αρχεία/Files και στείλε το από εκεί.",
    confirm_clear_all: "Διαγραφή όλων των καλωδίων και κολλήσεων;",
    cable_default_name: "Καλώδιο {n}",
    custom_color: "Προσαρμοσμένο",
    color_label: "χρώμα:",

    color_blue: "Μπλε", color_orange: "Πορτοκαλί", color_green: "Πράσινο",
    color_brown: "Καφέ", color_grey: "Γκρι", color_white: "Λευκό",
    color_red: "Κόκκινο", color_black: "Μαύρο", color_yellow: "Κίτρινο",
    color_purple: "Μωβ", color_pink: "Ροζ", color_aqua: "Aqua",
    color_colorless: "Άχρωμη",
  },

  en: {
    app_title: "Fiber Splice Map",
    menu_btn_title: "Menu",
    zoom_aria: "Zoom",
    zoom_reset_title: "Reset view",

    settings_heading: "Settings",
    bg_color_label: "Background color",
    language_label: "Language",

    add_cable_btn: "+ Add cable",
    add_splitter_btn: "+ Add splitter",
    cables_heading: "Cables",
    no_cables_yet: "No cables yet.",
    show_fiber_numbers: "Show fiber numbers",
    export_import_heading: "Export / Import",
    export_import_btn: "Export / Import…",
    modal_export_import_title: "Export / Import",
    export_png_btn: "Export PNG",
    export_svg_btn: "Export SVG",
    share_svg_btn: "Share SVG (mobile)",
    export_json_btn: "Export JSON",
    import_json_btn: "Import JSON",
    clear_all_btn: "Clear all",

    modal_add_cable_title: "Add cable",
    cable_type_label: "Cable type (fiber count)",
    opt_12: "12 fibers",
    opt_24: "24 fibers",
    opt_48: "48 fibers",
    opt_72: "72 fibers",
    opt_96: "96 fibers",
    opt_144: "144 fibers",
    opt_12d: "12 fibers (dual module 6+6)",
    opt_custom: "Custom cable",
    cable_name_label: "Cable name",
    cable_name_placeholder: "e.g. Cable A",
    cancel_btn: "Cancel",
    add_btn: "Add",

    modal_custom_cable_title: "Custom cable",
    custom_modules_label: "Number of modules",
    custom_fibers_label: "Fibers per module",

    modal_add_splitter_title: "Add splitter",
    splitter_ratio_label: "Split ratio (1 input → N outputs)",
    splitter_name_label: "Splitter name",
    splitter_name_placeholder: "e.g. Splitter 1",

    modal_cable_settings_title: "Cable settings",
    name_label: "Name",
    facing_label: "Fiber direction (before splicing)",
    facing_top: "Up",
    facing_left: "Left",
    facing_right: "Right",
    facing_bottom: "Down",
    cable_settings_hint: "Drag the cable by its title to move it. A single click (without dragging) opens this window.",
    send_fibers_btn: "Send fibers…",
    duplicate_cable_btn: "Duplicate cable",
    cable_copy_suffix: " (copy)",
    delete_splices_btn: "Delete splices",
    delete_cable_btn: "Delete cable",
    close_btn: "Close",
    save_btn: "Save",

    modal_send_fibers_title: "Send fibers",
    target_cable_label: "Target cable",
    send_fibers_hint: "Select the source fibers you want to splice (color-to-color) into the target cable.",
    select_all_btn: "Select all",
    deselect_all_btn: "Deselect all",
    splice_selected_btn: "Splice selected",

    modal_fiber_settings_title: "Fiber settings",
    fiber_color_override_label: "Fiber color (manual)",
    reset_color_btn: "↺ Original",
    create_splice_btn: "Create splice…",
    change_splice_btn: "Change splice…",
    delete_splice_btn: "Delete splice",
    add_pigtail_btn: "Add pigtail",
    remove_pigtail_btn: "Remove pigtail",
    mark_defected_btn: "Mark defected",
    undo_defected_btn: "Undo defected",
    target_module_label: "Target module",
    target_fiber_label: "Target fiber",
    confirm_btn: "Confirm",

    module_color_row_label: "Module {n} ({range}) color:",
    all_ports: "all ports",
    fibers_range: "fibers {start}-{end}",
    confirm_delete_cable: "Delete this cable and all its splices?",
    confirm_delete_splices: "Delete all splices for this cable? (The cable itself will not be deleted)",
    need_another_cable: "You need at least one more cable to send fibers to.",
    arrow_to_fiber: " \u2192 {cable} fiber {n}",
    no_target_in_module: "— no target available in this module",
    both_already_spliced: "— both already spliced (will be re-spliced)",
    already_spliced_move: "— already spliced (will move)",
    target_already_spliced: "— target already spliced (will be replaced)",
    no_other_cable: "There is no other cable to splice with.",
    input_port: "Input",
    output_port_n: "Output {n}",
    next_free_port: "\u2192 next free port",
    no_free_ports: "— no free ports left on the splitter",
    fiber_n: "Fiber {n}",
    status_defected: "Status: DEFECTED ✕",
    status_pigtail: "Status: PIGTAIL (terminated)",
    spliced_with: "Spliced with:",
    via_pigtail: "(connected via pigtail)",
    status_unspliced: "Status: not spliced",
    invalid_json: "Invalid JSON file.",
    share_unsupported: "Your device/browser doesn't support direct sharing. The SVG has been saved — open it from Files and share it from there.",
    confirm_clear_all: "Delete all cables and splices?",
    cable_default_name: "Cable {n}",
    custom_color: "Custom",
    color_label: "color:",

    color_blue: "Blue", color_orange: "Orange", color_green: "Green",
    color_brown: "Brown", color_grey: "Grey", color_white: "White",
    color_red: "Red", color_black: "Black", color_yellow: "Yellow",
    color_purple: "Purple", color_pink: "Pink", color_aqua: "Aqua",
    color_colorless: "Colorless",
  },
};

let currentLang = (function () {
  try {
    const saved = localStorage.getItem("fiberMapLang");
    if (saved === "el" || saved === "en") return saved;
  } catch (e) {}
  return "el";
})();

// t("key") -> translated string. t("key", {n:3}) -> replaces {n} placeholders.
function t(key, vars) {
  const dict = translations[currentLang] || translations.el;
  let str = dict[key] !== undefined ? dict[key] : (translations.el[key] !== undefined ? translations.el[key] : key);
  if (vars) {
    Object.keys(vars).forEach(k => {
      str = str.replace("{" + k + "}", vars[k]);
    });
  }
  return str;
}

// Applies translations to every element in the DOM tagged with data-i18n*
// attributes. Called on load and every time the language changes.
function applyStaticTranslations() {
  document.documentElement.lang = currentLang;
  document.title = t("app_title");

  document.querySelectorAll("[data-i18n]").forEach(el => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    el.placeholder = t(el.getAttribute("data-i18n-placeholder"));
  });
  document.querySelectorAll("[data-i18n-title]").forEach(el => {
    el.title = t(el.getAttribute("data-i18n-title"));
  });
  document.querySelectorAll("[data-i18n-aria]").forEach(el => {
    el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria")));
  });

  const langToggle = document.getElementById("langToggle");
  if (langToggle) langToggle.classList.toggle("is-en", currentLang === "en");
}

function setLang(lang) {
  if (lang !== "el" && lang !== "en") return;
  currentLang = lang;
  try { localStorage.setItem("fiberMapLang", lang); } catch (e) {}
  applyStaticTranslations();
  if (typeof render === "function") render();
}
