/* ==========================================================================
   ZEE — interaction layer
   Classic script, no dependencies.
   ========================================================================== */
(function () {
  "use strict";

  var d = document;
  var root = d.documentElement;
  var body = d.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var params = new URLSearchParams(window.location.search);
  var still = params.has("still") || reduce;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  };

  /* ------------------------------------------------------------------ i18n */
  var LANG_KEY = "zee-lang";
  var lang = "en";
  try { lang = localStorage.getItem(LANG_KEY) || "en"; } catch (e) { /* private mode */ }
  if (!window.ZEE_I18N || !window.ZEE_I18N[lang]) lang = "en";

  var dict = window.ZEE_I18N || { en: {}, id: {} };
  var tt = function (v) { return v && typeof v === "object" && "en" in v ? v[lang] : v; };

  function applyStatic() {
    $$("[data-i18n]").forEach(function (el) {
      var val = dict[lang][el.getAttribute("data-i18n")];
      if (typeof val === "string") el.textContent = val;
    });
    $$("[data-i18n-ph]").forEach(function (el) {
      var val = dict[lang][el.getAttribute("data-i18n-ph")];
      if (typeof val === "string") el.setAttribute("placeholder", val);
    });
    root.lang = lang;
    $$("[data-lang-en]").forEach(function (b) { b.classList.toggle("is-on", lang === "en"); });
    $$("[data-lang-id]").forEach(function (b) { b.classList.toggle("is-on", lang === "id"); });
    var idTitle = body.getAttribute("data-title-id");
    var enTitle = body.getAttribute("data-title-en");
    if (idTitle && enTitle) d.title = lang === "id" ? idTitle : enTitle;
    var menuBtn = $("[data-menu-toggle]");
    if (menuBtn) menuBtn.setAttribute("aria-label", dict[lang]["nav.menu"] || "Menu");
    renderExperience();
  }

  /* --------------------------------------------------- experience template */
  function renderExperience() {
    var slug = body.getAttribute("data-exp");
    if (!slug || !window.ZEE_EXPERIENCES) return;
    var e = window.ZEE_EXPERIENCES[slug];
    if (!e) return;
    var set = function (key, html) {
      var el = $('[data-exp="' + key + '"]');
      if (el) el.innerHTML = html;
    };
    var text = function (key, value) {
      var el = $('[data-exp="' + key + '"]');
      if (el) el.textContent = value;
    };

    text("label", tt(e.label));
    text("idx", e.idx);
    text("period", e.period);
    text("lead", tt(e.lead));
    text("quote", tt(e.quote));

    var titleEl = $('[data-exp="title"]');
    if (titleEl) {
      titleEl.innerHTML = e.title[lang].map(function (line, i) {
        return '<span class="line"><span style="--i:' + i + '">' + esc(line) + "</span></span>";
      }).join("");
    }

    var metaEl = $('[data-exp="meta"]');
    if (metaEl) {
      metaEl.innerHTML = e.meta.map(function (row) {
        return "<div><dt class=\"label\">" + esc(tt(row[0])) + "</dt><dd>" + esc(tt(row[1])) + "</dd></div>";
      }).join("");
    }

    var skillsEl = $('[data-exp="skills"]');
    if (skillsEl) {
      var group = e.skills.map(function (s) {
        return '<span class="marquee__word">' + esc(s) + '</span><span class="marquee__sep"></span>';
      }).join("");
      skillsEl.innerHTML = '<div class="marquee__group">' + group + '</div><div class="marquee__group" aria-hidden="true">' + group + "</div>";
    }

    var rolesEl = $('[data-exp="roles"]');
    if (rolesEl) {
      rolesEl.innerHTML = e.roles.map(function (r) {
        return '<article class="role">' +
          '<div class="role__side">' +
            '<span class="label role__period">' + esc(r.period) + "</span>" +
            '<h3 class="role__org">' + esc(r.org) + "</h3>" +
            '<p class="role__title">' + esc(tt(r.role)) + "</p>" +
          "</div>" +
          '<ul class="role__points">' +
            tt(r.points).map(function (p) { return "<li><span>" + esc(p) + "</span></li>"; }).join("") +
          "</ul></article>";
      }).join("");
    }

    var capsEl = $('[data-exp="caps"]');
    if (capsEl) {
      capsEl.innerHTML = e.caps.map(function (c) {
        return '<div class="cap">' +
          '<h4 class="cap__t">' + esc(tt(c.title)) + "</h4>" +
          '<ul class="cap__list">' + c.items.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>" +
          "</div>";
      }).join("");
    }

    $$("[data-exp-img]").forEach(function (img) {
      var root = body.getAttribute("data-root") || "";
      var which = img.getAttribute("data-exp-img");
      var src = which === "2" ? e.image2 : e.image;
      img.src = root + src;
      var small = src.replace(/\.jpg$/, "-sm.jpg");
      img.setAttribute("srcset", root + small + " 900w, " + root + src + " 1800w");
      if (!img.getAttribute("alt")) img.setAttribute("alt", tt(e.label) + " — ZEE");
    });
    $$("[data-exp-caption]").forEach(function (el) {
      el.textContent = tt(e.label) + " — ZEE";
    });

    /* next discipline */
    var order = window.ZEE_ORDER || Object.keys(window.ZEE_EXPERIENCES);
    var nextSlug = order[(order.indexOf(slug) + 1) % order.length];
    var next = window.ZEE_EXPERIENCES[nextSlug];
    var nextEl = $('[data-exp="next"]');
    if (nextEl && next) {
      nextEl.setAttribute("href", next.slug + ".html");
      var nt = $("[data-exp-next-title]", nextEl);
      var ni = $("[data-exp-next-idx]", nextEl);
      var nl = $("[data-exp-next-label]", nextEl);
      var nimg = $("[data-exp-next-img]", nextEl);
      if (nt) nt.textContent = tt(next.label) + ".";
      if (ni) ni.textContent = next.idx;
      if (nl) nl.textContent = dict[lang]["exp.next"];
      if (nimg) { nimg.src = (body.getAttribute("data-root") || "") + next.image; nimg.alt = tt(next.label); }
      nextEl.setAttribute("aria-label", dict[lang]["exp.next"] + ": " + tt(next.label));
    }
    $$("[data-exp-next-label]").forEach(function (el) { el.textContent = dict[lang]["exp.next"]; });
    $$("[data-exp-roles-label]").forEach(function (el) { el.textContent = dict[lang]["exp.roles"]; });
    $$("[data-exp-caps-label]").forEach(function (el) { el.textContent = dict[lang]["exp.caps"]; });
  }

  /* --------------------------------------------------------------- language */
  function setLang(next) {
    lang = next;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
    applyStatic();
    fitTitles();
    refreshLightboxCaption();
  }

  /* ------------------------------------------------------------ title fit */
  function fitTitles() {
    var targets = $$("[data-fit]");
    if (!targets.length) return;
    targets.forEach(function (el) {
      el.style.fontSize = "";
      if (window.innerWidth < 760 && el.classList.contains("hero__title")) return;
      var cs = window.getComputedStyle(el);
      var size = parseFloat(cs.fontSize);
      var avail = el.clientWidth;
      if (!avail) return;

      var probe = d.createElement("span");
      probe.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none;white-space:nowrap;text-wrap:nowrap;" +
        "font-family:" + cs.fontFamily + ";font-weight:" + cs.fontWeight + ";font-size:" + size + "px;" +
        "letter-spacing:" + cs.letterSpacing + ";text-transform:" + cs.textTransform + ";";
      d.body.appendChild(probe);
      var widest = 0;
      $$(".line", el).forEach(function (line) {
        probe.textContent = line.textContent;
        var w = probe.getBoundingClientRect().width;
        if (w > widest) widest = w;
      });
      if (probe.parentNode) probe.parentNode.removeChild(probe);

      if (widest > avail) {
        var next = Math.max(32, size * (avail / widest) * 0.99);
        el.style.fontSize = next.toFixed(2) + "px";
      }
    });
  }

  /* ------------------------------------------------------------------- boot */
  function initBoot() {
    var boot = $("[data-boot]");
    var finish = function () {
      body.classList.add("is-ready");
      if (boot) {
        boot.classList.add("is-done");
        window.setTimeout(function () { if (boot.parentNode) boot.parentNode.removeChild(boot); }, 1000);
      }
    };
    if (still) { if (boot) boot.remove(); finish(); return; }
    window.setTimeout(finish, 520);
  }

  /* ----------------------------------------------------------- nav & menu */
  function initNav() {
    var nav = $("[data-nav]");
    var toggle = $("[data-menu-toggle]");
    var menu = $("[data-menu]");
    var lightSections = $$("section.s-bone");

    var updateNav = function () {
      if (!nav) return;
      nav.classList.toggle("is-scrolled", window.scrollY > 40);
      var navH = nav.offsetHeight || 70;
      var light = false;
      lightSections.forEach(function (sec) {
        var r = sec.getBoundingClientRect();
        if (r.top <= navH && r.bottom >= navH) light = true;
      });
      nav.classList.toggle("is-light", light && !(menu && menu.classList.contains("is-open")));
    };

    updateNav();
    window.addEventListener("scroll", updateNav, { passive: true });
    window.addEventListener("resize", updateNav, { passive: true });

    if (!toggle || !menu) return;

    var setMenu = function (open) {
      menu.classList.toggle("is-open", open);
      toggle.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? dict[lang]["nav.close"] : dict[lang]["nav.menu"]);
      menu.setAttribute("aria-hidden", String(!open));
      body.classList.toggle("is-locked", open);
      updateNav();
      if (open) {
        var first = $(".menu__link", menu);
        if (first) window.setTimeout(function () { first.focus({ preventScroll: true }); }, 450);
      }
    };

    toggle.addEventListener("click", function () {
      setMenu(!menu.classList.contains("is-open"));
    });

    $$(".menu__link", menu).forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });

    d.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (menu.classList.contains("is-open")) setMenu(false);
        closeLightbox();
      }
    });

    $$("[data-lang-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () { setLang(lang === "en" ? "id" : "en"); });
    });
  }

  /* ---------------------------------------------------------------- reveals */
  function initReveals() {
    var els = $$("[data-reveal]");
    if (still || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* -------------------------------------------------------------- accordion */
  function initAccordion() {
    var acc = $("[data-accordion]");
    if (!acc) return;
    var items = $$(".acc__item", acc);
    var count = $("[data-acc-count]");

    var open = function (item) {
      items.forEach(function (other) {
        var isOpen = other === item;
        other.classList.toggle("is-open", isOpen);
        var btn = $(".acc__head", other);
        if (btn) btn.setAttribute("aria-expanded", String(isOpen));
      });
      var idx = items.indexOf(item);
      if (count && idx > -1) count.textContent = String(idx).padStart(2, "0");
    };

    items.forEach(function (item) {
      var btn = $(".acc__head", item);
      if (!btn) return;
      btn.addEventListener("click", function () {
        if (item.classList.contains("is-open")) {
          item.classList.remove("is-open");
          btn.setAttribute("aria-expanded", "false");
        } else {
          open(item);
        }
      });
    });
  }

  /* ------------------------------------------------------------------ clock */
  function initClock() {
    var nodes = $$("[data-clock]");
    if (!nodes.length) return;
    var fmt;
    try {
      fmt = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
      });
    } catch (e) { fmt = null; }
    var tick = function () {
      var t = fmt ? fmt.format(new Date()) : new Date().toTimeString().slice(0, 8);
      nodes.forEach(function (n) { n.textContent = t + " WIB"; });
    };
    tick();
    window.setInterval(tick, 1000);
  }

  /* --------------------------------------------------------------- parallax */
  function initParallax() {
    if (still) return;
    var frames = $$("[data-parallax]");
    if (!frames.length) return;
    var ticking = false;
    var update = function () {
      ticking = false;
      if (window.innerWidth < 900) {
        frames.forEach(function (f) { f.style.setProperty("--py", "0px"); });
        return;
      }
      frames.forEach(function (f) {
        var r = f.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
        f.style.setProperty("--py", (p * -26).toFixed(2) + "px");
      });
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }

  /* ----------------------------------------------------------- work preview */
  function initWorkPreview() {
    var list = $("[data-work-list]");
    if (!list || !fine || still) return;
    var rows = $$(".work__row", list);
    var box = d.createElement("div");
    box.className = "work-preview";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = '<img alt="" /><span class="work-preview__cap"><span data-pcap></span><span>ZEE</span></span>';
    body.appendChild(box);
    var img = $("img", box);
    var cap = $("[data-pcap]", box);

    var move = function (ev) {
      box.style.left = ev.clientX + "px";
      box.style.top = ev.clientY + "px";
    };

    rows.forEach(function (row) {
      row.addEventListener("pointerenter", function (ev) {
        var src = row.getAttribute("data-image");
        if (src) img.src = src;
        cap.textContent = row.getAttribute("data-caption") || "";
        box.classList.add("is-on");
        move(ev);
      });
      row.addEventListener("pointermove", move);
      row.addEventListener("pointerleave", function () { box.classList.remove("is-on"); });
    });

    list.addEventListener("pointerleave", function () { box.classList.remove("is-on"); });
  }

  /* --------------------------------------------------------------- lightbox */
  var lastFocus = null;
  function refreshLightboxCaption() {
    var rootEl = $("[data-lightbox-root]");
    if (!rootEl || !rootEl.classList.contains("is-open")) return;
    var cap = $("[data-lightbox-cap]");
    if (cap) cap.textContent = cap.getAttribute("data-key") ? dict[lang][cap.getAttribute("data-key")] || "" : cap.textContent;
  }

  function closeLightbox() {
    var rootEl = $("[data-lightbox-root]");
    if (!rootEl || !rootEl.classList.contains("is-open")) return;
    rootEl.classList.remove("is-open");
    rootEl.setAttribute("aria-hidden", "true");
    body.classList.remove("is-locked");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  function initLightbox() {
    var rootEl = $("[data-lightbox-root]");
    if (!rootEl) return;
    var img = $("[data-lightbox-img]", rootEl);
    var cap = $("[data-lightbox-cap]", rootEl);
    var triggers = $$("[data-lightbox]");
    var current = -1;

    var open = function (i) {
      var trigger = triggers[i];
      if (!trigger) return;
      current = i;
      img.src = trigger.getAttribute("data-lightbox");
      img.alt = trigger.getAttribute("data-caption") || "";
      var key = trigger.getAttribute("data-caption-i18n");
      cap.setAttribute("data-key", key || "");
      cap.textContent = key ? dict[lang][key] || "" : trigger.getAttribute("data-caption") || "";
      rootEl.classList.add("is-open");
      rootEl.setAttribute("aria-hidden", "false");
      body.classList.add("is-locked");
      lastFocus = trigger;
      var closeBtn = $("[data-lightbox-close]", rootEl);
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    };

    triggers.forEach(function (trigger, i) {
      trigger.addEventListener("click", function () { open(i); });
    });

    var closeBtn = $("[data-lightbox-close]", rootEl);
    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    rootEl.addEventListener("click", function (ev) {
      if (ev.target === rootEl || ev.target.classList.contains("lightbox__inner")) closeLightbox();
    });

    d.addEventListener("keydown", function (ev) {
      if (!rootEl.classList.contains("is-open")) return;
      if (ev.key === "ArrowRight") open((current + 1) % triggers.length);
      if (ev.key === "ArrowLeft") open((current - 1 + triggers.length) % triggers.length);
    });
  }

  /* ------------------------------------------------------------------ form */
  function initForm() {
    var form = $("[data-contact]");
    if (!form) return;
    var status = $("[data-status]", form);
    var button = $("[data-submit]", form);
    var label = $("[data-submit-label]", form);
    var cfg = window.ZEE_CONFIG || {};
    var email = cfg.email || "yatakun091@gmail.com";

    var setStatus = function (text, kind) {
      if (!status) return;
      status.textContent = text;
      status.classList.remove("is-ok", "is-err");
      if (kind) status.classList.add(kind);
    };

    var fieldOf = function (input) { return input.closest(".field"); };

    var validate = function () {
      var ok = true;
      var name = $("#cf-name", form), mail = $("#cf-email", form), msg = $("#cf-message", form);
      var tests = [
        [name, function (v) { return v.trim().length >= 2; }],
        [mail, function (v) { return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v.trim()); }],
        [msg, function (v) { return v.trim().length >= 5; }]
      ];
      tests.forEach(function (pair) {
        var el = pair[0], pass = el && pair[1](el.value);
        if (fieldOf(el)) fieldOf(el).classList.toggle("has-error", !pass);
        if (!pass) ok = false;
      });
      return ok;
    };

    form.addEventListener("input", function (ev) {
      var field = ev.target.closest(".field");
      if (field && field.classList.contains("has-error")) field.classList.remove("has-error");
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!validate()) {
        setStatus(dict[lang]["contact.fail"], "is-err");
        var bad = $(".has-error input, .has-error textarea", form);
        if (bad) bad.focus();
        return;
      }
      var name = $("#cf-name", form).value.trim();
      var mail = $("#cf-email", form).value.trim();
      var msg = $("#cf-message", form).value.trim();
      var payload = { name: name, email: mail, message: msg, created_at: new Date().toISOString() };

      try {
        var out = JSON.parse(localStorage.getItem("zee_outbox") || "[]");
        out.push(payload);
        localStorage.setItem("zee_outbox", JSON.stringify(out.slice(-25)));
      } catch (e) { /* ignore */ }

      var done = function () {
        if (label) label.textContent = dict[lang]["contact.sent"];
        setStatus(dict[lang]["contact.sent"], "is-ok");
        form.reset();
        window.setTimeout(function () {
          if (label) label.textContent = dict[lang]["contact.send"];
        }, 4200);
      };

      if (cfg.contactMode === "endpoint" && cfg.contactEndpoint) {
        if (button) button.disabled = true;
        if (label) label.textContent = dict[lang]["contact.sending"];
        fetch(cfg.contactEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }).then(function (res) {
          if (!res.ok) throw new Error("bad status " + res.status);
          done();
        }).catch(function () {
          setStatus(dict[lang]["contact.fail"], "is-err");
          if (label) label.textContent = dict[lang]["contact.send"];
        }).then(function () {
          if (button) button.disabled = false;
        });
        return;
      }

      /* mailto mode: no server required */
      var subject = "Portfolio enquiry — " + name;
      var bodyText = msg + "\n\n—\n" + name + "\n" + mail;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(bodyText).catch(function () {});
        }
      } catch (e) { /* ignore */ }
      setStatus(dict[lang]["contact.mail"], "is-ok");
      if (label) label.textContent = dict[lang]["contact.send"];
      window.location.href = "mailto:" + encodeURIComponent(email) +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(bodyText);
    });
  }

  /* ------------------------------------------------------- progress & cursor */
  function initProgress() {
    var bar = $("[data-progress]");
    if (!bar) return;
    var update = function () {
      var h = d.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      bar.style.transform = "scaleX(" + p.toFixed(4) + ")";
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
  }

  function initCursor() {
    if (!fine || still) return;
    var ring = $(".cursor");
    if (!ring) return;
    var x = window.innerWidth / 2, y = window.innerHeight / 2, cx = x, cy = y;
    var shown = false;
    var loop = function () {
      cx += (x - cx) * 0.18;
      cy += (y - cy) * 0.18;
      ring.style.transform = "translate3d(" + cx.toFixed(1) + "px," + cy.toFixed(1) + "px,0)";
      window.requestAnimationFrame(loop);
    };
    window.requestAnimationFrame(loop);
    window.addEventListener("pointermove", function (ev) {
      x = ev.clientX; y = ev.clientY;
      if (!shown) { shown = true; ring.classList.remove("is-hidden"); }
      var hit = ev.target.closest && ev.target.closest("a,button,input,textarea,[data-cursor]");
      ring.classList.toggle("is-hover", !!hit);
    }, { passive: true });
    d.addEventListener("pointerleave", function () { ring.classList.add("is-hidden"); });
    d.addEventListener("pointerenter", function () { ring.classList.remove("is-hidden"); });
  }

  /* ----------------------------------------------------------------- scenes */
  function initScenes() {
    var canvases = $$("canvas[data-scene]");
    if (!canvases.length) return;
    if (!window.ZEE_SCENES || typeof window.ZEE_SCENES.mount !== "function") {
      canvases.forEach(function (c) { c.parentElement.classList.add("scene-fail"); });
      return;
    }
    canvases.forEach(function (c) {
      try {
        window.ZEE_SCENES.mount(c, c.getAttribute("data-scene"), { still: still });
      } catch (e) {
        if (window.console) console.warn("scene failed", e);
      }
    });
  }

  /* ------------------------------------------------------------------ start */
  applyStatic();
  initBoot();
  initNav();
  fitTitles();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(fitTitles).catch(function () {});
  window.addEventListener("resize", function () {
    window.clearTimeout(window.__zeeFit);
    window.__zeeFit = window.setTimeout(fitTitles, 180);
  }, { passive: true });
  initReveals();
  initAccordion();
  initClock();
  initParallax();
  initWorkPreview();
  initLightbox();
  initForm();
  initProgress();
  initCursor();
  initScenes();
})();
