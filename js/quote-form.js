(function () {
  if (window.__rockfortQuoteForm) return;
  window.__rockfortQuoteForm = true;

  var MAX_EDGE = 1280;
  var JPEG_QUALITY = 0.7;
  var MAX_PHOTOS = 3;
  var photos = [];
  var widgetId = null;
  var sitekey = "";
  var token = "";

  var PARTS = ["Shaft", "Pump", "Motor", "Gearbox housing", "Roller / drum", "Fan / blower", "Fabrication", "Other"];

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function field(label, control, wide) {
    var wrap = el("label", "rq-field" + (wide ? " wide" : ""));
    var title = el("span");
    title.textContent = label;
    wrap.appendChild(title);
    wrap.appendChild(control);
    return wrap;
  }

  function input(name, type, required) {
    var node = document.createElement("input");
    node.name = name;
    node.type = type || "text";
    node.autocomplete = name === "phone" ? "tel" : name;
    if (required) node.required = true;
    return node;
  }

  function build() {
    var modal = el("div", "rq-modal");
    modal.id = "rq-modal";
    modal.hidden = true;
    var backdrop = el("div", "rq-backdrop");
    backdrop.setAttribute("data-close-quote", "");
    var dialog = el("div", "rq-dialog");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "rq-title");
    var close = el("button", "rq-x");
    close.type = "button";
    close.setAttribute("data-close-quote", "");
    close.setAttribute("aria-label", "Close");
    close.textContent = "×";
    var form = el("form", "rq-form");
    form.id = "rq-form";
    form.noValidate = true;
    var heading = el("h2");
    heading.id = "rq-title";
    heading.textContent = "Snap & Quote Now";
    var lead = el("p", "rq-lead");
    lead.textContent = "Send the part in one go. We'll reply on WhatsApp.";
    var grid = el("div", "rq-grid");

    var photosWrap = el("div", "rq-field wide");
    var photosLabel = el("span");
    photosLabel.textContent = "Photos of the part";
    var photoActions = el("div", "rq-photos");
    var camera = el("button", "rq-file");
    camera.type = "button";
    camera.textContent = "Take a photo";
    var cameraInput = input("camera", "file");
    cameraInput.accept = "image/*";
    cameraInput.capture = "environment";
    cameraInput.hidden = true;
    var library = el("button", "rq-file");
    library.type = "button";
    library.textContent = "Choose photos";
    var libraryInput = input("library", "file");
    libraryInput.accept = "image/*";
    libraryInput.multiple = true;
    libraryInput.hidden = true;
    camera.addEventListener("click", function () { cameraInput.click(); });
    library.addEventListener("click", function () { libraryInput.click(); });
    cameraInput.addEventListener("change", function () { addFiles(cameraInput.files); cameraInput.value = ""; });
    libraryInput.addEventListener("change", function () { addFiles(libraryInput.files); libraryInput.value = ""; });
    photoActions.appendChild(camera);
    photoActions.appendChild(cameraInput);
    photoActions.appendChild(library);
    photoActions.appendChild(libraryInput);
    var thumbs = el("div", "rq-thumbs");
    thumbs.id = "rq-thumbs";
    photosWrap.appendChild(photosLabel);
    photosWrap.appendChild(photoActions);
    photosWrap.appendChild(thumbs);

    var name = input("name", "text", true);
    var company = input("company", "text");
    var phone = input("phone", "tel", true);
    phone.inputMode = "tel";
    phone.placeholder = "01x-xxxx xxxx";
    var part = document.createElement("select");
    part.name = "partType";
    part.required = true;
    var blank = document.createElement("option");
    blank.value = "";
    blank.textContent = "Choose";
    part.appendChild(blank);
    PARTS.forEach(function (item) {
      var option = document.createElement("option");
      option.value = item;
      option.textContent = item;
      part.appendChild(option);
    });
    var problem = document.createElement("textarea");
    problem.name = "problem";
    problem.required = true;
    problem.maxLength = 600;
    var size = input("size", "text");
    var where = document.createElement("select");
    where.name = "where";
    where.required = true;
    [["", "Choose"], ["On site", "On site"], ["Bring to the workshop", "Bring to the workshop"]].forEach(function (pair) {
      var option = document.createElement("option");
      option.value = pair[0];
      option.textContent = pair[1];
      where.appendChild(option);
    });
    var place = input("place", "text");
    place.placeholder = "Town or plant, if you have it";

    grid.appendChild(photosWrap);
    grid.appendChild(field("Name", name));
    grid.appendChild(field("Company (optional)", company));
    grid.appendChild(field("WhatsApp number", phone));
    grid.appendChild(field("Part / equipment", part));
    grid.appendChild(field("What's wrong / what's needed", problem, true));
    grid.appendChild(field("Size or quantity (optional)", size));
    grid.appendChild(field("Where", where));
    grid.appendChild(field("Location (optional)", place, true));

    var turnstile = el("div", "rq-turnstile");
    var error = el("p", "rq-error");
    error.hidden = true;
    var send = el("button", "btn rq-send");
    send.type = "submit";
    send.textContent = "Send";
    form.appendChild(heading);
    form.appendChild(lead);
    form.appendChild(grid);
    form.appendChild(turnstile);
    form.appendChild(error);
    form.appendChild(send);

    var thanks = el("div", "rq-thanks");
    thanks.hidden = true;
    var thanksTitle = el("h2");
    thanksTitle.textContent = "Thanks, we've got your request.";
    var thanksBody = el("p");
    thanksBody.textContent = "Our team will reply on WhatsApp shortly.";
    thanks.appendChild(thanksTitle);
    thanks.appendChild(thanksBody);

    dialog.appendChild(close);
    dialog.appendChild(form);
    dialog.appendChild(thanks);
    modal.appendChild(backdrop);
    modal.appendChild(dialog);
    document.body.appendChild(modal);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      submitForm(form, error, send, thanks);
    });
    modal.addEventListener("click", function (event) {
      if (event.target.closest("[data-close-quote]")) closeModal();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !modal.hidden) closeModal();
    });
  }

  function showError(node, message) {
    node.hidden = !message;
    node.textContent = message || "";
  }

  function renderThumbs() {
    var thumbs = document.getElementById("rq-thumbs");
    thumbs.textContent = "";
    photos.forEach(function (photo, index) {
      var figure = document.createElement("figure");
      var img = document.createElement("img");
      img.src = photo.preview;
      img.alt = "Photo " + (index + 1);
      var remove = document.createElement("button");
      remove.type = "button";
      remove.setAttribute("aria-label", "Remove photo");
      remove.textContent = "×";
      remove.addEventListener("click", function () {
        URL.revokeObjectURL(photos[index].preview);
        photos.splice(index, 1);
        renderThumbs();
      });
      figure.appendChild(img);
      figure.appendChild(remove);
      thumbs.appendChild(figure);
    });
  }

  function readBlob(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || "")); };
      reader.onerror = function () { reject(new Error("compress")); };
      reader.readAsDataURL(blob);
    });
  }

  function compressFile(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//i.test(file.type || "")) {
        reject(new Error("images"));
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        reject(new Error("large"));
        return;
      }
      var url = URL.createObjectURL(file);
      var image = new Image();
      image.onload = function () {
        var edge = Math.max(image.width, image.height) || 1;
        var scale = Math.min(1, MAX_EDGE / edge);
        var width = Math.max(1, Math.round(image.width * scale));
        var height = Math.max(1, Math.round(image.height * scale));
        var canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(image, 0, 0, width, height);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (blob) {
          if (!blob || blob.size > 1200000) {
            reject(new Error("large"));
            return;
          }
          readBlob(blob).then(function (dataUrl) {
            resolve({
              data: (dataUrl.split(",")[1] || ""),
              type: "image/jpeg",
              preview: URL.createObjectURL(blob),
            });
          }).catch(function () { reject(new Error("compress")); });
        }, "image/jpeg", JPEG_QUALITY);
      };
      image.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("images"));
      };
      image.src = url;
    });
  }

  function addFiles(list) {
    var incoming = Array.prototype.slice.call(list || []);
    var room = MAX_PHOTOS - photos.length;
    if (room <= 0) return;
    Promise.all(incoming.slice(0, room).map(function (file) {
      return compressFile(file).catch(function () { return null; });
    })).then(function (ready) {
      ready.forEach(function (photo) { if (photo) photos.push(photo); });
      renderThumbs();
    });
  }

  function validPhone(value) {
    var digits = String(value || "").replace(/[^\d]/g, "");
    var local = digits.indexOf("60") === 0 ? "0" + digits.slice(2) : digits;
    return /^01\d{8,9}$/.test(local);
  }

  function loadTurnstile() {
    return fetch("/api/chat-config").then(function (response) { return response.json(); }).then(function (payload) {
      sitekey = payload && payload.sitekey ? payload.sitekey : "";
      if (!sitekey) return;
      if (window.turnstile) {
        mountWidget();
        return;
      }
      var script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onload = mountWidget;
      document.head.appendChild(script);
    }).catch(function () {});
  }

  function mountWidget() {
    if (!sitekey || !window.turnstile || widgetId !== null) return;
    var slot = document.querySelector(".rq-turnstile");
    if (!slot) return;
    widgetId = window.turnstile.render(slot, {
      sitekey: sitekey,
      callback: function (value) { token = value || ""; },
      "expired-callback": function () { token = ""; },
      "error-callback": function () { token = ""; },
    });
  }

  function openModal() {
    var modal = document.getElementById("rq-modal");
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    var name = modal.querySelector("[name=name]");
    if (name) name.focus();
    loadTurnstile();
  }

  function closeModal() {
    var modal = document.getElementById("rq-modal");
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  function submitForm(form, error, send, thanks) {
    var data = new FormData(form);
    var name = String(data.get("name") || "").trim();
    var phone = String(data.get("phone") || "").trim();
    var partType = String(data.get("partType") || "");
    var problem = String(data.get("problem") || "").trim();
    var where = String(data.get("where") || "");
    if (!name || !validPhone(phone) || !partType || !problem || !where) {
      showError(error, "Add your name, WhatsApp number, the part, what's needed, and where.");
      return;
    }
    showError(error, "");
    send.disabled = true;
    fetch("/api/quote", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: name,
        company: String(data.get("company") || "").trim(),
        phone: phone,
        partType: partType,
        problem: problem,
        size: String(data.get("size") || "").trim(),
        where: where,
        place: String(data.get("place") || "").trim(),
        photos: photos.map(function (photo) { return { data: photo.data, type: photo.type }; }),
        turnstileToken: token,
        page: location.pathname,
      }),
    }).then(function (response) {
      return response.json().then(function (payload) { return { ok: response.ok, payload: payload }; });
    }).then(function (result) {
      if (!result.ok) {
        showError(error, (result.payload && result.payload.error) || "The request could not be sent. Please try again.");
        send.disabled = false;
        return;
      }
      form.hidden = true;
      thanks.hidden = false;
    }).catch(function () {
      showError(error, "The request could not be sent. Please try again.");
      send.disabled = false;
    });
  }

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest && event.target.closest("[data-open-quote]");
    if (!trigger) return;
    event.preventDefault();
    openModal();
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
