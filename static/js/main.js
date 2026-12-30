/* Pootografie – kleine scripts: menu, slideshow, aanvraagformulier */
(function () {
  "use strict";

  /* ---------- Mobiel menu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("hoofdmenu");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Sluiten" : "Menu";
      document.documentElement.classList.toggle("nav-open", open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { toggle.click(); toggle.focus(); }
    });
  }

  /* ---------- Fotoshootkaarten (home): de hele kaart is klikbaar ---------- */
  document.querySelectorAll(".choose .offer").forEach(function (card) {
    var link = card.querySelector("a.btn");
    if (!link) return;
    card.addEventListener("click", function (e) {
      if (e.target.closest("a") || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || String(window.getSelection())) return;
      link.click();
    });
  });

  /* ---------- Link naar een veelgestelde vraag: die vraag meteen openklappen ---------- */
  var openFromHash = function () {
    if (!location.hash) return;
    var id; try { id = decodeURIComponent(location.hash.slice(1)); } catch (err) { return; }
    var target = document.getElementById(id);
    if (target && target.tagName === "DETAILS") target.open = true;
  };
  openFromHash();
  window.addEventListener("hashchange", openFromHash);

  /* ---------- Scrollpositie ----------
     Op de telefoon scrolt de pagina binnen <body> (zie style.css, versie 16), zodat de werkbalk van de
     browser niet in- en uitschuift en de onderbalk nooit verschuift. Deze helpers werken in beide gevallen. */
  var scrollPos = function () { return window.scrollY || document.body.scrollTop || document.documentElement.scrollTop || 0; };
  var onPageScroll = function (fn) {
    window.addEventListener("scroll", fn, { passive: true });
    document.body.addEventListener("scroll", fn, { passive: true });
  };

  /* ---------- Header: schaduw na scrollen ---------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", scrollPos() > 8); };
    onPageScroll(onScroll);
    onScroll();
  }

  /* ---------- Echte zichtbare schermhoogte (telefoon: zonder adres- en knoppenbalk van de browser) ----------
     Alleen bij laden en als de breedte verandert (draaien), zodat de foto niet verspringt tijdens het scrollen. */
  var lastW = 0;
  var setAppH = function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    document.documentElement.style.setProperty("--app-h", window.innerHeight + "px");
  };
  setAppH();
  window.addEventListener("resize", setAppH);

  /* Telefoon: echte zichtbare hoogte op elk moment. Sommige browsers (Firefox) maken de pagina korter dan
     het zichtbare scherm; met --vp-h vullen pagina en onderbalk het scherm precies tot onderaan. */
  var setVpH = function () {
    var h = window.visualViewport ? Math.round(window.visualViewport.height * window.visualViewport.scale) : window.innerHeight;
    document.documentElement.style.setProperty("--vp-h", Math.max(h, window.innerHeight) + "px");
  };
  setVpH();
  window.addEventListener("resize", setVpH);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", setVpH);

  /* ---------- Home en fotoshootpagina's: header pas zichtbaar na scrollen, geleidelijk ---------- */
  if (header && document.body.classList.contains("hero-page")) {
    var hdrTick = false;
    var setHdr = function () {
      hdrTick = false;
      var v = Math.min(1, Math.max(0, (scrollPos() - 10) / 170));
      document.body.style.setProperty("--hdr", v.toFixed(3));
      document.body.classList.toggle("hdr-on", v > 0.4);
    };
    onPageScroll(function () {
      if (!hdrTick) { hdrTick = true; window.requestAnimationFrame(setHdr); }
    });
    setHdr();
  }

  /* ---------- Subtiele fade-in bij scrollen ---------- */
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if ("IntersectionObserver" in window && !calm) {
    var targets = document.querySelectorAll(
      "main .section-head, main .statement, main .offer, main .triptych img, main .grid-9 figure, " +
      "main .review-slider, main .split > *, main .steps:not(.journey) li, main .feel-card, main .chips, main .package, main .product, " +
      "main .compare > div, main .faq, main .cta-block, main .hero-inner > *, main .page-hero .container > *, " +
      "main .slot-grid > *"
    );
    /* wat al in beeld staat meteen tonen: een fade-in daar maakt de pagina trager */
    targets = Array.prototype.filter.call(targets, function (el) { return el.getBoundingClientRect().top >= window.innerHeight; });
    if (targets.length) {
      document.documentElement.classList.add("js-reveal");
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
      targets.forEach(function (el) {
        var siblings = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.setProperty("--reveal-delay", Math.min(siblings, 5) * 0.07 + "s");
        el.classList.add("reveal");
        io.observe(el);
      });
    }
  }

  /* ---------- Submenu Fotografie (klik/toetsenbord) ---------- */
  document.querySelectorAll(".has-sub").forEach(function (item) {
    var btn = item.querySelector(".sub-toggle");
    btn.addEventListener("click", function () {
      var open = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", function (e) {
      if (!item.contains(e.target)) { item.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
    });
    item.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !item.contains(e.relatedTarget)) { item.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }
    });
    item.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && item.classList.contains("open")) { e.stopPropagation(); item.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); btn.focus(); }
    });
  });

  /* ---------- Slideshows (home en fotoshootpagina's; automatisch, loopt door bij aanwijzen) ---------- */
  /* Foto 2 en verder laden pas na de rest van de pagina (zie defer_slides in build.py). */
  var loadSlides = function () {
    document.querySelectorAll(".slide [data-srcset], .slide [data-src]").forEach(function (el) {
      ["srcset", "src"].forEach(function (a) {
        if (el.hasAttribute("data-" + a)) { el.setAttribute(a, el.getAttribute("data-" + a)); el.removeAttribute("data-" + a); }
      });
    });
  };
  if (document.readyState === "complete") loadSlides(); else window.addEventListener("load", loadSlides);
  document.querySelectorAll(".slideshow, .shoot-slides").forEach(function (show) {
    var slides = show.querySelectorAll(".slide");
    var current = 0;
    var timer = null;
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var go = function (n) {
      /* nog niet binnen: de huidige foto blijft staan tot de volgende er is */
      var next = slides[(n + slides.length) % slides.length].querySelector("img");
      if (next && (!next.hasAttribute("src") || !next.complete)) return;
      slides[current].classList.remove("is-active");
      slides[current].setAttribute("aria-hidden", "true");
      current = (n + slides.length) % slides.length;
      slides[current].classList.add("is-active");
      slides[current].removeAttribute("aria-hidden");
    };
    var stop = function () { if (timer) window.clearInterval(timer); timer = null; };
    var play = function () { stop(); timer = window.setInterval(function () { if (!document.hidden) go(current + 1); }, show.classList.contains("shoot-slides") ? 4500 : 3500); };
    var area = show.closest(".hero-slides, .shoot-hero") || show;
    area.addEventListener("focusin", stop);
    area.addEventListener("focusout", function (e) { if (!reduce && !area.contains(e.relatedTarget)) play(); });
    if (!reduce && slides.length > 1) play();
  });

  /* ---------- Onderbalk (mobiel) ----------
     Niet in het eerste scherm (zolang de knop in de header te zien is) en niet bij het groene
     slotblok 'Klaar voor jullie fotoshoot?' (dat heeft een eigen knop). Verder staat hij vast.
     Verschijnen en verdwijnen gaat met een rustige fade, zonder schuiven. */
  var heroCta = document.querySelector("[data-hero-cta]");
  var bar = document.querySelector(".mobile-cta");
  var greens = document.querySelectorAll(".section-green");
  var closing = greens.length ? greens[greens.length - 1] : null;
  if (bar && (heroCta || closing) && "IntersectionObserver" in window) {
    var heroIn = !!heroCta, closingIn = false;
    var applyBar = function () {
      bar.classList.toggle("is-tucked", heroIn || closingIn);
      /* WhatsApp-knop (telefoon) alleen weg in het eerste scherm; bij het slotblok blijft hij op zijn plek */
      document.documentElement.classList.toggle("cta-hidden", heroIn);
    };
    applyBar();
    var barObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === heroCta) heroIn = entry.isIntersecting;
        else closingIn = entry.isIntersecting;
      });
      applyBar();
    });
    if (heroCta) barObs.observe(heroCta);
    if (closing) barObs.observe(closing);
  }

  /* ---------- Reviews slideshow ---------- */
  document.querySelectorAll(".review-slider").forEach(function (slider) {
    var track = slider.querySelector(".review-track");
    var items = track.querySelectorAll(".review-slide");
    var dotsWrap = slider.querySelector(".review-dots");
    var dots = [];
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var index = function () { return Math.round(track.scrollLeft / track.clientWidth); };
    var goTo = function (i) {
      i = (i + items.length) % items.length;
      track.scrollTo({ left: i * track.clientWidth, behavior: reduceMotion ? "auto" : "smooth" });
    };
    items.forEach(function (item, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Review " + (i + 1) + " van " + items.length);
      b.addEventListener("click", function () { goTo(i); });
      dotsWrap.appendChild(b);
      dots.push(b);
    });
    var update = function () {
      var i = index();
      dots.forEach(function (d, j) { d.setAttribute("aria-current", j === i ? "true" : "false"); });
    };
    track.addEventListener("scroll", function () { window.requestAnimationFrame(update); });

    /* Lange reviews: eerst een kort stuk, met 'Lees meer' voor de hele tekst (tekst blijft ongewijzigd). */
    /* Telefoon: reviews met een uitgelichte zin tonen eerst alleen die zin, met 'Lees de hele review'. */
    var reading = false;
    var phone = window.matchMedia("(max-width: 760px)");
    var labels = [];
    var measures = [];
    var closers = [];
    items.forEach(function (item) {
      var quote = item.querySelector("blockquote");
      if (!quote) return;
      var hl = item.querySelector(".review-highlight");
      var p = quote.querySelector("p");
      var more = document.createElement("button");
      more.type = "button";
      var measure = function () {
        if (quote.classList.contains("is-open")) return;
        quote.classList.add("is-clamped");
        var overflow = p && p.scrollHeight > p.clientHeight + 4;
        if (!overflow) quote.classList.remove("is-clamped");
        more.className = "review-more" + (overflow ? "" : " only-phone");
        more.hidden = !overflow && !hl;
      };
      measure();
      measures.push(measure);
      var label = function () {
        var open = quote.classList.contains("is-open");
        more.textContent = open ? "Lees minder" : (hl && phone.matches ? "Lees de hele review" : "Lees meer");
        more.setAttribute("aria-expanded", open ? "true" : "false");
      };
      labels.push(label);
      label();
      more.addEventListener("click", function () {
        var open = quote.classList.toggle("is-open");
        item.classList.toggle("is-reading", open);
        label();
        reading = slider.querySelector("blockquote.is-open") !== null;
        /* zolang je een hele review leest, loopt de slider niet automatisch door */
        if (reading) stopAuto(); else startAuto();
      });
      quote.insertAdjacentElement("afterend", more);
      closers.push(function () {
        if (!quote.classList.contains("is-open")) return false;
        quote.classList.remove("is-open");
        item.classList.remove("is-reading");
        label();
        return true;
      });
    });

    /* Naar een andere review geswipet: de open review gaat weer dicht (korte versie)
       en de slider loopt weer automatisch door. */
    var settle = null;
    track.addEventListener("scroll", function () {
      window.clearTimeout(settle);
      settle = window.setTimeout(function () {
        var now = index();
        var closed = false;
        closers.forEach(function (close, j) { if (j !== now && close()) closed = true; });
        if (!closed) return;
        reading = slider.querySelector("blockquote.is-open") !== null;
        if (!reading) startAuto();
      }, 180);
    }, { passive: true });
    var relabel = function () { labels.forEach(function (f) { f(); }); };
    if (phone.addEventListener) phone.addEventListener("change", relabel);
    else if (phone.addListener) phone.addListener(relabel);
    var remeasure = function () { measures.forEach(function (f) { f(); }); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    var resizeTimer = null;
    window.addEventListener("resize", function () { window.clearTimeout(resizeTimer); resizeTimer = window.setTimeout(remeasure, 200); });

    /* Automatisch door alle reviews heen, daarna weer vooraan beginnen.
       Loopt door bij aanwijzen; pauzeert bij focus of aanraken; uit bij 'minder beweging'. */
    var autoTimer = null;
    var hovered = false;
    var focused = false;
    var onScreen = false; /* pas automatisch doorlopen als de reviews in beeld zijn */
    var stopAuto = function () { if (autoTimer) window.clearInterval(autoTimer); autoTimer = null; };
    var startAuto = function () {
      stopAuto();
      if (reduceMotion || !onScreen || hovered || focused || reading || items.length < 2) return;
      autoTimer = window.setInterval(function () {
        if (!document.hidden) goTo(index() + 1);
      }, 10000);
    };
    slider.addEventListener("pointerenter", function (e) { if (e.pointerType !== "mouse") return; hovered = true; stopAuto(); });
    slider.addEventListener("pointerleave", function (e) { if (e.pointerType !== "mouse") return; hovered = false; startAuto(); });
    slider.addEventListener("focusin", function () { focused = true; stopAuto(); });
    slider.addEventListener("focusout", function (e) {
      if (!slider.contains(e.relatedTarget)) { focused = false; startAuto(); }
    });
    track.addEventListener("touchstart", stopAuto, { passive: true });
    track.addEventListener("touchend", function () { window.setTimeout(startAuto, 4000); }, { passive: true });

    slider.querySelector("[data-review=prev]").addEventListener("click", function () { goTo(index() - 1); });
    slider.querySelector("[data-review=next]").addEventListener("click", function () { goTo(index() + 1); });
    update();
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          onScreen = entry.isIntersecting;
          if (onScreen) startAuto(); else stopAuto();
        });
      }, { threshold: 0.45 }).observe(slider);
    } else { onScreen = true; startAuto(); }
  });

  /* ---------- Oog-galerij: draaiend binnenkomen ---------- */
  var ROT = [-90, -200, 160, -150, 210, -170, 140, -220, 190];
  document.querySelectorAll(".eye").forEach(function (eye) {
    if (calm || !("IntersectionObserver" in window)) return;
    var items = eye.querySelectorAll(".eye-item");
    /* Startpositie direct in de style zetten (geen CSS-variabelen): Safari op iPad nam die niet goed over,
       waardoor de foto's van boven kwamen in plaats van uit het midden. */
    var place = function () {
      var cx = eye.offsetWidth / 2, cy = eye.offsetHeight / 2;
      items.forEach(function (it, i) {
        var x = it.offsetLeft + it.offsetWidth / 2, y = it.offsetTop + it.offsetHeight / 2;
        var c = it.classList.contains("eye-c");
        it.style.transition = "none";
        it.style.opacity = "0";
        it.style.transform = c ? "rotate(-90deg) scale(0.2)"
          : "translate(" + Math.round(cx - x) + "px, " + Math.round(cy - y) + "px) rotate(" + ROT[i % ROT.length] + "deg) scale(0.35)";
      });
    };
    eye.classList.add("eye-pre");
    place();
    /* Foto's eerst laden en klaarzetten, anders start (vooral Safari op iPad) het draaien met lege of half geladen foto's. */
    var imgs = Array.prototype.slice.call(eye.querySelectorAll("img"));
    var ready = null;
    var preload = function () {
      if (ready) return ready;
      ready = Promise.all(imgs.map(function (im) {
        im.loading = "eager";
        if (im.complete && im.naturalWidth) return im.decode ? im.decode().catch(function () {}) : null;
        return new Promise(function (res) {
          im.addEventListener("load", res, { once: true }); im.addEventListener("error", res, { once: true });
        }).then(function () { return im.decode ? im.decode().catch(function () {}) : null; });
      }));
      return ready;
    };
    var nearIo = new IntersectionObserver(function (entries) {
      if (entries.some(function (en) { return en.isIntersecting; })) { preload(); nearIo.disconnect(); }
    }, { rootMargin: "900px 0px" });
    nearIo.observe(eye);
    var started = false;
    var start = function () {
      if (started) return; started = true;
      place();
      eye.classList.add("eye-run");
      void eye.offsetWidth; /* startpositie eerst echt laten tekenen */
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          items.forEach(function (it) { it.style.transition = ""; it.style.opacity = ""; it.style.transform = ""; });
          eye.classList.remove("eye-pre");
        });
      });
      window.setTimeout(function () { eye.classList.remove("eye-run"); }, 2600);
    };
    var eyeIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          eyeIo.disconnect();
          /* wacht op de foto's, maar nooit langer dan 1,5 seconde */
          Promise.race([preload(), new Promise(function (r) { window.setTimeout(r, 1500); })]).then(start);
        }
      });
    }, { threshold: 0.3 });
    eyeIo.observe(eye);
    window.addEventListener("resize", function () { if (eye.classList.contains("eye-pre")) place(); });
  });

  /* ---------- Lightbox: foto groot bekijken, bladeren, sluiten met kruisje ---------- */
  var galleryLinks = Array.prototype.slice.call(document.querySelectorAll(".eye .eye-item"));
  if (galleryLinks.length && typeof HTMLDialogElement === "function" && typeof document.createElement("dialog").showModal === "function") {
    var svg = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
    var lb = document.createElement("dialog");
    lb.className = "lightbox";
    lb.setAttribute("aria-label", "Foto vergroot");
    lb.innerHTML =
      '<figure class="lb-figure"><img alt=""><figcaption class="lb-count" aria-live="polite"></figcaption></figure>' +
      '<button type="button" class="lb-btn lb-prev" aria-label="Vorige foto">' + svg('<path d="M15 18l-6-6 6-6"/>') + "</button>" +
      '<button type="button" class="lb-btn lb-next" aria-label="Volgende foto">' + svg('<path d="M9 18l6-6-6-6"/>') + "</button>" +
      '<button type="button" class="lb-btn lb-close" aria-label="Sluiten">' + svg('<path d="M6 6l12 12M18 6L6 18"/>') + "</button>";
    document.body.appendChild(lb);
    var lbImg = lb.querySelector("img"), lbCount = lb.querySelector(".lb-count");
    var at = 0, lastWheel = 0, touchX = null;
    var show = function (i) {
      at = (i + galleryLinks.length) % galleryLinks.length;
      var link = galleryLinks[at], thumb = link.querySelector("img");
      lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
      /* Groot de foto tonen die er nu echt staat: op de telefoon of iPad kan dat een eigen foto zijn (<source>). */
      var big = link.getAttribute("href");
      var srcs = link.querySelectorAll("picture source");
      for (var s = 0; s < srcs.length; s++) {
        var media = srcs[s].getAttribute("media");
        if (!media || window.matchMedia(media).matches) {
          var set = (srcs[s].getAttribute("srcset") || "").split(",");
          var last = set[set.length - 1].trim().split(/\s+/)[0];
          if (last) big = last;
          break;
        }
      }
      lbImg.src = big;
      lbImg.alt = thumb ? thumb.alt : "";
      lbCount.textContent = "Foto " + (at + 1) + " van " + galleryLinks.length;
    };
    var openLb = function (i) {
      show(i);
      document.documentElement.classList.add("lb-open");
      lb.showModal();
    };
    lb.addEventListener("close", function () {
      document.documentElement.classList.remove("lb-open");
      var back = galleryLinks[at];
      if (back) back.focus({ preventScroll: true });
    });
    galleryLinks.forEach(function (link, i) {
      link.addEventListener("click", function (e) { e.preventDefault(); openLb(i); });
    });
    lb.querySelector(".lb-prev").addEventListener("click", function () { show(at - 1); });
    lb.querySelector(".lb-next").addEventListener("click", function () { show(at + 1); });
    lb.querySelector(".lb-close").addEventListener("click", function () { lb.close(); });
    lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
    });
    lb.addEventListener("wheel", function (e) {
      e.preventDefault();
      var now = Date.now();
      if (now - lastWheel < 450 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 8) return;
      lastWheel = now;
      show(at + ((e.deltaY || e.deltaX) > 0 ? 1 : -1));
    }, { passive: false });
    lb.addEventListener("touchstart", function (e) { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (touchX === null || e.touches.length) { touchX = null; return; }
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 45) show(at + (dx < 0 ? 1 : -1));
      touchX = null;
    }, { passive: true });
  }

  /* ---------- Stappen: één voor één binnen, daarna rondlopende markering ---------- */
  document.querySelectorAll(".steps.journey").forEach(function (list) {
    var steps = list.querySelectorAll("li");
    if (calm || !("IntersectionObserver" in window) || !steps.length) return;
    list.classList.add("is-waiting");
    var cur = -1, loop = null;
    var tick = function () {
      if (document.hidden) return;
      if (cur >= 0) steps[cur].classList.remove("is-current");
      cur = (cur + 1) % steps.length;
      steps[cur].classList.add("is-current");
    };
    /* Pas starten als de stappen echt in beeld zijn gescrold (bovenkant voorbij een derde van het scherm) */
    var stepIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          list.classList.remove("is-waiting");
          stepIo.disconnect();
          if (!loop) window.setTimeout(function () { tick(); loop = window.setInterval(tick, 1700); }, steps.length * 180 + 500);
        }
      });
    }, { rootMargin: "0px 0px -35% 0px", threshold: 0 });
    stepIo.observe(list);
  });

  /* ---------- Instagram: echte posts uit een feed (bijv. behold.so) ---------- */
  document.querySelectorAll(".marquee[data-feed]").forEach(function (box) {
    var url = box.getAttribute("data-feed");
    if (!url || !window.fetch) return;
    fetch(url).then(function (r) { return r.json(); }).then(function (data) {
      var posts = Array.isArray(data) ? data : (data.posts || data.data || []);
      posts = posts.filter(function (p) { return p && (p.permalink || p.link); }).slice(0, 14);
      if (posts.length < 4) return;
      var esc = function (t) { return String(t || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
      var tile = function (p, hidden) {
        var img = (p.sizes && p.sizes.medium && p.sizes.medium.mediaUrl) || (p.mediaType === "VIDEO" ? p.thumbnailUrl : p.mediaUrl) || p.thumbnailUrl || p.media_url || p.thumbnail_url;
        var cap = (p.prunedCaption || p.caption || "Instagram-post van Pootografie").split("\n")[0].slice(0, 120);
        return '<a href="' + esc(p.permalink || p.link) + '" rel="noopener"' + (hidden ? ' tabindex="-1" aria-hidden="true"' : "") + '>' +
          '<img src="' + esc(img) + '" alt="' + esc(cap) + '" loading="lazy" referrerpolicy="no-referrer"></a>';
      };
      var html = posts.map(function (p) { return tile(p, false); }).join("") + posts.map(function (p) { return tile(p, true); }).join("");
      box.querySelector(".marquee-track").innerHTML = html;
    }).catch(function () { /* geen feed bereikbaar: de foto's uit de map blijven staan */ });
  });

  /* ---------- Delen (Het project) ---------- */
  document.querySelectorAll("[data-share]").forEach(function (btn) {
    var status = btn.closest(".help-card") && btn.closest(".help-card").querySelector(".share-status");
    var url = "https://pootografie.nl/het-project.html";
    var text = "Ken je het project van Pootografie al? Ieder weekend fotografeert Joah honden op straat en geeft de eigenaar een foto van zijn hond. Lees hier waarom:";
    btn.addEventListener("click", function () {
      if (navigator.share) {
        navigator.share({ title: "Het project | Pootografie", text: text, url: url }).catch(function () {});
        return;
      }
      var msg = btn.getAttribute("data-share-msg") || "De link is gekopieerd. Plak hem waar je maar wilt. Dank je wel!";
      var done = function () { if (status) status.textContent = msg; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { if (status) status.textContent = url; });
      else if (status) status.textContent = url;
    });
  });

  /* ---------- Aanvraagformulier ---------- */
  var form = document.getElementById("aanvraagformulier");
  if (!form) return;

  var EMAIL = "contact@pootografie.nl";
  var status = document.getElementById("form-status");

  function setStatus(text, type) {
    status.textContent = text;
    status.className = "form-status " + (type || "");
  }

  function chosen() {
    var r = form.querySelector('input[name="onderwerp"]:checked');
    return r ? r.value : "";
  }

  function labelFor(value) {
    var input = form.querySelector('input[name="onderwerp"][value="' + value + '"]');
    return input ? input.getAttribute("data-label") : value;
  }

  /* Secties tonen/verbergen; verborgen velden zijn niet verplicht en worden niet verstuurd */
  function updateSections() {
    var value = chosen();
    form.querySelectorAll("[data-show-for]").forEach(function (section) {
      var show = value !== "" && section.getAttribute("data-show-for").split(" ").indexOf(value) !== -1;
      section.hidden = !show;
      section.querySelectorAll("input, select, textarea").forEach(function (field) {
        field.disabled = !show;
      });
    });
  }

  var params = new URLSearchParams(window.location.search);
  var preset = (params.get("onderwerp") || "").replace(/[^a-z-]/g, "");
  if (preset) {
    var radio = form.querySelector('input[name="onderwerp"][value="' + preset + '"]');
    if (radio) radio.checked = true;
  }
  form.querySelectorAll('input[name="onderwerp"]').forEach(function (r) {
    r.addEventListener("change", updateSections);
  });
  updateSections();

  /* Adres: zoeken met suggesties en automatisch invullen (alleen Nederland, via de gratis PDOK-adresservice) */
  (function () {
    var API = "https://api.pdok.nl/bzk/locatieserver/search/v3_1/";
    var FL = "straatnaam,woonplaatsnaam,huisnummer,huisletter,huisnummertoevoeging,postcode,weergavenaam";
    var land = document.getElementById("land");
    var pc = document.getElementById("postcode");
    var nr = document.getElementById("huisnummer");
    var straat = document.getElementById("straat");
    var plaats = document.getElementById("plaats");
    var zoek = document.getElementById("adres_zoek");
    var list = document.getElementById("adres_suggesties");
    var note = document.getElementById("adres_status");
    var searchBox = form.querySelector("[data-nl-only]");
    if (!land || !pc || !nr || !straat || !plaats || !zoek || !list || !window.fetch) return;

    function isNL() { return land.value === "Nederland"; }
    function say(text, warn) { note.textContent = text; note.classList.toggle("is-warn", !!warn); }
    function fill(el, value) {
      if (!value || el.value === value) return;
      el.value = value;
      el.classList.add("is-filled");
    }
    function nicePc(p) { return String(p || "").replace(/^(\d{4})\s*([A-Za-z]{2})$/, "$1 $2").toUpperCase(); }
    function nrText(d) {
      return String(d.huisnummer || "") + (d.huisletter || "") + (d.huisnummertoevoeging ? "-" + d.huisnummertoevoeging : "");
    }
    function found(d, number) {
      say("Gevonden: " + d.straatnaam + " " + number + ", " + (d.postcode ? nicePc(d.postcode) + " " : "") + d.woonplaatsnaam + ". Klopt er iets niet? Pas het gerust aan.");
    }
    function getJSON(url) {
      return fetch(url).then(function (res) { return res.json(); }).then(function (json) {
        return (json && json.response && json.response.docs) || [];
      });
    }

    /* 1. Postcode + huisnummer ingevuld: straat en plaats invullen */
    var lastKey = "";
    function lookup() {
      if (!isNL()) return;
      var p = pc.value.toUpperCase().replace(/\s+/g, "");
      var m = nr.value.trim().match(/^(\d+)\s*-?\s*([A-Za-z0-9]*)$/);
      if (!/^\d{4}[A-Z]{2}$/.test(p) || !m) return;
      var extra = m[2].toUpperCase();
      var key = p + "|" + m[1] + "|" + extra;
      if (key === lastKey) return;
      lastKey = key;
      getJSON(API + "free?rows=20&fq=type:adres&fl=" + FL + "&q=" + encodeURIComponent("postcode:" + p + " AND huisnummer:" + m[1]))
        .then(function (docs) {
          if (key !== lastKey) return;
          if (!docs.length) {
            say("Ik kan dit adres niet vinden. Kijk je postcode en huisnummer nog even na, of vul straat en plaats zelf in.", true);
            return;
          }
          var best = docs.filter(function (d) {
            return ((d.huisletter || "") + (d.huisnummertoevoeging || "")).toUpperCase() === extra;
          })[0] || docs[0];
          fill(straat, best.straatnaam);
          fill(plaats, best.woonplaatsnaam);
          fill(pc, nicePc(p));
          found(best, nr.value.trim());
        })
        .catch(function () { lastKey = ""; });
    }
    var lookupTimer;
    function lookupSoon() { clearTimeout(lookupTimer); lookupTimer = setTimeout(lookup, 350); }
    pc.addEventListener("input", lookupSoon);
    nr.addEventListener("input", lookupSoon);
    pc.addEventListener("blur", function () { if (isNL() && /^\d{4}\s*[A-Za-z]{2}$/.test(pc.value.trim())) pc.value = nicePc(pc.value.trim()); });

    /* 2. Zoekveld met suggesties: kies je adres en alles wordt ingevuld */
    var items = [], active = -1, seq = 0, suggestTimer;
    function close() {
      list.hidden = true;
      zoek.setAttribute("aria-expanded", "false");
      zoek.removeAttribute("aria-activedescendant");
      active = -1;
    }
    function highlight(i) {
      var options = list.querySelectorAll('[role="option"]');
      if (!options.length) return;
      active = (i + options.length) % options.length;
      options.forEach(function (li, n) { li.setAttribute("aria-selected", n === active ? "true" : "false"); });
      zoek.setAttribute("aria-activedescendant", options[active].id);
      options[active].scrollIntoView({ block: "nearest" });
    }
    function choose(i) {
      var d = items[i];
      if (!d) return;
      zoek.value = d.weergavenaam;
      close();
      fill(straat, d.straatnaam);
      fill(plaats, d.woonplaatsnaam);
      fill(nr, nrText(d));
      if (d.postcode) fill(pc, nicePc(d.postcode));
      lastKey = "";
      found(d, nrText(d));
      if (!d.postcode) { say("Vul je postcode nog even in.", true); pc.focus(); }
    }
    function render(docs) {
      items = docs;
      list.innerHTML = "";
      if (!docs.length) {
        var empty = document.createElement("li");
        empty.className = "combo-empty";
        empty.textContent = "Geen adres gevonden. Vul het hieronder zelf in.";
        list.appendChild(empty);
      }
      docs.forEach(function (d, i) {
        var li = document.createElement("li");
        li.id = "adres-optie-" + i;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        li.textContent = d.weergavenaam;
        li.addEventListener("mousedown", function (e) { e.preventDefault(); choose(i); });
        list.appendChild(li);
      });
      list.hidden = false;
      zoek.setAttribute("aria-expanded", "true");
      active = -1;
    }
    zoek.addEventListener("input", function () {
      clearTimeout(suggestTimer);
      var q = zoek.value.trim();
      if (q.length < 3) { close(); return; }
      suggestTimer = setTimeout(function () {
        var mine = ++seq;
        getJSON(API + "suggest?rows=6&fq=type:adres&fl=" + FL + "&q=" + encodeURIComponent(q))
          .then(function (docs) { if (mine === seq && document.activeElement === zoek) render(docs); })
          .catch(close);
      }, 200);
    });
    zoek.addEventListener("keydown", function (e) {
      if (list.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); highlight(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); highlight(active - 1); }
      else if (e.key === "Enter") { e.preventDefault(); choose(active < 0 ? 0 : active); }
      else if (e.key === "Escape") { close(); }
    });
    zoek.addEventListener("blur", function () { setTimeout(close, 150); });

    /* Buiten Nederland: geen zoekveld, gewoon zelf invullen */
    function updateCountry() {
      if (searchBox) searchBox.hidden = !isNL();
      say("");
      lastKey = "";
      if (isNL()) lookupSoon();
    }
    land.addEventListener("change", updateCountry);
    updateCountry();
  })();

  /* Foto's kiezen: eigen Nederlandse knop in plaats van de knop van de browser */
  var fileInput = document.getElementById("fotos");
  var fileName = document.getElementById("fotos_naam");
  function t(key) { return form.getAttribute("data-t-" + key) || ""; }
  if (fileInput && fileName) {
    fileInput.addEventListener("change", function () {
      var n = fileInput.files.length;
      fileName.textContent = n === 0 ? t("geen") : n === 1 ? fileInput.files[0].name : t("meer").replace("{n}", n);
      if (n <= 3) clearError(fileInput);
      else showError(fileInput, t("fotos"));
    });
  }

  /* Meldingen bij velden */
  function holder(field) {
    return field.closest("fieldset, .full, .form-grid > div") || field.parentElement;
  }
  function showError(field, text) {
    var box = holder(field);
    box.classList.add("is-invalid");
    var msg = box.querySelector(".veld-fout");
    if (!msg) {
      msg = document.createElement("p");
      msg.className = "veld-fout";
      msg.id = (field.id || field.name) + "_fout";
      box.appendChild(msg);
    }
    msg.textContent = text;
    box.querySelectorAll("input, select, textarea").forEach(function (f) {
      f.setAttribute("aria-invalid", "true");
      f.setAttribute("aria-describedby", msg.id);
    });
  }
  function clearError(field) {
    var box = holder(field);
    box.classList.remove("is-invalid");
    var msg = box.querySelector(".veld-fout");
    if (msg) msg.remove();
    box.querySelectorAll("[aria-invalid]").forEach(function (f) {
      f.removeAttribute("aria-invalid");
      f.removeAttribute("aria-describedby");
    });
  }
  function messageFor(field) {
    if (field.type === "radio") return t("keuze");
    if (field.type === "checkbox") return t("akkoord");
    if (field.type === "email" && field.validity.typeMismatch) return t("email");
    return t("veld");
  }
  form.addEventListener("input", function (e) { if (e.target.validity && e.target.validity.valid && e.target !== fileInput) clearError(e.target); });
  form.addEventListener("change", function (e) { if (e.target.validity && e.target.validity.valid && e.target !== fileInput) clearError(e.target); });

  function check() {
    var bad = [];
    Array.prototype.forEach.call(form.elements, function (f) {
      if (f.disabled || !f.willValidate || f.validity.valid) return;
      if (f.type === "radio" && bad.some(function (b) { return b.name === f.name; })) return;
      bad.push(f);
      showError(f, messageFor(f));
    });
    if (fileInput && !fileInput.disabled && fileInput.files.length > 3) {
      bad.push(fileInput);
      showError(fileInput, t("fotos"));
    }
    return bad;
  }

  function goTo(el) {
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    holder(el).scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    try { el.focus({ preventScroll: true }); } catch (err) { el.focus(); }
  }

  /* Zonder formulierdienst: vooraf ingevulde e-mail */
  function openMail(data) {
    var lines = [];
    data.forEach(function (value, key) {
      if (["subject", "botcheck", "onderwerp_naam"].indexOf(key) !== -1) return;
      if (value instanceof File) return;
      var field = form.querySelector('[name="' + key + '"]');
      var label = field && field.labels && field.labels[0] ? field.labels[0].textContent.replace(/\s+/g, " ").trim() : key;
      if (key === "onderwerp") value = labelFor(value);
      lines.push(label + ": " + value);
    });
    var hasFiles = fileInput && !fileInput.disabled && fileInput.files.length > 0;
    if (hasFiles) lines.push("\n(Ik voeg de foto's van mijn hond als bijlage toe aan deze e-mail.)");
    var subject = "Aanvraag via de website: " + labelFor(chosen());
    window.location.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
    setStatus("Je mailprogramma wordt geopend met je aanvraag. " + (hasFiles ? "Voeg je foto's als bijlage toe en verstuur" : "Verstuur") + " de e-mail om je aanvraag af te ronden. Lukt dat niet? Mail dan naar " + EMAIL + ".", "ok");
  }

  function done() {
    var klaar = document.getElementById("form-klaar");
    var titel = document.getElementById("form-klaar-titel");
    var naam = (document.getElementById("voornaam").value || "").trim();
    var tekst = titel.getAttribute("data-titel");
    titel.textContent = naam ? tekst.replace("{voornaam}", naam) : tekst.replace(" {voornaam}", "").replace("{voornaam}", "");
    form.hidden = true;
    klaar.hidden = false;
    goTo(klaar);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var bad = check();
    if (bad.length) {
      setStatus(t("samen"), "error");
      goTo(bad[0]);
      return;
    }
    setStatus("");
    var data = new FormData(form);
    if (data.get("botcheck")) return;
    data.set("onderwerp_naam", labelFor(chosen()));
    data.set("subject", "Nieuwe aanvraag: " + labelFor(chosen()));

    var endpoint = form.getAttribute("data-endpoint");
    if (!endpoint) {
      openMail(data);
      return;
    }

    var button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    setStatus(t("bezig"));

    fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("Versturen mislukt");
        done();
      })
      .catch(function () {
        button.disabled = false;
        setStatus(t("mislukt"), "error");
      });
  });
})();

/* Veelgestelde vragen: na vraag 5 inklappen, knop toont de rest */
(function () {
  var btn = document.querySelector(".faq-toggle");
  if (!btn) return;
  var faq = btn.closest(".faq");
  var more = btn.textContent;
  var less = btn.getAttribute("data-less") || "Minder vragen";
  function set(open) {
    faq.classList.toggle("is-collapsed", !open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.textContent = open ? less : more;
  }
  faq.classList.add("has-toggle");
  var hashTarget = function () {
    var id; try { id = decodeURIComponent(location.hash.slice(1)); } catch (err) { return null; }
    var t = id && document.getElementById(id);
    return (t && faq.contains(t) && t.classList.contains("faq-more")) ? t : null;
  };
  var t0 = hashTarget();
  set(!!t0);
  if (t0) window.requestAnimationFrame(function () { t0.scrollIntoView(); });
  window.addEventListener("hashchange", function () { var t = hashTarget(); if (t) { set(true); t.scrollIntoView(); } });
  btn.addEventListener("click", function () {
    var open = faq.classList.contains("is-collapsed");
    set(open);
    if (open) {
      var first = faq.querySelector(".faq-more summary");
      if (first) first.focus();
    } else {
      btn.scrollIntoView({ block: "center" });
    }
  });
})();
