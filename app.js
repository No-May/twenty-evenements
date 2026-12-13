(() => {
  "use strict";
  const doc = document;
  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hasIO = "IntersectionObserver" in window;

  /* Année du pied de page */
  const yearEl = doc.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* En-tête : état au défilement + menu mobile */
  const header = doc.querySelector(".site-header");
  const toggle = doc.querySelector(".nav-toggle");
  const nav = doc.getElementById("main-nav");
  const fab = doc.querySelector(".fab-whatsapp");
  const setMenu = (open) => {
    if (!nav || !toggle) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    if (header) header.classList.toggle("menu-open", open);
  };
  if (toggle && nav) {
    toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
    nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
    doc.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
  }

  /* Filtres de la galerie */
  const filterButtons = doc.querySelectorAll(".filter-btn");
  const items = doc.querySelectorAll(".gallery-item");
  const applyFilter = (cat) => {
    filterButtons.forEach((b) => {
      const active = b.dataset.filter === cat;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    items.forEach((item) => {
      const show = cat === "all" || item.dataset.category === cat;
      item.classList.toggle("is-hidden", !show);
    });
    scheduleUpdate();
  };
  filterButtons.forEach((btn) => btn.addEventListener("click", () => applyFilter(btn.dataset.filter || "all")));
  doc.querySelectorAll("[data-filter-link]").forEach((link) => {
    link.addEventListener("click", () => applyFilter(link.dataset.filterLink || "all"));
  });

  /* Lightbox avec navigation */
  const dialog = doc.getElementById("lightbox");
  const dialogImg = doc.getElementById("lightbox-img");
  const dialogCap = doc.getElementById("lightbox-caption");
  let current = [];
  let index = 0;
  const showAt = (i) => {
    if (!current.length || !dialogImg || !dialogCap) return;
    index = (i + current.length) % current.length;
    const t = current[index];
    dialogImg.src = t.dataset.full || "";
    dialogImg.alt = t.dataset.caption || "";
    dialogCap.textContent = t.dataset.caption || "";
  };
  if (dialog && dialogImg && dialogCap) {
    const triggers = Array.from(doc.querySelectorAll(".gallery-trigger"));
    triggers.forEach((trigger) => {
      trigger.addEventListener("click", () => {
        current = triggers.filter((t) => !t.closest(".gallery-item").classList.contains("is-hidden"));
        showAt(current.indexOf(trigger));
        dialog.showModal();
      });
    });
    const closeBtn = dialog.querySelector(".lightbox-close");
    const prev = dialog.querySelector(".lightbox-prev");
    const next = dialog.querySelector(".lightbox-next");
    if (closeBtn) closeBtn.addEventListener("click", () => dialog.close());
    if (prev) prev.addEventListener("click", () => showAt(index - 1));
    if (next) next.addEventListener("click", () => showAt(index + 1));
    dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") showAt(index - 1);
      if (e.key === "ArrowRight") showAt(index + 1);
    });
  }

  /* Apparition au défilement (IntersectionObserver) */
  const revealEls = Array.from(doc.querySelectorAll("[data-reveal]"));
  if (hasIO && !reduceQuery.matches) {
    const revealIO = new IntersectionObserver((entries) => {
      let n = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        if (el.classList.contains("gallery-item")) el.style.transitionDelay = (n++ % 4) * 0.09 + "s";
        el.classList.add("is-visible");
        revealIO.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach((el) => revealIO.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* Parallaxe : images dans leur cadre + contenu du hero, via transform et requestAnimationFrame */
  const parallaxEls = Array.from(doc.querySelectorAll("[data-parallax]")).map((el) => ({
    el,
    frame: el.closest(".parallax-frame") || el.parentElement,
    strength: parseFloat(el.dataset.parallax) || 1,
    visible: false,
  }));
  const heroContent = doc.querySelector("[data-hero-content]");
  const hero = doc.getElementById("accueil");
  let ticking = false;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    const y = window.scrollY || window.pageYOffset;

    if (header) header.classList.toggle("is-scrolled", y > 24);
    if (fab) fab.classList.toggle("is-visible", y > vh * 0.6);

    if (reduceQuery.matches) return;
    const soft = window.innerWidth < 700 ? 0.7 : 1;
    parallaxEls.forEach((p) => {
      if (!p.visible) return;
      const r = p.frame.getBoundingClientRect();
      const progress = clamp((r.top + r.height / 2 - vh / 2) / (vh + r.height), -0.5, 0.5);
      const extra = r.height * 0.1;
      const ty = -progress * 2 * extra * p.strength * soft;
      p.el.style.transform = "translate3d(0," + ty.toFixed(1) + "px,0)";
    });

    if (heroContent && hero && y < vh * 1.2) {
      const t = clamp(y / (vh * 0.8), 0, 1);
      heroContent.style.transform = "translate3d(0," + (y * 0.18).toFixed(1) + "px,0)";
      heroContent.style.opacity = String(1 - t * 0.9);
    }
  };
  function scheduleUpdate() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
  }

  if (hasIO) {
    const pxIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const p = parallaxEls.find((x) => x.frame === entry.target);
        if (p) p.visible = entry.isIntersecting;
      });
      scheduleUpdate();
    }, { rootMargin: "120px 0px" });
    parallaxEls.forEach((p) => pxIO.observe(p.frame));
  } else {
    parallaxEls.forEach((p) => { p.visible = true; });
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  reduceQuery.addEventListener && reduceQuery.addEventListener("change", () => {
    if (reduceQuery.matches) {
      parallaxEls.forEach((p) => { p.el.style.transform = ""; });
      if (heroContent) { heroContent.style.transform = ""; heroContent.style.opacity = ""; }
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }
    scheduleUpdate();
  });
  scheduleUpdate();
})();
