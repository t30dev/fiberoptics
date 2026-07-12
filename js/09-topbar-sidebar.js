/* ============================================================
   TOPBAR / SIDEBAR CONTROLS
   Άνοιγμα-κλείσιμο μενού, zoom (slider), γλώσσα (EL/EN), εμφάνιση
   αριθμών ινών, καθαρισμός όλων, κλείσιμο modal με κλικ στο overlay.
   ============================================================ */

document.getElementById("menuBtn").addEventListener("click", () => {
  sidebar.classList.toggle("closed");
});

// --- Background color picker ---
// ΠΡΟΣΟΧΗ: το CSS custom property --bg μπορεί να είναι ήδη hex string
// (π.χ. "#3b82f6") — ΟΧΙ "rgb(...)". Αν περνούσαμε ένα hex string στο
// παλιό match(/\d+/g), έβγαζε τυχαία ψηφία μέσα από τα hex γράμματα
// (π.χ. από "#3b82f6" έπαιρνε "3","82","6") και κατέληγε σε λάθος,
// σχεδόν μαύρο χρώμα — ό,τι χρώμα κι αν είχε διαλέξει ο χρήστης.
function rgbStringToHex(color) {
  color = (color || "").trim();
  if (color.startsWith("#")) return color; // already hex, use as-is
  const m = color.match(/\d+/g);
  if (!m) return "#3a3d42";
  return "#" + m.slice(0, 3).map(n => parseInt(n, 10).toString(16).padStart(2, "0")).join("");
}

(function initBgColorPicker() {
  const picker = document.getElementById("bgColorPicker");
  const saved = localStorage.getItem("fiberMapBgColor");
  const current = saved || rgbStringToHex(getComputedStyle(document.documentElement).getPropertyValue("--bg"));
  document.documentElement.style.setProperty("--bg", current);
  picker.value = current;

  picker.addEventListener("input", () => {
    document.documentElement.style.setProperty("--bg", picker.value);
    localStorage.setItem("fiberMapBgColor", picker.value);
  });
})();

document.getElementById("toggleFiberNumbers").addEventListener("change", (e) => {
  showFiberNumbers = e.target.checked;
  render();
});

// --- Language toggle (ΕΛ / EN) ---
document.getElementById("langToggle").addEventListener("click", () => {
  setLang(currentLang === "el" ? "en" : "el");
});

// --- Zoom slider (replaces the old +/- buttons) ---
const zoomSlider = document.getElementById("zoomSlider");
const zoomValueLabel = document.getElementById("zoomValue");

function syncZoomUI() {
  const pct = Math.round(zoomLevel * 100);
  zoomSlider.value = pct;
  zoomValueLabel.textContent = pct + "%";
  const min = parseInt(zoomSlider.min, 10), max = parseInt(zoomSlider.max, 10);
  const fill = ((pct - min) / (max - min)) * 100;
  zoomSlider.style.setProperty("--_fill", fill + "%");
}
function applyZoom(pct) {
  zoomLevel = Math.max(0.4, Math.min(2.5, pct / 100));
  syncZoomUI();
  render();
}

zoomSlider.addEventListener("input", () => applyZoom(parseInt(zoomSlider.value, 10)));
document.getElementById("zoomResetBtn").addEventListener("click", () => applyZoom(100));
syncZoomUI();

// Mouse-wheel zoom over the canvas (in addition to the slider)
document.getElementById("canvasWrapper").addEventListener("wheel", (e) => {
  e.preventDefault();
  const step = 0.1;
  zoomLevel = e.deltaY < 0
    ? Math.min(2.5, zoomLevel + step)
    : Math.max(0.4, zoomLevel - step);
  syncZoomUI();
  render();
}, { passive: false });

// Pinch-to-zoom με δύο δάχτυλα πάνω στον καμβά (κινητό/tablet) — κάνει
// ζουμ στον χάρτη (ίδια λογική με το wheel), ΟΧΙ σε όλη τη σελίδα.
// Κρατάει το σημείο ανάμεσα στα δύο δάχτυλα "σταθερό" στην οθόνη ενώ
// αλλάζει το zoomLevel, προσαρμόζοντας ανάλογα το scroll του wrapper.
(function initPinchZoom() {
  const wrapper = document.getElementById("canvasWrapper");
  let pinchStartDist = null;
  let pinchStartZoom = null;

  function touchDist(t0, t1) {
    const dx = t0.clientX - t1.clientX, dy = t0.clientY - t1.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function touchMid(t0, t1) {
    return { x: (t0.clientX + t1.clientX) / 2, y: (t0.clientY + t1.clientY) / 2 };
  }

  wrapper.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) {
      pinchStartDist = touchDist(e.touches[0], e.touches[1]);
      pinchStartZoom = zoomLevel;
    }
  }, { passive: true });

  wrapper.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2 && pinchStartDist) {
      e.preventDefault(); // εμποδίζει το browser να κάνει zoom σε όλη τη σελίδα
      const dist = touchDist(e.touches[0], e.touches[1]);
      const ratio = dist / pinchStartDist;
      const rect = wrapper.getBoundingClientRect();
      const mid = touchMid(e.touches[0], e.touches[1]);
      const contentX = wrapper.scrollLeft + (mid.x - rect.left);
      const contentY = wrapper.scrollTop + (mid.y - rect.top);
      const newZoom = Math.max(0.4, Math.min(2.5, pinchStartZoom * ratio));
      const scale = newZoom / zoomLevel;
      zoomLevel = newZoom;
      syncZoomUI();
      render();
      wrapper.scrollLeft = contentX * scale - (mid.x - rect.left);
      wrapper.scrollTop = contentY * scale - (mid.y - rect.top);
    }
  }, { passive: false });

  wrapper.addEventListener("touchend", (e) => {
    if (e.touches.length < 2) pinchStartDist = null;
  }, { passive: true });

  // Safari (iOS) στέλνει επιπλέον gesturestart/gesturechange events για
  // pinch που αγνοούν το touch-action — τα μπλοκάρουμε κι αυτά ρητά.
  wrapper.addEventListener("gesturestart", (e) => e.preventDefault());
  wrapper.addEventListener("gesturechange", (e) => e.preventDefault());
})();

document.getElementById("clearAllBtn").addEventListener("click", () => {
  if (confirm(t("confirm_clear_all"))) {
    state = { cables: [], splices: [] };
    render();
  }
});

overlay.addEventListener("click", hideAllModals);
document.querySelectorAll(".modal").forEach(m => m.addEventListener("click", e => e.stopPropagation()));
