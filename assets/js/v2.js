/*!
 * FDC Labs — v2 redesign scripts
 * Vanilla JS, no dependencies. Respects prefers-reduced-motion throughout.
 */
(function () {
  "use strict";

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------
   * Header: scrolled state + mobile nav toggle + active link
   * --------------------------------------------------------- */
  function initHeader() {
    var header = document.querySelector(".site-header");
    var toggle = document.querySelector(".nav-toggle");
    var overlay = document.querySelector(".nav-overlay");
    var navLinks = document.querySelectorAll(".nav-overlay a, .site-nav a");

    if (header) {
      var onScroll = function () {
        header.classList.toggle("is-scrolled", window.scrollY > 24);
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    if (toggle && overlay) {
      toggle.addEventListener("click", function () {
        var open = overlay.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        document.body.classList.toggle("nav-lock", open);
      });
    }

    navLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        if (overlay) {
          overlay.classList.remove("is-open");
          document.body.classList.remove("nav-lock");
        }
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      });
    });

    var sections = document.querySelectorAll("main section[id]");
    var topNavLinks = document.querySelectorAll(".site-nav a[href^='#']");
    if (sections.length && topNavLinks.length && "IntersectionObserver" in window) {
      var spy = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var id = entry.target.getAttribute("id");
            topNavLinks.forEach(function (link) {
              link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
            });
          });
        },
        { rootMargin: "-45% 0px -50% 0px" }
      );
      sections.forEach(function (s) { spy.observe(s); });
    }
  }

  /* ---------------------------------------------------------
   * Scroll reveal
   * --------------------------------------------------------- */
  function initReveal() {
    var targets = document.querySelectorAll(".reveal");
    if (!targets.length) return;

    if (!("IntersectionObserver" in window) || reduceMotion) {
      targets.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
    );
    targets.forEach(function (el) { observer.observe(el); });
  }

  /* ---------------------------------------------------------
   * Count-up stats
   * --------------------------------------------------------- */
  function initCounters() {
    var counters = document.querySelectorAll("[data-counter]");
    if (!counters.length) return;

    function run(el) {
      var target = parseFloat(el.getAttribute("data-counter"));
      var suffix = el.getAttribute("data-suffix") || "";
      var decimals = el.getAttribute("data-decimals") ? parseInt(el.getAttribute("data-decimals"), 10) : 0;

      if (reduceMotion) {
        el.textContent = target.toFixed(decimals) + suffix;
        return;
      }

      var duration = 1400;
      var start = null;

      function step(ts) {
        if (!start) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        var value = target * eased;
        el.textContent = value.toFixed(decimals) + suffix;
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    if (!("IntersectionObserver" in window)) {
      counters.forEach(run);
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            run(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach(function (el) { observer.observe(el); });
  }

  /* ---------------------------------------------------------
   * Particle / network canvas background
   * --------------------------------------------------------- */
  function createNetwork(canvas, opts) {
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var settings = Object.assign(
      { density: 42, maxDist: 150, speed: 0.18, dotColor: "77,140,255", lineColor: "77,140,255" },
      opts || {}
    );
    var points = [];
    var w, h, raf;
    var running = true;

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      w = canvas.width = rect.width * window.devicePixelRatio;
      h = canvas.height = rect.height * window.devicePixelRatio;
      canvas.style.width = rect.width + "px";
      canvas.style.height = rect.height + "px";
    }

    function seed() {
      var count = Math.round((w * h) / (1000000 / settings.density) / window.devicePixelRatio);
      count = Math.max(18, Math.min(count, 90));
      points = [];
      for (var i = 0; i < count; i++) {
        points.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * settings.speed * window.devicePixelRatio,
          vy: (Math.random() - 0.5) * settings.speed * window.devicePixelRatio,
        });
      }
    }

    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      var maxDist = settings.maxDist * window.devicePixelRatio;

      for (var i = 0; i < points.length; i++) {
        var p = points[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        for (var j = i + 1; j < points.length; j++) {
          var q = points[j];
          var dx = p.x - q.x,
            dy = p.y - q.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < maxDist) {
            ctx.strokeStyle = "rgba(" + settings.lineColor + "," + (1 - dist / maxDist) * 0.35 + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      for (var k = 0; k < points.length; k++) {
        ctx.fillStyle = "rgba(" + settings.dotColor + ",0.9)";
        ctx.beginPath();
        ctx.arc(points[k].x, points[k].y, 1.6 * window.devicePixelRatio, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }

    resize();
    seed();

    if (reduceMotion) {
      frame();
      running = false;
      if (raf) cancelAnimationFrame(raf);
      return;
    }

    frame();

    window.addEventListener(
      "resize",
      debounce(function () {
        resize();
        seed();
      }, 200)
    );

    document.addEventListener("visibilitychange", function () {
      running = !document.hidden;
      if (running) frame();
      else if (raf) cancelAnimationFrame(raf);
    });
  }

  function debounce(fn, wait) {
    var t;
    return function () {
      clearTimeout(t);
      var args = arguments;
      t = setTimeout(function () { fn.apply(null, args); }, wait);
    };
  }

  /* ---------------------------------------------------------
   * Terminal typing effect
   * --------------------------------------------------------- */
  function initTerminal() {
    var el = document.querySelector("[data-terminal]");
    if (!el) return;

    var lines = [];
    el.querySelectorAll("[data-line]").forEach(function (line) {
      lines.push({ el: line, text: line.textContent, cls: line.getAttribute("data-line") });
      line.textContent = "";
    });

    if (reduceMotion) {
      lines.forEach(function (l) { l.el.textContent = l.text; l.el.classList.add("is-started"); });
      return;
    }

    var li = 0,
      ci = 0;

    function typeNext() {
      if (li >= lines.length) {
        setTimeout(function () {
          lines.forEach(function (l) { l.el.textContent = ""; l.el.classList.remove("is-started"); });
          li = 0;
          ci = 0;
          typeNext();
        }, 2200);
        return;
      }
      var current = lines[li];
      current.el.classList.add("is-started");
      if (ci <= current.text.length) {
        current.el.textContent = current.text.slice(0, ci);
        ci++;
        setTimeout(typeNext, current.cls === "out" ? 8 : 28);
      } else {
        li++;
        ci = 0;
        setTimeout(typeNext, 260);
      }
    }
    typeNext();
  }

  /* ---------------------------------------------------------
   * Kakao map via address geocoding (no hardcoded coordinates)
   * Falls back to a plain "open in Kakao Map" link if the SDK
   * can't load or the domain isn't registered for this app key.
   * --------------------------------------------------------- */
  function renderMapFallback(mapEl, address) {
    mapEl.classList.add("is-ready");
    mapEl.innerHTML =
      '<div class="map-fallback">' +
      '<i class="fas fa-map-marker-alt"></i>' +
      "<span>" + address + "</span>" +
      '<a href="https://map.kakao.com/?q=' + encodeURIComponent(address) + '" target="_blank" rel="noopener">카카오맵에서 보기 <i class="fas fa-arrow-right" style="font-size:11px;"></i></a>' +
      "</div>";
  }

  function initMap() {
    var mapEl = document.getElementById("map");
    if (!mapEl) return;
    var address = mapEl.getAttribute("data-address");

    var tries = 0;
    (function waitForKakao() {
      if (typeof kakao !== "undefined" && kakao.maps) {
        try {
          kakao.maps.load(function () {
            try {
              var center = new kakao.maps.LatLng(37.5665, 126.978);
              var map = new kakao.maps.Map(mapEl, { center: center, level: 4 });
              mapEl.classList.add("is-ready");

              var geocoder = new kakao.maps.services.Geocoder();
              geocoder.addressSearch(address, function (result, status) {
                if (status === kakao.maps.services.Status.OK) {
                  var coords = new kakao.maps.LatLng(result[0].y, result[0].x);
                  map.setCenter(coords);
                  new kakao.maps.Marker({ map: map, position: coords });
                }
              });
            } catch (e) {
              renderMapFallback(mapEl, address);
            }
          });
        } catch (e) {
          renderMapFallback(mapEl, address);
        }
        return;
      }
      tries++;
      if (tries < 8) {
        setTimeout(waitForKakao, 300);
      } else {
        renderMapFallback(mapEl, address);
      }
    })();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHeader();
    initReveal();
    initCounters();
    initTerminal();
    initMap();

    createNetwork(document.querySelector("#hero-canvas"), {
      density: 40,
      maxDist: 150,
      speed: 0.14,
      dotColor: "160,170,185",
      lineColor: "160,170,185",
    });
  });
})();
