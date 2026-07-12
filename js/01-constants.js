/* ============================================================
   CONSTANTS
   Χρώματα ινών + διαστάσεις σχεδίασης.
   Άλλαξε ΜΟΝΟ εδώ αν θες να αλλάξεις χρώματα ή μεγέθη.
   Τα ονόματα ΔΕΝ αποθηκεύονται εδώ πια σε σταθερή γλώσσα - κάθε χρώμα
   έχει ένα "key" και το εμφανιζόμενο όνομά του έρχεται από το i18n
   λεξικό (00-i18n.js, κλειδιά "color_<key>") μέσω της colorName().
   ============================================================ */

// Universal fiber color code (12 colors, in order)
const FIBER_COLORS = [
  { key: "blue",   hex: "#1d4ed8" },
  { key: "orange", hex: "#f97316" },
  { key: "green",  hex: "#16a34a" },
  { key: "brown",  hex: "#78350f" },
  { key: "grey",   hex: "#9ca3af" },
  { key: "white",  hex: "#f5f5f5" },
  { key: "red",    hex: "#dc2626" },
  { key: "black",  hex: "#111111" },
  { key: "yellow", hex: "#eab308" },
  { key: "purple", hex: "#7e22ce" },
  { key: "pink",   hex: "#f472b6" },
  { key: "aqua",   hex: "#06b6d4" },
];

const DEFAULT_MODULE_COLOR = "#7a7a7a";

// Χρώμα-δείκτης "άχρωμη ίνα" για custom καλώδια: οι ίνες ενός custom
// καλωδίου ΔΕΝ παίρνουν αυτόματα χρώμα από κάποια παλέτα (blue/orange/...),
// ξεκινούν όλες "άχρωμες" με αυτό το ουδέτερο γκρι και ο χρήστης τις
// χρωματίζει χειροκίνητα μία-μία (βλ. fiberColorOverrideInput, 08-modal-fiber-settings.js).
const COLORLESS_FIBER_HEX = "#d4d4d4";

// Εναλλακτική παλέτα 6 χρωμάτων για τον ειδικό τύπο καλωδίου "12 ίνες
// (διπλό module)": 2 modules των 6 ινών, και τα δύο modules χρησιμοποιούν
// αυτή ακριβώς τη σειρά χρωμάτων (διαφορετική από το βασικό 12-χρωμα code).
const DOUBLE_MODULE_FIBER_COLORS = [
  { key: "blue",   hex: "#1d4ed8" },
  { key: "green",  hex: "#16a34a" },
  { key: "grey",   hex: "#9ca3af" },
  { key: "white",  hex: "#f5f5f5" },
  { key: "red",    hex: "#dc2626" },
  { key: "yellow", hex: "#eab308" },
];

// Μεταφρασμένο όνομα χρώματος από το key του (βλ. 00-i18n.js).
function colorName(key) {
  return t("color_" + key);
}

// Layout constants
const ROW_H = 16;
const CABLE_WIDTH = 150;
const MODULE_BAR_W = 18;
const CABLE_GAP = 220;
const CABLE_GAP_Y = 70; // κενό ΚΑΤΩ από το τελευταίο καλώδιο όταν προσθέτουμε νέο (βλ. nextCablePosition σε 03-model.js)
const HEADER_H = 34;
const START_X = 60;
const START_Y = 40;

// --- 3-layer cable look: name band / module color band / fiber number band ---
const NAME_BAND_H = 34;    // top black band with the cable name
const MODULE_BAND_H = 14;  // colored band per module
const FIBER_BAND_H = 24;   // colored swatch + number per fiber
const COL_W = 22;          // pitch (width) per fiber along the flow axis
