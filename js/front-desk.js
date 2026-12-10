(function () {
  if (window.__rockfortFrontDesk) return;
  window.__rockfortFrontDesk = true;

  var STORAGE_KEY = "rockfort-front-desk-v1";
  var MAX_EDGE = 1280;
  var JPEG_QUALITY = 0.7;
  var MAX_PHOTOS = 3;
  var state = {
    messages: [],
    language: "auto",
    notifiedFingerprint: "",
    photos: [],
    sentPhotos: [],
    choices: ["Repair", "Fabricate", "Service"],
    sitekey: "",
    widgetId: null,
    token: "",
    tokenAt: 0,
    solving: false,
    tokenWaiters: [],
    cleared: false,
    sending: false,
  };

  function greeting(language) {
    if (language === "ms") {
      return "Helo. Ambil atau lampirkan gambar jika ada. Apa yang anda perlukan?";
    }
    return "Hello. Snap or attach a photo if you like. What do you need?";
  }

  function typeChoices(language) {
    if (language === "ms") return ["Baiki", "Fabrikasi", "Servis"];
    return ["Repair", "Fabricate", "Service"];
  }

  function chromeText(language) {
    if (language === "ms") {
      return {
        fresh: "Sembang baru",
        attach: "Ambil atau lampirkan gambar",
        orType: "Atau taip",
        problem: "Komponen, dalam satu baris",
        limit: "Maksimum 3 gambar.",
        notImage: "Sila pilih gambar.",
        tooLarge: "Gambar itu terlalu besar.",
        failed: "Gambar itu tidak dapat ditambah.",
      };
    }
    return {
      fresh: "New chat",
      attach: "Snap or attach a photo",
      orType: "Or type it",
      problem: "Part or problem, in one line",
      limit: "Up to 3 photos.",
      notImage: "Please choose a photo.",
      tooLarge: "That photo is too large.",
      failed: "That photo could not be added.",
    };
  }

  function uiLanguage() {
    return state.language === "ms" ? "ms" : "en";
  }

  function forgetStoredChat() {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch (error) { /* storage can be unavailable */ }
    try { localStorage.removeItem(STORAGE_KEY); } catch (error) { /* storage can be unavailable */ }
  }

  function revokePhoto(photo) {
    if (photo && photo.preview) {
      try { URL.revokeObjectURL(photo.preview); } catch (error) { /* ignore */ }
    }
  }

  function photoCount() {
    return state.photos.length + state.sentPhotos.length;
  }

  function ensureStyles() {
    if (document.querySelector("link[data-rockfort-chat]")) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/css/chat.css?v=20261211";
    link.setAttribute("data-rockfort-chat", "1");
    document.head.appendChild(link);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function renderMessages() {
    var log = document.querySelector(".rf-log");
    if (!log) return;
    log.replaceChildren();
    state.messages.forEach(function (message) {
      var bubble = el("div", "rf-bubble " + (message.role === "user" ? "user" : "assistant"));
      if (message.previews && message.previews.length) {
        var row = el("div", "rf-bubble-photos");
        message.previews.forEach(function (src) {
          var img = document.createElement("img");
          img.src = src;
          img.alt = uiLanguage() === "ms" ? "Gambar dilampirkan" : "Attached photo";
          row.appendChild(img);
        });
        bubble.appendChild(row);
      }
      if (message.content && message.content !== "[photo]") bubble.appendChild(document.createTextNode(message.content));
      log.appendChild(bubble);
    });
    log.scrollTop = log.scrollHeight;
  }

  function renderPhotos() {
    var strip = document.querySelector(".rf-photos");
    if (!strip) return;
    strip.replaceChildren();
    if (!state.photos.length) {
      strip.hidden = true;
      return;
    }
    strip.hidden = false;
    state.photos.forEach(function (photo, index) {
      var item = el("div", "rf-photo");
      var img = document.createElement("img");
      img.src = photo.preview;
      img.alt = "";
      var remove = el("button", "", "×");
      remove.type = "button";
      remove.setAttribute("aria-label", uiLanguage() === "ms" ? "Buang gambar" : "Remove photo");
      remove.addEventListener("click", function () {
        revokePhoto(state.photos[index]);
        state.photos.splice(index, 1);
        renderPhotos();
      });
      item.appendChild(img);
      item.appendChild(remove);
      strip.appendChild(item);
    });
  }

  function renderChoices() {
    var box = document.querySelector(".rf-choices");
    if (!box) return;
    box.replaceChildren();
    var choices = state.choices || [];
    if (!choices.length) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    choices.forEach(function (label) {
      var button = el("button", "", label);
      button.type = "button";
      button.addEventListener("click", function () {
        if (state.sending) return;
        sendMessage(label);
      });
      box.appendChild(button);
    });
  }

  function syncPlaceholder() {
    var field = document.querySelector(".rf-form textarea");
    if (!field) return;
    var labels = chromeText(state.language);
    field.placeholder = state.choices && state.choices.length ? labels.orType : labels.problem;
  }

  function setLanguage(language) {
    state.language = language;
    document.querySelectorAll(".rf-lang button").forEach(function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-lang") === language ? "true" : "false");
    });
    var labels = chromeText(language);
    var fresh = document.querySelector("[data-new-chat]");
    if (fresh) fresh.textContent = labels.fresh;
    var attach = document.querySelector(".rf-attach");
    if (attach) attach.setAttribute("aria-label", labels.attach);
    var hasUser = state.messages.some(function (message) { return message.role === "user"; });
    if (!hasUser) {
      state.choices = typeChoices(language === "ms" ? "ms" : "en");
      state.messages = [{ role: "assistant", content: greeting(language === "ms" ? "ms" : "en") }];
      renderMessages();
      renderChoices();
    }
    syncPlaceholder();
  }

  function resetChat() {
    if (state.sending) return;
    state.photos.forEach(revokePhoto);
    state.sentPhotos.forEach(revokePhoto);
    state.messages.forEach(function (message) {
      (message.previews || []).forEach(function (url) {
        try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
      });
    });
    state.photos = [];
    state.sentPhotos = [];
    state.choices = typeChoices(uiLanguage());
    state.notifiedFingerprint = "";
    state.messages = [{ role: "assistant", content: greeting(uiLanguage()) }];
    forgetStoredChat();
    var field = document.querySelector(".rf-form textarea");
    if (field) field.value = "";
    renderPhotos();
    renderChoices();
    syncPlaceholder();
    renderMessages();
    if (field) field.focus();
  }

  var turnstileLoad = null;
  var turnstileIssued = false;

  function loadTurnstile() {
    if (turnstileLoad) return turnstileLoad;
    turnstileLoad = fetch("/api/chat-config")
      .then(function (response) { return response.json(); })
      .then(function (payload) {
        mountTurnstile(payload.sitekey);
        return state.sitekey;
      })
      .catch(function () { return ""; });
    return turnstileLoad;
  }

  function openPanel() {
    var panel = document.getElementById("rf-panel");
    var launcher = document.querySelector(".rf-launcher");
    panel.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    var field = panel.querySelector("textarea");
    if (field) field.focus();
    loadTurnstile().then(function () {
      requestAnimationFrame(function () { ensureWidget(); });
    });
  }

  function closePanel() {
    var panel = document.getElementById("rf-panel");
    document.querySelector(".rf-launcher").setAttribute("aria-expanded", "false");
    panel.hidden = true;
  }

  function showError(text, retryText) {
    var log = document.querySelector(".rf-log");
    var bubble = el("div", "rf-bubble error");
    bubble.appendChild(document.createTextNode(text));
    if (retryText) {
      bubble.appendChild(document.createTextNode(" "));
      var button = el("button", "rf-retry", "Retry");
      button.type = "button";
      button.addEventListener("click", function () {
        bubble.remove();
        state.token = "";
        state.cleared = false;
        refreshWidget();
        sendMessage(retryText);
      });
      bubble.appendChild(button);
    }
    log.appendChild(bubble);
    log.scrollTop = log.scrollHeight;
  }

  function friendlyError(payload) {
    var reason = payload && typeof payload.reason === "string" ? payload.reason : "";
    if (reason === "missing-token") return "The check didn't finish. Tap Retry.";
    if (reason.indexOf("hostname-mismatch") === 0) return "This page couldn't be verified. Tap Retry.";
    if (reason.indexOf("siteverify-rejected") === 0) return "The check was rejected. Tap Retry.";
    return (payload && payload.error) || "The front desk could not reply. Please email connect@rockfortindustries.com.";
  }

  function deliverToken(value) {
    state.solving = false;
    state.token = value || "";
    state.tokenAt = state.token ? Date.now() : 0;
    if (state.token) turnstileIssued = true;
    if (!state.tokenWaiters.length) return;
    var waiters = state.tokenWaiters;
    state.tokenWaiters = [];
    var issued = state.token;
    state.token = "";
    state.tokenAt = 0;
    waiters.forEach(function (fn) { fn(issued); });
  }

  function kickWidget() {
    if (turnstileIssued) return;
    if (!window.turnstile || state.widgetId === null || state.solving || state.token) return;
    state.solving = true;
    try {
      window.turnstile.execute(state.widgetId);
    } catch (error) {
      state.solving = false;
    }
  }

  function ensureWidget() {
    if (!state.sitekey || !window.turnstile) return;
    var slot = document.querySelector(".rf-turnstile");
    if (!slot) return;
    if (state.widgetId !== null) {
      kickWidget();
      return;
    }
    try {
      state.widgetId = window.turnstile.render(slot, {
        sitekey: state.sitekey,
        theme: "dark",
        appearance: "always",
        execution: "execute",
        callback: function (value) { deliverToken(value); },
        "error-callback": function () { deliverToken(""); },
        "expired-callback": function () {
          if (state.sending) return;
          state.token = "";
          state.solving = false;
          refreshWidget();
        },
      });
      kickWidget();
    } catch (error) {
      state.widgetId = null;
      state.solving = false;
    }
  }

  function refreshWidget() {
    turnstileIssued = false;
    state.token = "";
    state.solving = false;
    if (!window.turnstile || state.widgetId === null) {
      ensureWidget();
      return;
    }
    try {
      window.turnstile.reset(state.widgetId);
      setTimeout(kickWidget, 50);
      return;
    } catch (error) {
      try { window.turnstile.remove(state.widgetId); } catch (ignore) { /* slot is rebuilt below */ }
      state.widgetId = null;
      var slot = document.querySelector(".rf-turnstile");
      if (slot) slot.replaceChildren();
      ensureWidget();
      return;
    }
  }

  function waitForToken() {
    return loadTurnstile().then(function () {
      return new Promise(function (resolve) {
      if (!state.sitekey) {
        resolve("");
        return;
      }
      var fresh = state.token && Date.now() - state.tokenAt < 240000;
      if (fresh) {
        var ready = state.token;
        state.token = "";
        state.tokenAt = 0;
        resolve(ready);
        return;
      }
      var settled = false;
      function finish(value) {
        if (settled) return;
        settled = true;
        resolve(value || "");
      }
      var timer = setTimeout(function () {
        state.tokenWaiters = state.tokenWaiters.filter(function (fn) { return fn !== onToken; });
        finish("");
      }, 20000);
      function onToken(value) {
        clearTimeout(timer);
        finish(value);
      }
      state.tokenWaiters.push(onToken);
      if (window.turnstile) ensureWidget();
      else {
        var started = Date.now();
        (function poll() {
          if (settled) return;
          if (window.turnstile) ensureWidget();
          else if (Date.now() - started < 8000) setTimeout(poll, 100);
        })();
      }
      });
    });
  }

  function mountTurnstile(sitekey) {
    state.sitekey = sitekey || "";
    if (!state.sitekey) return;
    if (window.turnstile) {
      ensureWidget();
      return;
    }
    var script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = function () {
      var panel = document.getElementById("rf-panel");
      if (panel && !panel.hidden) requestAnimationFrame(function () { ensureWidget(); });
    };
    document.head.appendChild(script);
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
        var context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, width, height);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (blob) {
          if (!blob) {
            reject(new Error("compress"));
            return;
          }
          if (blob.size > 1200000) {
            reject(new Error("large"));
            return;
          }
          readBlob(blob).then(function (dataUrl) {
            var base64 = dataUrl.split(",")[1] || "";
            resolve({
              data: base64,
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

  function addFiles(fileList) {
    var labels = chromeText(state.language);
    var incoming = Array.prototype.slice.call(fileList || []);
    var room = MAX_PHOTOS - photoCount();
    if (room <= 0) {
      showError(labels.limit);
      return Promise.resolve();
    }
    if (incoming.length > room) showError(labels.limit);
    var queue = incoming.slice(0, room);
    var attach = document.querySelector(".rf-attach");
    var sendButton = document.querySelector(".rf-send");
    if (attach) attach.disabled = true;
    if (sendButton) sendButton.disabled = true;
    return queue.reduce(function (chain, file) {
      return chain.then(function () {
        return compressFile(file).then(function (photo) {
          state.photos.push(photo);
          renderPhotos();
        }).catch(function (error) {
          var reason = error && error.message;
          if (reason === "large") showError(labels.tooLarge);
          else if (reason === "images") showError(labels.notImage);
          else showError(labels.failed);
        });
      });
    }, Promise.resolve()).then(function () {
      if (attach) attach.disabled = false;
      if (sendButton) sendButton.disabled = state.sending;
    });
  }

  function payloadPhotos() {
    return state.sentPhotos.concat(state.photos).map(function (photo) {
      return { data: photo.data, type: photo.type || "image/jpeg" };
    }).filter(function (photo) { return photo.data; });
  }

  async function sendMessage(text) {
    var outgoing = state.photos.slice();
    var content = text || (outgoing.length ? "[photo]" : "");
    if (state.sending || !content) return;
    state.sending = true;
    var sendButton = document.querySelector(".rf-send");
    sendButton.disabled = true;
    state.messages.push({
      role: "user",
      content: content,
      previews: outgoing.map(function (photo) { return photo.preview; }),
    });
    renderMessages();
    var log = document.querySelector(".rf-log");
    var typing = el("div", "rf-typing", "…");
    log.appendChild(typing);
    try {
      var turnstileToken = state.cleared ? "" : await waitForToken();
      if (!state.cleared && state.sitekey && !turnstileToken) {
        typing.remove();
        state.messages.pop();
        renderMessages();
        showError("The check didn't finish. Tap Retry.", content);
        return;
      }
      var body = {
        messages: state.messages.map(function (message) {
          return { role: message.role, content: message.content };
        }),
        language: state.language,
        turnstileToken: turnstileToken,
        notifiedFingerprint: state.notifiedFingerprint,
        page: window.location.pathname,
      };
      var photos = payloadPhotos();
      if (photos.length) body.photos = photos;
      var response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });
      var payload = await response.json();
      typing.remove();
      if (!response.ok) {
        state.messages.pop();
        renderMessages();
        var reason = payload && typeof payload.reason === "string" ? payload.reason : "";
        if (reason === "missing-token" || reason.indexOf("siteverify-rejected") === 0 || reason.indexOf("hostname-mismatch") === 0) {
          state.cleared = false;
          state.token = "";
          refreshWidget();
        }
        showError(friendlyError(payload), content);
        return;
      }
      state.cleared = true;
      state.messages.push({ role: "assistant", content: payload.reply });
      state.choices = Array.isArray(payload.choices) ? payload.choices : [];
      if (payload.notifiedFingerprint) state.notifiedFingerprint = payload.notifiedFingerprint;
      state.sentPhotos = state.sentPhotos.concat(state.photos);
      state.photos = [];
      if (payload.emailSent) forgetStoredChat();
      renderPhotos();
      renderChoices();
      syncPlaceholder();
      renderMessages();
    } catch (error) {
      typing.remove();
      state.messages.pop();
      renderMessages();
      showError("The front desk could not be reached. Please email connect@rockfortindustries.com.", content);
    } finally {
      state.sending = false;
      sendButton.disabled = false;
    }
  }

  function build() {
    ensureStyles();
    forgetStoredChat();
    state.messages = [{ role: "assistant", content: greeting("en") }];
    var root = el("div", "");
    root.id = "rf-front-desk";

    var launcher = el("button", "rf-launcher");
    launcher.type = "button";
    launcher.setAttribute("aria-label", "Open the Rockfort front desk chat");
    launcher.setAttribute("aria-expanded", "false");
    launcher.setAttribute("aria-controls", "rf-panel");
    launcher.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M5 4.5h14A2.5 2.5 0 0 1 21.5 7v8A2.5 2.5 0 0 1 19 17.5H9l-4.2 3.1a.8.8 0 0 1-1.3-.7V7A2.5 2.5 0 0 1 5 4.5Z"/></svg>';

    var panel = el("section", "rf-panel");
    panel.id = "rf-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Rockfort front desk");

    panel.innerHTML = [
      '<header class="rf-header">',
      '<img src="/images/logo.webp" alt="" width="48" height="27">',
      '<div class="rf-header-text"><h2>Rockfort front desk</h2><p>Questions and quotations</p></div>',
      '<div class="rf-header-actions">',
      '<button type="button" class="rf-text-btn" data-new-chat>New chat</button>',
      '<button type="button" class="rf-icon-btn" data-close-chat aria-label="Close chat">&times;</button>',
      "</div>",
      "</header>",
      '<div class="rf-lang" role="group" aria-label="Language">',
      '<button type="button" data-lang="en" aria-pressed="true">EN</button>',
      '<button type="button" data-lang="ms" aria-pressed="false">BM</button>',
      "</div>",
      '<div class="rf-log" aria-live="polite"></div>',
      '<div class="rf-turnstile"></div>',
      '<div class="rf-choices" role="group" aria-label="What do you need?"></div>',
      '<div class="rf-photos" hidden></div>',
      '<form class="rf-form">',
      '<button type="button" class="rf-attach" aria-label="Snap or attach a photo">',
      '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M9 3.5 10.4 5h3.2L15 3.5h3.2A1.8 1.8 0 0 1 20 5.3v12.4a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 17.7V5.3A1.8 1.8 0 0 1 5.8 3.5H9Zm3 4.2a4.1 4.1 0 1 0 4.1 4.1A4.1 4.1 0 0 0 12 7.7Zm0 1.7a2.4 2.4 0 1 1-2.4 2.4A2.4 2.4 0 0 1 12 9.4Z"/></svg>',
      "</button>",
      '<input class="rf-file" type="file" accept="image/*" multiple tabindex="-1" aria-hidden="true">',
      '<textarea maxlength="1500" rows="1" placeholder="Or type it" aria-label="Message"></textarea>',
      '<button type="submit" class="rf-send" aria-label="Send message">➤</button>',
      "</form>",
      '<p class="rf-privacy">Protected by <a href="https://www.cloudflare.com/turnstile-privacy-policy/" target="_blank" rel="noopener">Cloudflare Turnstile</a>.</p>',
    ].join("");

    root.appendChild(panel);
    root.appendChild(launcher);
    document.body.appendChild(root);
    renderMessages();
    setLanguage(state.language === "ms" ? "ms" : state.language === "en" ? "en" : "auto");

    launcher.addEventListener("click", function () {
      if (panel.hidden) openPanel();
      else closePanel();
    });
    panel.querySelector("[data-close-chat]").addEventListener("click", closePanel);
    panel.querySelector("[data-new-chat]").addEventListener("click", resetChat);
    panel.querySelectorAll(".rf-lang button").forEach(function (button) {
      button.addEventListener("click", function () { setLanguage(button.getAttribute("data-lang")); });
    });
    var form = panel.querySelector("form");
    var field = form.querySelector("textarea");
    var fileInput = form.querySelector(".rf-file");
    form.querySelector(".rf-attach").addEventListener("click", function () {
      if (photoCount() >= MAX_PHOTOS) {
        showError(chromeText(state.language).limit);
        return;
      }
      fileInput.click();
    });
    fileInput.addEventListener("change", function () {
      var files = Array.prototype.slice.call(fileInput.files || []);
      fileInput.value = "";
      addFiles(files);
    });
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var text = field.value.trim();
      if (!text && !state.photos.length) return;
      field.value = "";
      sendMessage(text);
    });
    field.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !panel.hidden) closePanel();
    });
    document.addEventListener("click", function (event) {
      var trigger = event.target.closest && event.target.closest("[data-open-chat]");
      if (!trigger) return;
      event.preventDefault();
      openPanel();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();
