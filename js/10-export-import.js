/* ============================================================
   EXPORT / IMPORT
   PNG, SVG, JSON (save/load). Αν κάτι σπάσει στο export, το
   πρόβλημα είναι εδώ, όχι στο render.js.
   ============================================================ */

// ------------------------------------------------------------
// Ενιαίο κουμπί "Export / Import…" στο sidebar: ανοίγει ένα modal
// (χρησιμοποιεί το ίδιο showModal/hideAllModals με τα υπόλοιπα modals,
// βλ. js/05-modal-add-cable.js) με όλα τα export/import buttons μέσα,
// αντί να πιάνουν όλα μαζί χώρο μόνιμα στο sidebar.
// ------------------------------------------------------------
document.getElementById("exportImportBtn").addEventListener("click", () => {
  showModal("modalExportImport");
});
document.getElementById("exportImportClose").addEventListener("click", hideAllModals);

document.getElementById("exportJsonBtn").addEventListener("click", () => {
  const data = JSON.stringify(state, null, 2);
  downloadBlob(data, "fiber-splice-map.json", "application/json");
});

document.getElementById("importJsonBtn").addEventListener("click", () => {
  document.getElementById("importJsonInput").click();
});
document.getElementById("importJsonInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      state = data;
      render();
      hideAllModals();
    } catch (err) {
      alert(t("invalid_json"));
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

// Always reflects whatever --bg is currently set to (default, or user-picked
// via the sidebar color picker), so exports match what's on screen.
function getExportBgColor() {
  return rgbStringToHex(getComputedStyle(document.documentElement).getPropertyValue("--bg"));
}

// ------------------------------------------------------------
// Χτίζει το SVG προς εξαγωγή (κλώνος του live canvas + inline styles +
// background rect). Το inline <script>/tooltip (interactive hover) είναι
// ΠΡΟΑΙΡΕΤΙΚΟ μέσω του παραμέτρου includeScript:
//  - true  (desktop "Export SVG"): με το αυτόνομο hover-tooltip script.
//  - false (mobile/share "Μοιρασμός SVG"): ΧΩΡΙΣ κανένα <script> μέσα στο
//    SVG. Λόγος: πολλές εφαρμογές (Telegram/Instagram/Viber, iOS share
//    sheet κ.λπ.) αντιμετωπίζουν ένα .svg που περιέχει <script> ως
//    "ενεργό περιεχόμενο" και είτε αρνούνται να το προεπισκοπήσουν/
//    στείλουν είτε το απορρίπτουν σιωπηλά — ένα καθαρά στατικό SVG
//    (χωρίς script) είναι πολύ πιο συμβατό για αποστολή/διαμοιρασμό.
// ------------------------------------------------------------
function buildExportSvgClone(includeScript) {
  const svgNS = "http://www.w3.org/2000/svg";
  const viewBox = svg.getAttribute("viewBox").split(" ").map(Number);
  const bgColor = getExportBgColor();
  const clone = svg.cloneNode(true);
  clone.setAttribute("xmlns", svgNS);
  // width/height = 100% (αντί για το σταθερό pixel μέγεθος totalW*zoom):
  // έτσι το SVG "γεμίζει" ολόκληρο το παράθυρο/container όπου κι αν ανοιχτεί
  // (browser tab, <img>, embed σε σελίδα) διατηρώντας την αναλογία μέσω του
  // viewBox, αντί να μένει κολλημένο σε ένα μικρό, σταθερό pixel μέγεθος.
  clone.setAttribute("width", "100%");
  clone.setAttribute("height", "100%");
  clone.setAttribute("preserveAspectRatio", "xMidYMid meet");
  clone.style.display = "block";
  // ΣΗΜΑΝΤΙΚΟ: preserveAspectRatio="meet" κρατάει τις αναλογίες, οπότε αν το
  // παράθυρο/container έχει διαφορετική αναλογία απ' το διάγραμμα, μένουν
  // λωρίδες ΕΚΤΟΣ του βαμμένου viewBox rect (letterboxing) — αυτές δεν
  // καλύπτονται από το bgRect παρακάτω (που ζωγραφίζει μόνο ΜΕΣΑ στο viewBox).
  // Γι' αυτό βάζουμε το χρώμα ΚΑΙ ως CSS background στο ίδιο το <svg> root:
  // αυτό καλύπτει όλο το 100%x100% του πραγματικού rendered χώρου, ό,τι
  // αναλογία διαστάσεων κι αν έχει το παράθυρο.
  clone.style.backgroundColor = bgColor;

  const style = document.createElement("style");
  style.textContent = getInlineStyles();
  clone.insertBefore(style, clone.firstChild);

  // Background rect μέσα στο viewBox (κρατιέται και αυτό, βοηθάει όταν το
  // SVG μπαίνει ως <img> σε σελίδα, όπου το CSS background του root μπορεί
  // να μη φανεί ίδια αν κάποιος αλλάξει το background-size του container).
  const bgRect = document.createElementNS(svgNS, "rect");
  bgRect.setAttribute("x", viewBox[0]);
  bgRect.setAttribute("y", viewBox[1]);
  bgRect.setAttribute("width", viewBox[2]);
  bgRect.setAttribute("height", viewBox[3]);
  bgRect.setAttribute("fill", bgColor);
  clone.insertBefore(bgRect, style.nextSibling);

  if (!includeScript) return clone;

  // --- Αυτόνομο tooltip (καθαρά SVG, όχι HTML) + inline <script> ---
  // Τα mouseenter/mousemove/mouseleave listeners που έβαλε η ζωντανή εφαρμογή
  // (04-render.js) ΔΕΝ σώζονται σε ένα σκέτο .svg αρχείο — το cloneNode +
  // XMLSerializer δεν αντιγράφει JS event listeners, μόνο attributes/markup.
  // Γι' αυτό ενσωματώνουμε ΕΔΩ ένα δικό του, αυτόνομο <script> που ξανα-
  // συνδέει hover σε κάθε ".splice-group" διαβάζοντας το δικό του
  // data-tooltip attribute (που ΑΥΤΟ σώζεται κανονικά ως markup).
  // Δουλεύει όταν το αρχείο ανοίγεται μόνο του σε browser tab (διπλό κλικ ή
  // σύρσιμο μέσα σε browser) — ΟΧΙ αν μπει ως <img src="..."> σε άλλη σελίδα
  // (οι browsers δεν εκτελούν scripts μέσα σε SVG που φορτώνεται ως <img>,
  // είναι περιορισμός ασφαλείας όλων των browsers, όχι δικό μας bug).
  const tooltipGroup = document.createElementNS(svgNS, "g");
  tooltipGroup.setAttribute("id", "exportTooltipGroup");
  tooltipGroup.setAttribute("style", "display:none;pointer-events:none;");
  const tooltipBg = document.createElementNS(svgNS, "rect");
  tooltipBg.setAttribute("id", "exportTooltipBg");
  tooltipBg.setAttribute("rx", "5");
  tooltipBg.setAttribute("fill", "#111214");
  tooltipBg.setAttribute("stroke", "#2a2c30");
  tooltipBg.setAttribute("width", "10");
  tooltipBg.setAttribute("height", "20");
  const tooltipTextEl = document.createElementNS(svgNS, "text");
  tooltipTextEl.setAttribute("id", "exportTooltipText");
  tooltipTextEl.setAttribute("x", "8");
  tooltipTextEl.setAttribute("y", "15");
  tooltipTextEl.setAttribute("fill", "#e9e9ea");
  tooltipTextEl.setAttribute("font-size", "12");
  tooltipTextEl.setAttribute("font-family", "sans-serif");
  tooltipGroup.appendChild(tooltipBg);
  tooltipGroup.appendChild(tooltipTextEl);
  clone.appendChild(tooltipGroup);

  const scriptEl = document.createElementNS(svgNS, "script");
  scriptEl.setAttribute("type", "application/ecmascript");
  scriptEl.textContent = `
    (function(){
      var rootSvg = document.querySelector('svg');
      var tGroup = document.getElementById('exportTooltipGroup');
      var tBg = document.getElementById('exportTooltipBg');
      var tText = document.getElementById('exportTooltipText');
      function toSvgPoint(evt){
        var pt = rootSvg.createSVGPoint();
        pt.x = evt.clientX; pt.y = evt.clientY;
        return pt.matrixTransform(rootSvg.getScreenCTM().inverse());
      }
      function position(evt){
        var p = toSvgPoint(evt);
        tGroup.setAttribute('transform', 'translate(' + (p.x + 14) + ',' + (p.y - 12) + ')');
      }
      var groups = document.querySelectorAll('.splice-group');
      for (var i = 0; i < groups.length; i++){
        (function(g){
          g.addEventListener('mouseenter', function(e){
            g.classList.add('splice-hover-active');
            tGroup.style.display = 'block';
            tText.textContent = g.getAttribute('data-tooltip') || '';
            var bb = tText.getBBox();
            tBg.setAttribute('width', bb.width + 16);
            tBg.setAttribute('height', bb.height + 10);
            tText.setAttribute('y', bb.height + 1);
            position(e);
          });
          g.addEventListener('mousemove', position);
          g.addEventListener('mouseleave', function(){
            g.classList.remove('splice-hover-active');
            tGroup.style.display = 'none';
          });
        })(groups[i]);
      }
    })();
  `;
  clone.appendChild(scriptEl);

  return clone;
}

document.getElementById("exportSvgBtn").addEventListener("click", () => {
  const clone = buildExportSvgClone(true);
  const src = new XMLSerializer().serializeToString(clone);
  downloadBlob(src, "fiber-splice-map.svg", "image/svg+xml");
});

// ------------------------------------------------------------
// "Μοιρασμός SVG (κινητό)" — ειδικά για iOS/Android όπου το απλό
// <a download> δεν ανοίγει πάντα το μενού διαμοιρασμού (στο iOS Safari
// συχνά απλά ΑΝΟΙΓΕΙ το SVG σε νέα καρτέλα αντί να προσφέρει "Save to
// Files"/Share, οπότε δεν υπάρχει εύκολος τρόπος να το στείλεις κατευθείαν
// σε Telegram/Instagram/Viber). Εδώ χρησιμοποιούμε το Web Share API
// (navigator.share με files) που ανοίγει το ΚΑΝΟΝΙΚΟ, native share sheet
// του κινητού — από εκεί διαλέγεις απευθείας Telegram/Viber/κ.λπ. Το SVG
// εδώ ΔΕΝ έχει το inline tooltip script (βλ. σχόλιο στο
// buildExportSvgClone) για μέγιστη συμβατότητα με apps που μπλοκάρουν
// SVG με <script> μέσα.
// Αν η συσκευή/browser δεν υποστηρίζει share με αρχεία, γίνεται fallback
// σε απλό download (ίδιο με το desktop) + μια υπόδειξη.
// ------------------------------------------------------------
document.getElementById("shareSvgBtn").addEventListener("click", async () => {
  const clone = buildExportSvgClone(false);
  const src = new XMLSerializer().serializeToString(clone);
  const file = new File([src], "fiber-splice-map.svg", { type: "image/svg+xml" });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Fiber Splice Map" });
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return; // ο χρήστης ακύρωσε
    }
  }

  downloadBlob(src, "fiber-splice-map.svg", "image/svg+xml");
  alert(t("share_unsupported"));
});

document.getElementById("exportPngBtn").addEventListener("click", () => {
  // Use the diagram's TRUE size (from viewBox), not the on-screen zoomed
  // width/height — so the exported resolution never depends on whatever
  // zoom level happens to be active, or on the device's screen.
  const viewBox = svg.getAttribute("viewBox").split(" ").map(Number);
  const totalW = viewBox[2], totalH = viewBox[3];

  const clone = svg.cloneNode(true);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", totalW);
  clone.setAttribute("height", totalH);
  const style = document.createElement("style");
  style.textContent = getInlineStyles();
  clone.insertBefore(style, clone.firstChild);
  const src = new XMLSerializer().serializeToString(clone);

  // Always export at a fixed ~2K resolution: the longer side of the
  // diagram becomes 2560px, the other side scaled to match proportionally.
  const TARGET_LONG_EDGE = 2560;
  const scale = TARGET_LONG_EDGE / Math.max(totalW, totalH);

  const img = new Image();
  const svgBlob = new Blob([src], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  img.onload = () => {
    const canvasEl = document.createElement("canvas");
    canvasEl.width = Math.round(totalW * scale);
    canvasEl.height = Math.round(totalH * scale);
    const ctx2d = canvasEl.getContext("2d");
    ctx2d.fillStyle = getExportBgColor();
    ctx2d.fillRect(0, 0, canvasEl.width, canvasEl.height);
    ctx2d.scale(scale, scale);
    ctx2d.drawImage(img, 0, 0, totalW, totalH);
    URL.revokeObjectURL(url);
    canvasEl.toBlob(blob => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "fiber-splice-map.png";
      a.click();
    });
  };
  img.src = url;
});

function getInlineStyles() {
  return `
    .cable-title-text{fill:#e9e9ea;font-size:12px;font-weight:600;font-family:sans-serif;}
    .fiber-index{fill:#9a9da3;font-size:8px;font-family:sans-serif;}
    .cable-block-bg{fill:#1a1b1e;stroke:#2a2c30;stroke-width:1;}
    .splice-line{fill:none;stroke-width:2;cursor:pointer;transition:stroke-width .1s ease;}
    .splice-hit{fill:none;stroke:transparent;pointer-events:stroke;cursor:pointer;}
    .splice-group.splice-hover-active .splice-line{stroke-width:5;filter:drop-shadow(0 0 4px rgba(255,255,255,.85));}
  `;
}

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
}