(function () {
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-cap]"));
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-panel]"));

  function select(id) {
    buttons.forEach(function (button, index) {
      var on = button.getAttribute("data-cap") === id;
      button.setAttribute("aria-selected", on ? "true" : "false");
      button.tabIndex = on ? 0 : -1;
      if (!on) return;
      button.focus();
    });
    panels.forEach(function (panel) {
      panel.hidden = panel.getAttribute("data-panel") !== id;
    });
  }

  buttons.forEach(function (button, index) {
    button.addEventListener("click", function () {
      select(button.getAttribute("data-cap"));
    });
    button.addEventListener("keydown", function (event) {
      var next = index;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % buttons.length;
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      else return;
      event.preventDefault();
      select(buttons[next].getAttribute("data-cap"));
    });
  });

  var clock = document.getElementById("klang-clock");
  var dateLine = document.getElementById("klang-date");
  if (!clock) return;

  var timeFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  var dateFormat = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  function tick() {
    var now = new Date();
    clock.textContent = timeFormat.format(now);
    clock.setAttribute("datetime", now.toISOString());
    if (dateLine) dateLine.textContent = dateFormat.format(now);
  }

  tick();
  setInterval(tick, 1000);
})();
