(function () {
  var projects = {
    shaft: {
      title: "Shaft journal",
      summary: "A heavily scored journal rebuilt by metal spray build-up, then precision machining and finishing in the Klang workshop.",
      tags: ["Metal spray", "Precision machining"],
      before: "/images/projects/shaft-journal-worn-before.webp",
      beforeSmall: "/images/projects/shaft-journal-worn-before-640.webp",
      after: "/images/projects/shaft-journal-rebuilt-after.webp",
      afterSmall: "/images/projects/shaft-journal-rebuilt-after-640.webp",
      beforeAlt: "Before: heavily scored and worn shaft journal prior to metal spray rebuild and precision machining",
      afterAlt: "After: mirror-finish shaft journal rebuilt by metal spray and precision machining",
      w: 1050,
      h: 1400
    },
    impeller: {
      title: "Pump impeller",
      summary: "A corroded, eroded impeller given a smooth protective coating in the Klang workshop.",
      tags: ["Protective coating", "Impeller"],
      before: "/images/projects/pump-impeller-corroded-before.webp",
      beforeSmall: "/images/projects/pump-impeller-corroded-before-640.webp",
      after: "/images/projects/pump-impeller-coated-after.webp",
      afterSmall: "/images/projects/pump-impeller-coated-after-640.webp",
      beforeAlt: "Before: corroded and eroded pump impeller with heavy rust and pitted edges",
      afterAlt: "After: pump impeller with a smooth protective coating",
      w: 1400,
      h: 1348
    },
    housing: {
      title: "Pump housing",
      summary: "Weld build-up inside a pump housing, then precision machining to a smooth bore.",
      tags: ["Weld build-up", "Precision machining"],
      before: "/images/projects/pump-housing-weld-buildup-before.webp",
      beforeSmall: "/images/projects/pump-housing-weld-buildup-before-640.webp",
      after: "/images/projects/pump-housing-machined-after.webp",
      afterSmall: "/images/projects/pump-housing-machined-after-640.webp",
      beforeAlt: "Before: pump housing interior with rough weld build-up prior to precision machining",
      afterAlt: "After: precision-machined smooth interior of a restored pump housing",
      w: 1400,
      h: 1400
    }
  };

  var caps = {
    "01": {
      heading: "Thermal spray metal coating (metalizing)",
      body: "Metal spray rebuilds DE and NDE bearing journals, coupling and shaft extensions, seal seats, and worn bearing housing bores.",
      parts: "Electric motor rotor shafts, pump and bearing housings, brackets, and end shields.",
      href: "/thermal-spray-selangor",
      link: "Thermal spray in Selangor",
      src: "/images/projects/shaft-journal-rebuilt-after-640.webp",
      srcset: "/images/projects/shaft-journal-rebuilt-after-640.webp 640w, /images/projects/shaft-journal-rebuilt-after.webp 1050w",
      alt: "Finished shaft journal rebuilt by metal spray and precision machining in Klang.",
      w: 1050,
      h: 1400
    },
    "02": {
      heading: "Precision machining & component restoration",
      body: "Conventional turning, bore machining, flange and face machining, and dimensional restoration to the tolerances the fit needs.",
      parts: "DE and NDE journals, sleeves, bushes, and bolted flanges.",
      href: "/machining-klang",
      link: "Machining in Klang",
      src: "/images/projects/shaft-journal-rebuilt-after-640.webp",
      srcset: "/images/projects/shaft-journal-rebuilt-after-640.webp 640w, /images/projects/shaft-journal-rebuilt-after.webp 1050w",
      alt: "Finished shaft journal rebuilt by metal spray and precision machining in Klang.",
      w: 1050,
      h: 1400
    },
    "03": {
      heading: "Bearing & pump housing restoration",
      body: "Worn bores are rebuilt with thermal spray and then machined. The workshop also fits bore sleeves and bush inserts, repairs housings by weld, and machines faces and flanges.",
      parts: "Pump and bearing housings, brackets, and end shields with stepped bores and bolted flanges.",
      href: "/machining-klang",
      link: "Machining in Klang",
      src: "/images/projects/pump-housing-machined-after-640.webp",
      srcset: "/images/projects/pump-housing-machined-after-640.webp 640w, /images/projects/pump-housing-machined-after.webp 1400w",
      alt: "After: precision-machined smooth interior of a restored pump housing",
      w: 1400,
      h: 1400
    },
    "04": {
      heading: "Shaft & rotor reconditioning",
      body: "Keyways are welded and re-milled, shafts are straightened, sleeves and bushes are fitted, and the rotor is dynamically balanced.",
      parts: "Electric motor rotor shafts, gear shafts, helical pinion shafts, impellers, and fan rotors.",
      href: "/dynamic-balancing-klang",
      link: "Dynamic balancing in Klang",
      src: "/images/projects/custom-impeller-fan-rotor-640.webp",
      srcset: "/images/projects/custom-impeller-fan-rotor-640.webp 640w, /images/projects/custom-impeller-fan-rotor.webp 1205w",
      alt: "Custom fabricated and welded metal impeller fan rotor",
      w: 1205,
      h: 1400
    },
    "05": {
      heading: "Engineering repair & photo QC inspection reports",
      body: "Dimensional incoming and outgoing measurement reports, with stage-by-stage before, in-process, and final QC photographs in the RF/EWR format.",
      parts: "Journals, bores, sleeves, and housings that need a record of what was measured and what changed.",
      href: "/contact",
      link: "Ask the workshop for a report",
      src: "/images/projects/connecting-rod-bore-inspection-640.webp",
      srcset: "/images/projects/connecting-rod-bore-inspection-640.webp 640w, /images/projects/connecting-rod-bore-inspection.webp 1400w",
      alt: "Precision bore measurement and inspection of a connecting rod big-end bearing",
      w: 1400,
      h: 1400
    }
  };

  var parts = {
    motor: {
      leadRock: "The rotor shaft is rebuilt in the Klang workshop.",
      surfaceRock: "Metal spray build-up restores the DE and NDE journals, coupling extension, and keyways. Precision machining and finishing restore the running surface.",
      opsRock: "The motor goes back with the shaft it was built around.",
      leadOem: "A new rotor shaft is sourced, then shipped.",
      surfaceOem: "The new shaft arrives as supplied. The worn journals and keyways are set aside.",
      opsOem: "The motor waits while the replacement is found and fitted."
    },
    housing: {
      leadRock: "The pump or bearing housing is restored in Klang.",
      surfaceRock: "The stepped bore can be metal-sprayed and machined, sleeved with a bush insert, or weld-repaired, then the face and flange are machined.",
      opsRock: "The bracket or end shield returns to the machine it came from.",
      leadOem: "A replacement housing, bracket, or end shield is located and shipped.",
      surfaceOem: "The new casting still has to be matched to this pump or motor.",
      opsOem: "The machine stays down until the replacement arrives and is fitted."
    },
    gear: {
      leadRock: "The gear shaft or helical pinion shaft is reconditioned in the workshop.",
      surfaceRock: "Journals and seal seats are rebuilt with metal spray, then machined and finished. Keyways can be welded and re-milled.",
      opsRock: "The gearbox keeps the shaft it was set up around.",
      leadOem: "A new gear shaft or pinion is manufactured or imported.",
      surfaceOem: "The replacement is new stock, not the shaft already in the gearbox.",
      opsOem: "Transmission stays open while the new shaft is made and fitted."
    },
    impeller: {
      leadRock: "The impeller, sleeve, or bush is repaired in Klang.",
      surfaceRock: "Sleeves and bushes are fitted or renewed. Impellers can be coated where the surface has eroded, then the fit is machined.",
      opsRock: "The pump keeps the rotating part it was built with.",
      leadOem: "A replacement impeller, sleeve, or bush is ordered.",
      surfaceOem: "The new piece arrives unfitted to this pump's history.",
      opsOem: "Fluid handling waits until the replacement is delivered and fitted."
    }
  };

  var quoteSteps = {
    "1": "Photograph the worn journal, housing bore, or shaft, or upload a picture you already have.",
    "2": "Mark the worn repair zones on the photo as Z1 and Z2.",
    "3": "Enter outside diameter, inside diameter, length, and the tolerance the fit needs.",
    "4": "The tool returns an RM guide range, a marked-up brief ready for WhatsApp, and an optional free interactive 360° metallic preview."
  };

  var stage = document.getElementById("compare-stage");
  var beforeImg = document.getElementById("shot-before");
  var afterImg = document.getElementById("shot-after");
  var current = projects.shaft;
  var pos = 50;
  var dragging = false;

  function setSources(img, small, full, alt, w, h) {
    img.src = small;
    img.srcset = small + " 640w, " + full + " " + w + "w";
    img.alt = alt;
    img.width = w;
    img.height = h;
  }

  function applyProject(key) {
    current = projects[key];
    document.querySelectorAll("[data-project]").forEach(function (button) {
      button.setAttribute("aria-selected", button.getAttribute("data-project") === key ? "true" : "false");
    });
    setSources(beforeImg, current.beforeSmall, current.before, current.beforeAlt, current.w, current.h);
    setSources(afterImg, current.afterSmall, current.after, current.afterAlt, current.w, current.h);
    document.getElementById("record-title").textContent = current.title;
    document.getElementById("record-summary").textContent = current.summary;
    var tags = document.getElementById("record-tags");
    tags.replaceChildren();
    current.tags.forEach(function (tag) {
      var li = document.createElement("li");
      li.textContent = tag;
      tags.appendChild(li);
    });
    setMode("slide");
  }

  function setPos(next) {
    pos = Math.max(0, Math.min(100, next));
    stage.style.setProperty("--pos", pos + "%");
  }

  function setMode(mode) {
    document.querySelectorAll("[data-mode]").forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-mode") === mode ? "true" : "false");
    });
    stage.classList.remove("mode-before", "mode-after", "mode-side");
    if (mode === "before") stage.classList.add("mode-before");
    if (mode === "after") stage.classList.add("mode-after");
    if (mode === "side") stage.classList.add("mode-side");
    if (mode === "slide") setPos(pos);
    if (mode === "full") openLightbox();
  }

  function posFromEvent(event) {
    var rect = stage.getBoundingClientRect();
    return ((event.clientX - rect.left) / rect.width) * 100;
  }

  if (stage) {
    stage.addEventListener("pointerdown", function (event) {
      if (stage.classList.contains("mode-side")) return;
      dragging = true;
      stage.setPointerCapture(event.pointerId);
      setPos(posFromEvent(event));
    });
    stage.addEventListener("pointermove", function (event) {
      if (!dragging || stage.classList.contains("mode-side")) return;
      setPos(posFromEvent(event));
    });
    stage.addEventListener("pointerup", function () { dragging = false; });
    stage.addEventListener("pointercancel", function () { dragging = false; });
    stage.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") { event.preventDefault(); setPos(pos - 4); }
      if (event.key === "ArrowRight") { event.preventDefault(); setPos(pos + 4); }
    });
    document.querySelectorAll("[data-project]").forEach(function (button) {
      button.addEventListener("click", function () { applyProject(button.getAttribute("data-project")); });
    });
    document.querySelectorAll("[data-mode]").forEach(function (button) {
      button.addEventListener("click", function () { setMode(button.getAttribute("data-mode")); });
    });
    setPos(50);
  }

  var dialog = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightbox-img");
  function openLightbox() {
    if (!dialog || !current) return;
    lightboxImg.src = current.after;
    lightboxImg.alt = current.afterAlt;
    if (typeof dialog.showModal === "function") dialog.showModal();
  }
  var closeBtn = document.getElementById("lightbox-close");
  if (closeBtn && dialog) closeBtn.addEventListener("click", function () { dialog.close(); });

  document.querySelectorAll("[data-cap]").forEach(function (button, index, list) {
    function show(id, focus) {
      var item = caps[id];
      if (!item) return;
      list.forEach(function (entry) {
        var on = entry.getAttribute("data-cap") === id;
        entry.setAttribute("aria-selected", on ? "true" : "false");
        entry.tabIndex = on ? 0 : -1;
        if (on && focus) entry.focus();
      });
      document.getElementById("cap-heading").textContent = item.heading;
      document.getElementById("cap-body").textContent = item.body;
      document.getElementById("cap-parts").textContent = item.parts;
      var link = document.getElementById("cap-service");
      link.href = item.href;
      link.textContent = item.link;
      var photo = document.getElementById("cap-photo");
      photo.src = item.src;
      photo.srcset = item.srcset;
      photo.alt = item.alt;
      photo.width = item.w;
      photo.height = item.h;
      document.getElementById("cap-panel").setAttribute("aria-labelledby", "cap-" + id);
    }
    button.addEventListener("click", function () { show(button.getAttribute("data-cap"), false); });
    button.addEventListener("mouseenter", function () { show(button.getAttribute("data-cap"), false); });
    button.addEventListener("keydown", function (event) {
      var next = index;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % list.length;
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + list.length) % list.length;
      else return;
      event.preventDefault();
      show(list[next].getAttribute("data-cap"), true);
    });
  });

  var fields = {
    "lead-rock": "leadRock",
    "surface-rock": "surfaceRock",
    "ops-rock": "opsRock",
    "lead-oem": "leadOem",
    "surface-oem": "surfaceOem",
    "ops-oem": "opsOem"
  };
  document.querySelectorAll("[data-step]").forEach(function (button) {
    button.addEventListener("click", function () {
      document.querySelectorAll("[data-step]").forEach(function (entry) {
        entry.setAttribute("aria-pressed", entry === button ? "true" : "false");
      });
      var detail = document.getElementById("step-detail");
      if (detail) detail.textContent = quoteSteps[button.getAttribute("data-step")] || "";
    });
  });

  var inlineBtn = document.getElementById("preview-inline");
  var quoteFrame = document.getElementById("quote-frame");
  var quoteSlot = document.getElementById("quote-slot");
  if (inlineBtn && quoteFrame && quoteSlot) {
    inlineBtn.addEventListener("click", function () {
      if (!window.matchMedia("(min-width: 900px)").matches) return;
      if (!quoteSlot.querySelector("iframe")) {
        var iframe = document.createElement("iframe");
        iframe.title = "Rockfort photo repair quote";
        iframe.src = "https://sonak.rockfortmetals.workers.dev/quote";
        iframe.loading = "lazy";
        iframe.setAttribute("allow", "camera; clipboard-write");
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        quoteSlot.appendChild(iframe);
      }
      var open = quoteFrame.hidden;
      quoteFrame.hidden = !open;
      inlineBtn.setAttribute("aria-pressed", open ? "true" : "false");
    });
  }

  document.querySelectorAll("[data-part]").forEach(function (button) {
    button.addEventListener("click", function () {
      var item = parts[button.getAttribute("data-part")];
      document.querySelectorAll("[data-part]").forEach(function (entry) {
        entry.setAttribute("aria-selected", entry === button ? "true" : "false");
      });
      Object.keys(fields).forEach(function (name) {
        var node = document.querySelector('[data-field="' + name + '"]');
        if (node) node.textContent = item[fields[name]];
      });
    });
  });
})();
