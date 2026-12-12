(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initPlate() {
    var stage = document.getElementById("stage");
    var plate = document.getElementById("plate");
    var sheen = stage && stage.querySelector(".sheen");
    if (!stage || !plate || reduce) return;
    stage.addEventListener("pointermove", function (event) {
      if (event.pointerType && event.pointerType !== "mouse") return;
      var rect = stage.getBoundingClientRect();
      var px = (event.clientX - rect.left) / rect.width;
      var py = (event.clientY - rect.top) / rect.height;
      var rx = (0.5 - py) * 5.5;
      var ry = (px - 0.5) * 7;
      plate.style.transform = "rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
      if (sheen) {
        sheen.style.setProperty("--sx", (px * 100).toFixed(1) + "%");
        sheen.style.setProperty("--sy", (py * 100).toFixed(1) + "%");
        sheen.style.opacity = "1";
      }
    });
    stage.addEventListener("pointerleave", function () {
      plate.style.transform = "rotateX(0deg) rotateY(0deg)";
      if (sheen) sheen.style.opacity = "";
    });
  }

  function initCompare() {
    var card = document.getElementById("compare");
    var before = document.getElementById("cmp-before");
    var after = document.getElementById("cmp-after");
    var handle = document.getElementById("cmp-handle");
    var caption = document.getElementById("cmp-caption");
    if (!card || !before || !after || !handle) return;
    var pairs = {
      shaft: {
        frame: "shaft",
        before: "/images/projects/shaft-journal-worn-before.webp",
        after: "/images/projects/shaft-journal-rebuilt-after.webp",
        beforeAlt: "Scored shaft bearing journal before rebuild.",
        afterAlt: "Rebuilt shaft bearing journal after metal spray and machining.",
        caption: "Scored shaft bearing journal, rebuilt and machined in the Klang workshop."
      },
      impeller: {
        frame: "part",
        before: "/images/projects/pump-impeller-corroded-before.webp",
        after: "/images/projects/pump-impeller-coated-after.webp",
        beforeAlt: "Corroded pump impeller before restoration.",
        afterAlt: "Pump impeller after metal spray restoration.",
        caption: "Corroded pump impeller, then restored with metal spray."
      },
      housing: {
        frame: "part",
        before: "/images/projects/pump-housing-weld-buildup-before.webp",
        after: "/images/projects/pump-housing-machined-after.webp",
        beforeAlt: "Pump housing interior with weld build-up before machining.",
        afterAlt: "Pump housing bore after machining.",
        caption: "Pump housing with weld build-up, then machined to a clean bore."
      }
    };
    var wipe = 0.54;
    var drag = false;
    function paint() {
      var shown = Math.max(0, Math.min(1, wipe));
      before.style.clipPath = "inset(0 " + ((1 - shown) * 100) + "% 0 0)";
      handle.style.left = (shown * 100) + "%";
      card.setAttribute("aria-valuenow", String(Math.round(shown * 100)));
    }
    function setWipe(value) {
      wipe = value;
      paint();
    }
    function fromEvent(event) {
      var rect = card.getBoundingClientRect();
      setWipe((event.clientX - rect.left) / rect.width);
    }
    card.addEventListener("pointerdown", function (event) {
      drag = true;
      card.setPointerCapture(event.pointerId);
      fromEvent(event);
    });
    card.addEventListener("pointermove", function (event) {
      if (!drag) return;
      fromEvent(event);
    });
    card.addEventListener("pointerup", function () { drag = false; });
    card.addEventListener("pointercancel", function () { drag = false; });
    card.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") setWipe(wipe - 0.06);
      if (event.key === "ArrowRight") setWipe(wipe + 0.06);
    });
    document.querySelectorAll("[data-view]").forEach(function (button) {
      button.addEventListener("click", function () {
        var view = button.getAttribute("data-view");
        if (view === "before") setWipe(1);
        else if (view === "after") setWipe(0);
        else setWipe(0.54);
        document.querySelectorAll("[data-view]").forEach(function (entry) {
          entry.setAttribute("aria-pressed", entry === button ? "true" : "false");
        });
      });
    });
    document.querySelectorAll("[role='tab']").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var key = tab.id.replace("tab-", "");
        var pair = pairs[key];
        if (!pair) return;
        before.src = pair.before;
        after.src = pair.after;
        before.alt = pair.beforeAlt;
        after.alt = pair.afterAlt;
        caption.textContent = pair.caption;
        card.setAttribute("data-frame", pair.frame);
        document.querySelectorAll("[role='tab']").forEach(function (entry) {
          entry.setAttribute("aria-selected", entry === tab ? "true" : "false");
        });
        setWipe(0.54);
      });
    });
    paint();
  }

  function initSpotlight() {
    document.querySelectorAll(".bento-card").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (event.clientX - rect.left) + "px");
        card.style.setProperty("--my", (event.clientY - rect.top) + "px");
      });
    });
  }

  initPlate();
  initCompare();
  initSpotlight();
})();
