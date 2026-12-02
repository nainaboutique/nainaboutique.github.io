/**
 * Naina Boutique — Shared site behaviour
 * Extends the original demo's main.js with new functionality.
 * Original features preserved: theme, stitch, parallax, reveals,
 * count-up, rack tilt, testimonials, filter, contact form, curtain.
 */

const d = document.documentElement,
  $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)],
  fine = matchMedia("(pointer:fine)").matches,
  calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

d.classList.add("js");

/* ---- Theme: dark on a new visit, remembered while navigating this tab ---- */
const tt = $("#tt");
const setTheme = theme => {
  d.dataset.theme = theme;
  if (tt) {
    tt.setAttribute("aria-label", `Switch to ${theme === "dark" ? "light" : "dark"} theme`);
    tt.setAttribute("aria-pressed", theme === "light");
    tt.title = `Switch to ${theme === "dark" ? "light" : "dark"} theme`;
  }
};
try {
  const savedTheme = sessionStorage.getItem("nb-theme");
  setTheme(savedTheme === "light" ? "light" : "dark");
} catch (e) {
  setTheme("dark");
}
if (tt) tt.onclick = () => {
  const next = d.dataset.theme === "dark" ? "light" : "dark";
  setTheme(next);
  try { sessionStorage.setItem("nb-theme", next); } catch (e) {}
};

/* ---- Header scroll shadow + stitch + parallax ---- */
const hdr = $("header");
const onScroll = () => {
  const p = scrollY / Math.max(1, d.scrollHeight - innerHeight);
  d.style.setProperty("--p", p);

  if (hdr) hdr.classList.toggle("scrolled", scrollY > 60);

  // back-to-top
  const btt = $("#btt");
  if (btt) btt.classList.toggle("show", scrollY > 400);

  if (calm) return;
  $$("[data-par]").forEach(el => {
    const r = el.parentElement.getBoundingClientRect();
    const y = (r.top + r.height / 2 - innerHeight / 2) * -0.08;
    el.style.setProperty("--py", Math.max(-40, Math.min(40, y)) + "px");
  });
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---- Mobile nav ---- */
(function () {
  const b = $(".mb"), m = $("#menu");
  if (!b || !m) return;
  const set = o => {
    m.classList.toggle("open", o);
    b.setAttribute("aria-expanded", o);
  };
  b.addEventListener("click", e => { e.stopPropagation(); set(!m.classList.contains("open")); });
  m.addEventListener("click", e => { if (e.target.closest("a")) set(false); });
  document.addEventListener("click", e => { if (!m.contains(e.target) && e.target !== b) set(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
})();

/* ---- Scroll reveals (preserved + improved) ---- */
const reveal = $$(".rv");
if (!("IntersectionObserver" in window) || calm) {
  reveal.forEach(el => el.classList.add("in"));
} else {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const siblings = [...(e.target.parentElement?.children || [])];
    const i = siblings.indexOf(e.target);
    setTimeout(() => e.target.classList.add("in"), (i % 6) * 110);
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -6% 0px" });
  reveal.forEach(el => io.observe(el));
}

/* ---- Count-up numbers (preserved) ---- */
$$("[data-to]").forEach(el => {
  const to = +el.dataset.to, dec = el.dataset.to.includes(".") ? 1 : 0;
  let t0 = null;
  const tick = t => {
    t0 = t0 || t;
    const k = Math.min(1, (t - t0) / 1400);
    el.textContent = (to * (1 - Math.pow(1 - k, 3))).toFixed(dec);
    if (k < 1) requestAnimationFrame(tick);
  };
  const cio = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      calm ? (el.textContent = to) : requestAnimationFrame(tick);
      cio.disconnect();
    }
  });
  cio.observe(el);
});

/* ---- Rack tilt + magnetic buttons (preserved) ---- */
const rack = $("#rack");
if (fine && !calm) {
  if (rack) addEventListener("pointermove", e => {
    const r = rack.getBoundingClientRect();
    const k = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 1.4)));
    rack.style.setProperty("--tilt", k * 14);
  });
  $$(".btn").forEach(b => {
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px,${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
    });
    b.addEventListener("pointerleave", () => (b.style.transform = ""));
  });
}

/* ---- Testimonial rotator (preserved + extended) ---- */
const qs = $$(".qs blockquote"), dots = $$(".dots button");
if (qs.length) {
  let qi = 0, timer;
  const show = i => {
    qi = (i + qs.length) % qs.length;
    qs.forEach((q, j) => q.classList.toggle("on", j === qi));
    dots.forEach((b, j) => b.setAttribute("aria-current", j === qi));
  };
  const run = () => { clearInterval(timer); if (!calm) timer = setInterval(() => show(qi + 1), 6500); };
  dots.forEach((b, j) => (b.onclick = () => { show(j); run(); }));
  const qsEl = $(".qs");
  if (qsEl) {
    qsEl.addEventListener("mouseenter", () => clearInterval(timer));
    qsEl.addEventListener("mouseleave", run);
  }
  show(0); run();
}

/* ---- Collection/product filter chips ---- */
$$(".chip").forEach(c => c.onclick = () => {
  $$(".chip").forEach(x => x.setAttribute("aria-pressed", x === c));
  $$(".pc[data-cat]").forEach(p => {
    const ok = c.dataset.f === "all" || p.dataset.cat === c.dataset.f;
    p.hidden = !ok;
    if (ok) { p.classList.remove("pop"); void p.offsetWidth; p.classList.add("pop"); }
  });
});

/* ---- Live product search ---- */
const searchInput = $("#prod-search");
if (searchInput) {
  searchInput.addEventListener("input", () => {
    const q = searchInput.value.toLowerCase().trim();
    $$(".pc[data-cat]").forEach(card => {
      const name = card.querySelector("h3")?.textContent.toLowerCase() || "";
      const desc = card.querySelector("p")?.textContent.toLowerCase() || "";
      card.hidden = q ? !name.includes(q) && !desc.includes(q) : false;
    });
  });
}

/* ---- Contact form → WhatsApp (preserved) ---- */
const f = $("#f");
if (f) f.onsubmit = e => {
  e.preventDefault();
  const name = ($("#nm")?.value || "").trim();
  const msg  = ($("#ms")?.value || "").trim();
  if (!name || !msg) return;
  const text = `Hi, I'm ${name}. ${msg}`;
  window.open("https://wa.me/919895763373?text=" + encodeURIComponent(text), "_blank", "noopener");
};

/* ---- Gallery lightbox ---- */
const lb = $("#lightbox");
const lbImg = $("#lb-img");
if (lb && lbImg) {
  $$(".gal-item").forEach(el => {
    el.addEventListener("click", () => {
      const src = el.dataset.full || el.querySelector("img")?.src;
      const alt = el.querySelector("img")?.alt || "";
      lbImg.src = src;
      lbImg.alt = alt;
      lb.classList.add("open");
      lb.focus();
    });
  });
  const closeLb = () => lb.classList.remove("open");
  lb.addEventListener("click", e => { if (e.target === lb) closeLb(); });
  $("#lb-close")?.addEventListener("click", closeLb);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && lb.classList.contains("open")) closeLb(); });
}

/* ---- Back to top ---- */
const bttBtn = $("#btt");
if (bttBtn) bttBtn.onclick = () => window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });

/* ---- Gold curtain page transitions (preserved) ---- */
$$("a[href]").forEach(a => a.addEventListener("click", e => {
  const h = a.getAttribute("href");
  if (calm || e.metaKey || e.ctrlKey || e.shiftKey || a.target || !/^[\w./%-]+\.html(\?.*)?$/.test(h)) return;
  e.preventDefault();
  $(".curtain")?.classList.add("go");
  setTimeout(() => (location.href = h), 500);
}));
addEventListener("pageshow", e => {
  if (e.persisted) $(".curtain")?.classList.remove("go");
});

/* ---- Announcement bar scroll pause on hover (auto-handled by CSS) ---- */

/* ---- Lazy image placeholder color ---- */
document.querySelectorAll("img[loading='lazy']").forEach(img => {
  img.addEventListener("error", () => {
    img.style.background = "var(--soft)";
    img.alt = img.alt || "Image unavailable";
  });
});
