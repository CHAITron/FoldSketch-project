/* FoldSketch project page: fold sliders, teaser video controls, result tabs and BibTeX copy.
   Each sheet is one set of vector strokes drawn twice: once on the half that stays and once on the flap. The flap turns
   about the crease in 3D, so past 90 degrees its back face shows the strokes mirrored, exactly as the fold operator
   lays them. p = 0 is flat and p = 1 is folded. */
(function () {
  "use strict";

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var INK = [29, 29, 31];
  var ORANGE = [228, 87, 46];
  var BLUE = [47, 111, 219];

  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(c1, c2, t) {
    return "rgb(" + c1.map(function (v, i) { return Math.round(v + (c2[i] - v) * t); }).join(",") + ")";
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  var live = document.getElementById("fold-live");
  function say(msg) { if (live) { live.textContent = ""; window.setTimeout(function () { live.textContent = msg; }, 30); } }

  var STAR = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10C1-3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z"/></svg>';

  function Sheet(card, all) {
    var self = this;
    this.card = card;
    this.all = all;
    this.v = card.getAttribute("data-fold") === "V";
    this.acc = this.v ? ORANGE : BLUE;
    this.flatName = card.getAttribute("data-flat");
    this.foldName = card.getAttribute("data-folded");
    this.stage = card.querySelector(".stage");
    this.flap = card.querySelector(".flap");
    this.flapPaper = this.flap.querySelector(".paper");
    this.flapInk = this.flap.querySelector("svg");
    this.shade = this.flap.querySelector(".shade");
    this.cast = card.querySelector(".stay .cast");
    this.ghost = card.querySelector(".ghost");
    this.ghostArt = this.ghost.querySelector("svg");
    this.labFlat = card.querySelector(".lab.flat");
    this.labFold = card.querySelector(".lab.folded");
    this.slider = card.querySelector(".slider");
    this.thumb = card.querySelector(".slider .thumb");
    this.endFlat = card.querySelector(".end.flat");
    this.endFold = card.querySelector(".end.fold");
    this.p = 0;
    this.raf = 0;
    this.landed = false;
    this.dragging = false;
    this.goal = 0;

    this.stage.addEventListener("click", function () { self.touched(); self.toggle("user"); });
    this.stage.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); self.touched(); self.toggle("user"); }
    });
    this.stage.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse" && !self.raf && self.p === 0) { self.animateTo(0.07, 260, "hover"); }
    });
    this.stage.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse" && self.p > 0 && self.p <= 0.071) { self.animateTo(0, 260, "hover"); }
    });

    // The slider: drag the thumb from Flat (left) to Fold (right), or press anywhere on the rail. With a mouse the
    // drag starts at once; with a finger it starts only once the move is sideways, so the page still scrolls.
    var k = this.slider;
    var press = null;
    function begin(e) {
      self.touched();
      self.stop();
      self.dragging = true;
      k.classList.add("grabbing");
      card.classList.add("is-active");
      try { k.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
    }
    k.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) { return; }
      var onThumb = e.target === self.thumb || self.thumb.contains(e.target);
      press = { x: e.clientX, y: e.clientY, grab: onThumb ? e.clientX - self.thumbX() : 0, id: e.pointerId };
      if (e.pointerType === "mouse") {
        e.preventDefault();
        begin(e);
        if (onThumb) { return; }
        self.animateTo(self.fromX(e.clientX), 160, "user");
      }
    });
    k.addEventListener("pointermove", function (e) {
      if (!press) { return; }
      if (!self.dragging) {
        var dx = e.clientX - press.x, dy = e.clientY - press.y;
        if (Math.abs(dx) < 4 || Math.abs(dx) < Math.abs(dy)) { return; }
        begin(e);
      }
      self.stop();
      self.set(self.fromX(e.clientX - press.grab), "user");
    });
    function release(e) {
      var wasTap = press && !self.dragging && e && e.type === "pointerup";
      if (wasTap) { self.touched(); self.animateTo(self.fromX(e.clientX), 260, "user", snap); }
      press = null;
      if (!self.dragging) { return; }
      self.dragging = false;
      k.classList.remove("grabbing");
      snap();
    }
    function snap() {
      var q = self.raf ? self.goal : self.p;               // where the slider is heading, if it is still moving
      if (q > 0.88) { self.animateTo(1, 220 + 300 * (1 - self.p), "user"); }
      else if (q < 0.1) { self.animateTo(0, 200 + 300 * self.p, "user"); }
    }
    k.addEventListener("pointerup", release);
    k.addEventListener("pointercancel", release);
    k.addEventListener("lostpointercapture", function (e) { if (e.target === k && self.dragging) { release(null); } });
    k.addEventListener("keydown", function (e) {
      var step = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05, PageUp: 0.25, PageDown: -0.25 }[e.key];
      if (step !== undefined) { e.preventDefault(); self.touched(); self.stop(); self.set(self.p + step, "user"); return; }
      if (e.key === "Home") { e.preventDefault(); self.touched(); self.animateTo(0, 500, "user"); }
      if (e.key === "End") { e.preventDefault(); self.touched(); self.animateTo(1, 500, "user"); }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); self.touched(); self.toggle("user"); }
    });

    this.set(0, "init");
  }

  Sheet.prototype.touched = function () { this.all.interacted = true; };

  Sheet.prototype.stop = function () { if (this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; } };

  // The thumb's centre runs from PAD px after the slider's left edge to PAD px before its right edge.
  var PAD = 15;
  Sheet.prototype.fromX = function (x) {
    var r = this.slider.getBoundingClientRect();
    return clamp((x - r.left - PAD) / Math.max(1, r.width - 2 * PAD), 0, 1);
  };
  Sheet.prototype.thumbX = function () {
    var r = this.slider.getBoundingClientRect();
    return r.left + PAD + this.p * (r.width - 2 * PAD);
  };

  Sheet.prototype.set = function (p, src) {
    p = clamp(p, 0, 1);
    if (p > 0.9995) { p = 1; }
    if (p < 0.0005) { p = 0; }
    this.p = p;
    var deg = p * 180;
    this.flap.style.transform = this.v ? "translateZ(1px) rotateY(" + deg + "deg)" : "translateZ(1px) rotateX(" + (-deg) + "deg)";
    var lift = Math.sin(Math.PI * p);
    this.flapPaper.style.opacity = (0.97 - 0.9 * smooth(0.25, 1, p)).toFixed(3);
    this.shade.style.opacity = (0.13 * lift).toFixed(3);
    this.cast.style.opacity = (0.95 * lift).toFixed(3);
    this.stage.style.setProperty("--fs", (1 - smooth(0.4, 0.95, p)).toFixed(3));
    var tint = smooth(0.02, 0.22, p) * (1 - smooth(0.86, 1, p));
    this.flapInk.style.color = mix(INK, this.acc, 0.92 * tint);
    this.ghost.style.opacity = smooth(0.55, 0.95, p).toFixed(3);
    this.ghostArt.style.opacity = smooth(0.92, 1, p).toFixed(3);
    var fo = 1 - smooth(0.25, 0.55, p);
    var fi = smooth(0.55, 0.92, p);
    this.labFlat.style.opacity = fo.toFixed(3);
    this.labFlat.style.transform = "translateY(" + (-6 * (1 - fo)).toFixed(2) + "px)";
    this.labFold.style.opacity = fi.toFixed(3);
    if (!this.card.classList.contains("pop")) {
      this.labFold.style.transform = "translateY(" + (6 * (1 - fi)).toFixed(2) + "px)";
    }
    this.slider.style.setProperty("--p", p.toFixed(4));
    this.endFlat.classList.toggle("on", p < 0.5);
    this.endFold.classList.toggle("on", p >= 0.5);
    this.slider.setAttribute("aria-valuenow", Math.round(deg));
    this.slider.setAttribute("aria-valuetext", p === 0 ? "Flat: " + this.flatName : p === 1 ? "Folded: " + this.foldName : "Folded " + Math.round(deg) + " degrees");
    this.stage.setAttribute("aria-pressed", p >= 0.5 ? "true" : "false");
    this.card.classList.toggle("is-folded", p === 1);
    if (p > 0 && src !== "init") { this.card.classList.add("is-active"); }

    if (p === 1 && !this.landed) {
      this.landed = true;
      if (src === "user" || src === "all") { this.celebrate(src); say(this.flatName + " folded into " + this.foldName.toLowerCase() + "."); }
      this.all.check();
    } else if (p === 0 && this.landed) {
      this.landed = false;
      if (src === "user" || src === "all") { say("Flat again: " + this.flatName.toLowerCase() + "."); }
      this.all.check();
    }
    if (p === 0) { this.card.classList.remove("is-active"); }
  };

  Sheet.prototype.animateTo = function (target, dur, src, done) {
    var self = this;
    this.stop();
    var from = this.p;
    this.goal = target;
    if (dur === undefined) { dur = 300 + 700 * Math.abs(target - from); }
    if (reduce || from === target) { this.set(target, src); if (done) { done(); } return; }
    var t0 = performance.now();
    function step(now) {
      var k = clamp((now - t0) / dur, 0, 1);
      self.set(from + (target - from) * ease(k), src);
      if (k < 1) { self.raf = requestAnimationFrame(step); }
      else { self.raf = 0; if (done) { done(); } }
    }
    this.raf = requestAnimationFrame(step);
  };

  Sheet.prototype.toggle = function (src) { this.animateTo(this.p >= 0.5 ? 0 : 1, undefined, src); };

  Sheet.prototype.celebrate = function (src) {
    var card = this.card;
    card.classList.remove("pop");
    void card.offsetWidth;
    card.classList.add("pop");
    this.labFold.style.transform = "";
    window.setTimeout(function () { card.classList.remove("pop"); }, 600);
    if (reduce) { return; }
    var n = src === "all" ? 5 : 8;
    var w = this.stage.clientWidth, h = this.stage.clientHeight;
    var cx = this.v ? 0.75 * w : 0.5 * w, cy = this.v ? 0.5 * h : 0.75 * h;
    for (var i = 0; i < n; i++) {
      var s = document.createElement("span");
      s.className = "spark";
      s.innerHTML = STAR;
      var ang = (i / n) * 2 * Math.PI + Math.random() * 0.6;
      var rad = 0.42 * Math.min(w, h) + Math.random() * 0.18 * w;
      s.style.left = (cx + Math.cos(ang) * 0.18 * w) + "px";
      s.style.top = (cy + Math.sin(ang) * 0.18 * h) + "px";
      s.style.setProperty("--dx", (Math.cos(ang) * rad * 0.6).toFixed(1) + "px");
      s.style.setProperty("--dy", (Math.sin(ang) * rad * 0.6).toFixed(1) + "px");
      s.style.setProperty("--s", (0.7 + Math.random() * 0.7).toFixed(2));
      s.style.animationDelay = (Math.random() * 0.12).toFixed(2) + "s";
      this.stage.appendChild(s);
      window.setTimeout(function (el) { return function () { el.remove(); }; }(s), 1200);
    }
  };

  function initFolds() {
    var cards = Array.prototype.slice.call(document.querySelectorAll(".fold-card"));
    if (!cards.length) { return; }
    var all = { interacted: false, sheets: [] };
    var btn = document.getElementById("fold-all");
    var btnText = btn ? btn.querySelector(".btn-text") : null;
    var done = document.getElementById("all-done");
    all.check = function () {
      var folded = all.sheets.length && all.sheets.every(function (s) { return s.p === 1; });
      if (done) { done.classList.toggle("on", !!folded); }
      if (btnText) { btnText.textContent = folded ? "Unfold all four" : "Fold all four"; }
    };
    cards.forEach(function (c) { all.sheets.push(new Sheet(c, all)); });
    all.check();

    if (btn) {
      btn.addEventListener("click", function () {
        all.interacted = true;
        var folded = all.sheets.every(function (s) { return s.p === 1; });
        all.sheets.forEach(function (s, i) {
          window.setTimeout(function () { s.animateTo(folded ? 0 : 1, 1000, "all"); }, reduce ? 0 : i * 140);
        });
      });
    }

    // One cue when the sliders first come into view: the first sheet lifts its flap and lays it back.
    var grid = document.querySelector(".fold-grid");
    if (!reduce && grid && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) { return; }
          io.disconnect();
          window.setTimeout(function () {
            if (all.interacted) { return; }
            var s = all.sheets[0];
            s.slider.classList.add("hint");
            s.animateTo(0.42, 750, "peek", function () {
              window.setTimeout(function () {
                if (!all.interacted && s.p > 0 && s.p < 0.5) { s.animateTo(0, 650, "peek"); }
              }, 320);
            });
            window.setTimeout(function () { s.slider.classList.remove("hint"); }, 2800);
          }, 450);
        });
      }, { threshold: 0.55 });
      io.observe(grid);
    }
  }

  function initVideo() {
    var v = document.getElementById("teaser");
    if (!v) { return; }
    var play = document.getElementById("v-play");
    var sound = document.getElementById("v-sound");
    var ICON = {
      pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.6" height="12" rx="1"/><rect x="9.4" y="2" width="3.6" height="12" rx="1"/></svg>',
      play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.2v11.6c0 .6.7 1 1.2.6l8.9-5.8a.7.7 0 0 0 0-1.2L5.2 1.6C4.7 1.3 4 1.6 4 2.2z"/></svg>',
      muted: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5.5h2.6L8.2 2.3c.4-.3.9 0 .9.4v10.6c0 .5-.5.7-.9.4L4.6 10.5H2a.6.6 0 0 1-.6-.6V6.1c0-.3.3-.6.6-.6z"/><path d="M11 5.6l3.6 4.8M14.6 5.6L11 10.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>',
      sound: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 5.5h2.6L8.2 2.3c.4-.3.9 0 .9.4v10.6c0 .5-.5.7-.9.4L4.6 10.5H2a.6.6 0 0 1-.6-.6V6.1c0-.3.3-.6.6-.6z"/><path d="M11 5.2a4 4 0 0 1 0 5.6M12.8 3.4a6.5 6.5 0 0 1 0 9.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/></svg>'
    };
    function paint() {
      play.innerHTML = (v.paused ? ICON.play : ICON.pause) + '<span class="vlabel">' + (v.paused ? "Play" : "Pause") + "</span>";
      play.setAttribute("aria-label", v.paused ? "Play video" : "Pause video");
      sound.innerHTML = (v.muted ? ICON.muted : ICON.sound) + '<span class="vlabel">' + (v.muted ? "Sound on" : "Sound off") + "</span>";
      sound.setAttribute("aria-label", v.muted ? "Turn sound on" : "Turn sound off");
    }
    play.addEventListener("click", function () { if (v.paused) { v.play(); } else { v.pause(); } });
    sound.addEventListener("click", function () { v.muted = !v.muted; if (!v.muted && v.paused) { v.play(); } paint(); });
    v.addEventListener("play", paint);
    v.addEventListener("pause", paint);
    v.addEventListener("volumechange", paint);
    if (reduce) { v.pause(); v.removeAttribute("autoplay"); }
    else {
      var pr = v.play();
      if (pr && pr.catch) { pr.catch(function () { paint(); }); }
    }
    paint();
  }

  function initTabs() {
    var lists = document.querySelectorAll("[data-tabs]");
    Array.prototype.forEach.call(lists, function (list) {
      var tabs = Array.prototype.slice.call(list.querySelectorAll("[role=tab]"));
      function show(t) {
        tabs.forEach(function (x) {
          var on = x === t;
          x.setAttribute("aria-selected", on ? "true" : "false");
          x.tabIndex = on ? 0 : -1;
          x.parentNode.classList.toggle("is-active", on);
          var pane = document.getElementById(x.getAttribute("aria-controls"));
          pane.hidden = !on;
          if (on) {
            Array.prototype.forEach.call(pane.querySelectorAll("img"), function (img) {
              if (img.complete && img.naturalWidth === 0) { retry(img); }
            });
          }
        });
      }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function (e) { e.preventDefault(); show(t); });
        t.addEventListener("keydown", function (e) {
          var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
          if (j === null) { return; }
          e.preventDefault();
          var n = tabs[(j + tabs.length) % tabs.length];
          show(n);
          n.focus();
        });
      });
    });
  }

  function initBib() {
    var b = document.getElementById("copy-bib");
    if (!b) { return; }
    b.addEventListener("click", function () {
      var txt = document.getElementById("bibtex").textContent;
      function ok() { b.querySelector(".btn-text").textContent = "Copied"; window.setTimeout(function () { b.querySelector(".btn-text").textContent = "Copy"; }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(ok, function () {}); }
    });
  }

  // An image that fails to load (for example a 404 cached during the first GitHub Pages deploy) is fetched once more,
  // bypassing the cache, instead of staying broken.
  function retry(img) {
    if (img.getAttribute("data-retried")) { return; }
    img.setAttribute("data-retried", "1");
    var base = img.getAttribute("src").split("?")[0];
    window.setTimeout(function () { img.src = base + "?r=" + Date.now(); }, 300);
  }
  function initImages() {
    Array.prototype.forEach.call(document.images, function (img) {
      img.addEventListener("error", function () { retry(img); });
      if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) { retry(img); }
    });
  }

  // The navbar's menu button on narrow screens (as on SketchDeco / Nerfies).
  function initNavbar() {
    Array.prototype.forEach.call(document.querySelectorAll(".navbar-burger"), function (b) {
      var menu = document.getElementById(b.getAttribute("data-target"));
      function toggle() {
        var on = !b.classList.contains("is-active");
        b.classList.toggle("is-active", on);
        if (menu) { menu.classList.toggle("is-active", on); }
        b.setAttribute("aria-expanded", on ? "true" : "false");
      }
      b.addEventListener("click", toggle);
      b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initImages();
    initNavbar();
    initFolds();
    initVideo();
    initTabs();
    initBib();
  });
})();
