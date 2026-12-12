(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var buttons = Array.prototype.slice.call(document.querySelectorAll("[data-cap]"));
  var panels = Array.prototype.slice.call(document.querySelectorAll("[data-panel]"));

  function select(id, shouldFocus) {
    buttons.forEach(function (button) {
      var on = button.getAttribute("data-cap") === id;
      button.setAttribute("aria-selected", on ? "true" : "false");
      button.tabIndex = on ? 0 : -1;
      if (on && shouldFocus) button.focus();
    });
    panels.forEach(function (panel) {
      var on = panel.getAttribute("data-panel") === id;
      panel.hidden = !on;
      if (on && !reduceMotion) {
        panel.style.animation = "none";
        void panel.offsetWidth;
        panel.style.animation = "";
      }
    });
  }

  buttons.forEach(function (button, index) {
    button.addEventListener("click", function () {
      select(button.getAttribute("data-cap"), false);
    });
    button.addEventListener("keydown", function (event) {
      var next = index;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % buttons.length;
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      else return;
      event.preventDefault();
      select(buttons[next].getAttribute("data-cap"), true);
    });
  });

  var clock = document.getElementById("klang-clock");
  var dateLine = document.getElementById("klang-date");
  if (clock) {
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
    var tick = function () {
      var now = new Date();
      clock.textContent = timeFormat.format(now);
      clock.setAttribute("datetime", now.toISOString());
      if (dateLine) dateLine.textContent = dateFormat.format(now);
    };
    tick();
    setInterval(tick, 1000);
  }

  var journal = document.getElementById("spray-journal");
  var cellsHost = document.getElementById("journal-cells");
  var sprayReadout = document.getElementById("spray-readout");
  var sprayFill = document.getElementById("spray-fill");
  var meterLabel = document.getElementById("meter-label");
  var hint = document.getElementById("bench-hint");
  var workSpray = document.getElementById("work-spray");
  var workBalance = document.getElementById("work-balance");
  var done = document.getElementById("bench-done");
  var score = document.getElementById("balance-score");
  var vibeReadout = document.getElementById("vibe-readout");
  var vibeFill = document.getElementById("vibe-fill");
  var rotor = document.getElementById("rotor-disc");
  var field = document.getElementById("rotor-field");
  var weight = document.getElementById("balance-weight");
  var playAgain = document.getElementById("play-again");
  if (!journal || !cellsHost || !weight || !field) return;

  var count = 24;
  var cells = [];
  var stage = "spray";
  var painting = false;
  var cursor = 0;
  var target = 210;
  var correction = 20;
  var finished = false;

  for (var i = 0; i < count; i += 1) {
    var cell = document.createElement("div");
    cell.className = "cell";
    cellsHost.appendChild(cell);
    cells.push(cell);
  }

  function setStage(name) {
    stage = name;
    ["spray", "grind", "balance"].forEach(function (key) {
      var label = document.getElementById("stage-label-" + key);
      if (!label) return;
      if (key === name) label.setAttribute("aria-current", "step");
      else label.removeAttribute("aria-current");
    });
  }

  function percent(doneCount) {
    return Math.round((doneCount / count) * 100);
  }

  function paintMeter(value, fill, hot) {
    sprayReadout.textContent = value + "%";
    sprayFill.style.width = value + "%";
    sprayFill.className = hot ? "hot" : "";
  }

  function coatedCount() {
    return cells.filter(function (cell) { return cell.classList.contains("coated") || cell.classList.contains("smooth"); }).length;
  }

  function smoothCount() {
    return cells.filter(function (cell) { return cell.classList.contains("smooth"); }).length;
  }

  function sparkAt(event) {
    if (reduceMotion || stage === "balance") return;
    var rect = journal.getBoundingClientRect();
    var spark = document.createElement("i");
    spark.className = "spark";
    spark.style.left = (event.clientX - rect.left) + "px";
    spark.style.top = (event.clientY - rect.top) + "px";
    journal.appendChild(spark);
    setTimeout(function () { spark.remove(); }, 420);
  }

  function markCell(index) {
    var cell = cells[index];
    if (!cell) return;
    if (stage === "spray") cell.classList.add("coated");
    if (stage === "grind" && cell.classList.contains("coated")) cell.classList.add("smooth");
  }

  function passAt(event) {
    var rect = journal.getBoundingClientRect();
    var ratio = (event.clientX - rect.left) / rect.width;
    var index = Math.max(0, Math.min(count - 1, Math.floor(ratio * count)));
    markCell(index - 1);
    markCell(index);
    markCell(index + 1);
    sparkAt(event);
    refreshJournal();
  }

  function refreshJournal() {
    if (stage === "spray") {
      var cover = percent(coatedCount());
      meterLabel.textContent = "Coverage";
      paintMeter(cover, sprayFill, true);
      if (cover >= 100) beginGrind();
      return;
    }
    if (stage === "grind") {
      var finish = percent(smoothCount());
      meterLabel.textContent = "Finish";
      paintMeter(finish, sprayFill, false);
      if (finish >= 100) beginBalance();
    }
  }

  function beginGrind() {
    if (stage !== "spray") return;
    setStage("grind");
    hint.textContent = "Drag across the rebuilt surface and take it to a clean finish.";
  }

  function beginBalance() {
    if (stage === "balance") return;
    setStage("balance");
    workSpray.hidden = true;
    workBalance.hidden = false;
    finished = false;
    done.hidden = true;
    requestAnimationFrame(function () {
      placeWeight(correction);
      updateBalance();
    });
  }

  function placeWeight(angle) {
    correction = angle;
    var rad = angle * Math.PI / 180;
    var size = field.clientWidth || 280;
    var radius = size * 0.46;
    weight.style.left = (size / 2 + Math.cos(rad) * radius) + "px";
    weight.style.top = (size / 2 + Math.sin(rad) * radius) + "px";
  }

  function angleFromEvent(event) {
    var rect = field.getBoundingClientRect();
    var dx = event.clientX - (rect.left + rect.width / 2);
    var dy = event.clientY - (rect.top + rect.height / 2);
    return Math.atan2(dy, dx) * 180 / Math.PI;
  }

  function gap(a, b) {
    var diff = Math.abs(a - b) % 360;
    return diff > 180 ? 360 - diff : diff;
  }

  function updateBalance() {
    var miss = gap(correction, target);
    var vibe = Math.round((miss / 180) * 100);
    vibeReadout.textContent = String(vibe);
    vibeFill.style.width = (100 - vibe) + "%";
    vibeFill.className = vibe <= 8 ? "good" : "hot";
    if (!reduceMotion) {
      var wobble = (vibe / 100) * 10;
      rotor.style.transform = "translate(" + wobble + "px, " + (-wobble * 0.4) + "px)";
    } else {
      rotor.style.transform = "none";
    }
    if (vibe <= 8) {
      finished = true;
      score.textContent = "Balance score " + (100 - vibe);
      done.hidden = false;
    } else if (finished) {
      finished = false;
      done.hidden = true;
    }
  }

  journal.addEventListener("pointerdown", function (event) {
    if (stage === "balance") return;
    painting = true;
    journal.setPointerCapture(event.pointerId);
    passAt(event);
  });
  journal.addEventListener("pointermove", function (event) {
    if (!painting || stage === "balance") return;
    passAt(event);
  });
  journal.addEventListener("pointerup", function () { painting = false; });
  journal.addEventListener("pointercancel", function () { painting = false; });
  journal.addEventListener("keydown", function (event) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    var step = event.key === "ArrowRight" ? 1 : -1;
    cursor = Math.max(0, Math.min(count - 1, cursor + step));
    markCell(cursor);
    refreshJournal();
  });

  var draggingWeight = false;
  weight.addEventListener("pointerdown", function (event) {
    draggingWeight = true;
    weight.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  field.addEventListener("pointerdown", function (event) {
    if (event.target === weight) return;
    correction = angleFromEvent(event);
    placeWeight(correction);
    updateBalance();
  });
  window.addEventListener("pointermove", function (event) {
    if (!draggingWeight) return;
    correction = angleFromEvent(event);
    placeWeight(correction);
    updateBalance();
  });
  window.addEventListener("pointerup", function () { draggingWeight = false; });

  function resetBench() {
    cells.forEach(function (cell) { cell.className = "cell"; });
    stage = "spray";
    finished = false;
    target = Math.round(Math.random() * 360);
    correction = (target + 140) % 360;
    setStage("spray");
    workSpray.hidden = false;
    workBalance.hidden = true;
    done.hidden = true;
    hint.textContent = "Drag, hold, or tap across the worn journal.";
    meterLabel.textContent = "Coverage";
    paintMeter(0, sprayFill, true);
    placeWeight(correction);
  }

  if (playAgain) playAgain.addEventListener("click", resetBench);
  resetBench();
})();
