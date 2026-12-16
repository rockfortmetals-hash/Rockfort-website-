(function () {
  var stage = document.querySelector("[data-workshop-stage]");
  if (stage) {
    var seen = false;
    function loadWorkshop() {
      if (seen) return;
      seen = true;
      import("/js/workshop-clay.js").then(function (mod) {
        return mod.mountWorkshop(stage);
      }).catch(function () {});
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        io.disconnect();
        loadWorkshop();
      }, { rootMargin: "360px 0px" });
      io.observe(stage);
    } else {
      loadWorkshop();
    }
  }

  var badge = document.getElementById("service-badge");
  function paintServices() {
    if (!badge) return;
    var names = [];
    document.querySelectorAll("[data-service][aria-pressed='true']").forEach(function (button) {
      names.push(button.getAttribute("data-service"));
    });
    var lead = names.length ? names.join(", ") : "Select a service";
    badge.textContent = lead + " · Dimensions + optional photo → Send Request to Rockfort";
  }
  document.querySelectorAll("[data-service]").forEach(function (button) {
    button.addEventListener("click", function () {
      var on = button.getAttribute("aria-pressed") === "true";
      button.setAttribute("aria-pressed", on ? "false" : "true");
      paintServices();
    });
  });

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
  card.addEventListener("pointerdown", function (event) {
    drag = true;
    card.setPointerCapture(event.pointerId);
    var rect = card.getBoundingClientRect();
    setWipe((event.clientX - rect.left) / rect.width);
  });
  card.addEventListener("pointermove", function (event) {
    if (!drag) return;
    var rect = card.getBoundingClientRect();
    setWipe((event.clientX - rect.left) / rect.width);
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
      var pair = pairs[tab.id.replace("tab-", "")];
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
})();
