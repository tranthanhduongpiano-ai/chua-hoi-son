"use strict";
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const copy = window.HOI_SON_TEXT, photos = window.HOI_SON_PHOTOS, eras = window.HOI_SON_ERAS, groups = window.HOI_SON_GROUPS, places = window.HOI_SON_PLACES;
  const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const requested = new URLSearchParams(location.search).get("lang");
  let language = ["vi", "en"].includes(requested) ? requested : read("hoi-son-language") === "en" ? "en" : "vi";
  const li = () => (language === "en" ? 1 : 0);
  const t = (key) => copy[key][li()];
  const icon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const fill = (img, p, sizes) => { img.srcset = `${p.nho} 800w, ${p.src} ${p.w}w`; img.sizes = sizes; img.src = p.nho; img.width = p.w; img.height = p.h; img.alt = p.title[language]; };

  /* ---- thông báo, chuyển động ---- */
  let toastTimer;
  function showToast(message) {
    $("#toast").textContent = message; $("#toast").classList.add("visible");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 3800);
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let motion = read("hoi-son-motion") === null ? !reduced.matches : read("hoi-son-motion") === "on";
  const motionToggle = $("#motionToggle");
  function applyMotion() {
    document.body.classList.toggle("motion-off", !motion);
    motionToggle.setAttribute("aria-pressed", String(motion));
    motionToggle.setAttribute("aria-label", t(motion ? "motionOn" : "motionOff"));
    motionToggle.title = t(motion ? "motionOn" : "motionOff");
    onScroll();
  }
  motionToggle.addEventListener("click", () => { motion = !motion; applyMotion(); save("hoi-son-motion", motion ? "on" : "off"); showToast(t(motion ? "motionToastOn" : "motionToastOff")); });
  reduced.addEventListener("change", () => { motion = !reduced.matches; applyMotion(); });

  /* ---- thanh điều hướng, vòm cửa 360 mở theo cuộn ---- */
  const header = $("#header"), nav = $("#navigation"), marker = $(".liquid-marker"), links = $$("a", nav), menu = $("#menuToggle"), gate = $("#vr360");
  let activeLink = null, pending = false;
  function placeMarker(link) {
    marker.style.opacity = link ? 1 : 0;
    if (link) { marker.style.width = link.offsetWidth + "px"; marker.style.transform = `translateX(${link.offsetLeft}px)`; }
    links.forEach((l) => l.classList.toggle("lit", l === link));
  }
  function closeMenu() { nav.classList.remove("open"); header.classList.remove("menu-open"); menu.setAttribute("aria-expanded", "false"); menu.setAttribute("aria-label", t("menuOpen")); }
  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("open"); header.classList.toggle("menu-open", open);
    menu.setAttribute("aria-expanded", String(open)); menu.setAttribute("aria-label", t(open ? "menuClose" : "menuOpen"));
  });
  links.forEach((link) => { link.addEventListener("click", closeMenu); link.addEventListener("pointerenter", () => placeMarker(link)); });
  nav.addEventListener("pointerleave", () => placeMarker(activeLink));
  document.addEventListener("click", (e) => { if (!header.contains(e.target)) closeMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { closeMenu(); menu.focus(); } });
  function syncScroll() {
    pending = false;
    header.classList.toggle("floating", scrollY > innerHeight * 0.6);
    activeLink = links.reduce((last, link) => ($(link.hash).getBoundingClientRect().top <= innerHeight * 0.4 ? link : last), null);
    if (activeLink === links.at(-1) && $("#visit").getBoundingClientRect().top <= innerHeight * 0.4) activeLink = null;
    links.forEach((link) => { if (link === activeLink) link.setAttribute("aria-current", "location"); else link.removeAttribute("aria-current"); });
    placeMarker(activeLink);
    const r = gate.getBoundingClientRect(), run = r.height - innerHeight;
    // 0: cửa vòm còn khép, 1: cảnh 360 tràn màn hình
    const p = !motion || run < 80 ? 1 : Math.min(1, Math.max(0, (-r.top - innerHeight * 0.05) / (run * 0.85)));
    gate.style.setProperty("--p", p.toFixed(4));
  }
  function onScroll() { if (!pending) { pending = true; requestAnimationFrame(syncScroll); } }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", () => { if (innerWidth > 1000) closeMenu(); onScroll(); });
  document.fonts?.ready.then(onScroll);

  /* ---- nút mở 360 gắn với ảnh ---- */
  function setTourButton(button, index, short) {
    const p = photos[index]; button.hidden = !p.tour;
    if (!p.tour) return;
    button.dataset.tourPhoto = index;
    button.innerHTML = `${icon("i-360")}<span>${t(short ? "seeTourShort" : "seeTour")}</span>`;
    button.setAttribute("aria-label", `${t("seeTour")}: ${p.title[language]}`);
  }

  /* ---- các mục dựng từ dữ liệu ---- */
  function buildEras() {
    $("#eras").replaceChildren(...eras.map((era) => {
      const row = el("li"), text = el("div");
      row.append(el("strong", "", era.nam[li()]), text);
      const h = el("h3"), p = el("p"); h.textContent = era[language].title; p.textContent = era[language].text; text.append(h, p);
      return row;
    }));
  }
  const strip = $("#strip");
  function buildStrip() {
    const at = strip.scrollLeft;
    strip.replaceChildren(...groups.grounds.map((index) => {
      const p = photos[index], fig = el("figure"), open = el("button", "strip-photo"), img = el("img"), cap = el("figcaption"), title = el("span"), tour = el("button", "link-360");
      fig.style.setProperty("--ty-le", p.w / p.h);
      img.loading = "lazy"; img.draggable = false; fill(img, p, "(max-width: 860px) 80vw, 50vw");
      open.append(img); open.setAttribute("aria-label", `${t("expand")}: ${p.title[language]}`); open.addEventListener("click", () => openPhoto(index, groups.grounds));
      title.textContent = p.title[language]; setTourButton(tour, index, true); cap.append(title, tour); fig.append(open, cap);
      return fig;
    }));
    strip.scrollLeft = at;
  }
  const stepStrip = (d) => strip.scrollBy({ left: d * Math.min(innerWidth * 0.7, 720), behavior: motion ? "smooth" : "auto" });
  $("#stripPrev").addEventListener("click", () => stepStrip(-1)); $("#stripNext").addEventListener("click", () => stepStrip(1));
  function syncStrip() { $("#stripPrev").disabled = strip.scrollLeft < 8; $("#stripNext").disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 8; }
  strip.addEventListener("scroll", syncStrip, { passive: true }); addEventListener("resize", syncStrip);

  let space = 0, spacePhoto = groups.spaces[0][0];
  function buildSpaces() {
    $("#spaceList").replaceChildren(...groups.spaces.map((_, i) => {
      const b = el("button", "architecture-item"), name = el("span", "space-title"), desc = el("span", "space-description");
      name.textContent = t("space" + i); desc.textContent = t(`space${i}Desc`); b.append(name, desc);
      b.setAttribute("aria-pressed", String(i === space)); b.addEventListener("click", () => { if (i !== space) { space = i; showSpacePhoto(groups.spaces[i][0]); buildThumbs(); $$(".architecture-item").forEach((x, k) => x.setAttribute("aria-pressed", String(k === i))); } });
      return b;
    }));
    buildThumbs(); showSpacePhoto(spacePhoto);
  }
  function buildThumbs() {
    $("#spaceThumbnails").replaceChildren(...groups.spaces[space].map((index) => {
      const b = el("button"), img = el("img"); img.src = photos[index].nho; img.alt = ""; img.loading = "lazy"; b.append(img);
      b.dataset.spacePhoto = index; b.setAttribute("aria-label", photos[index].title[language]); b.setAttribute("aria-pressed", String(index === spacePhoto));
      b.addEventListener("click", () => showSpacePhoto(index)); return b;
    }));
  }
  function showSpacePhoto(index) {
    const img = $("#spaceImage"), changed = index !== spacePhoto; spacePhoto = index;
    fill(img, photos[index], "(max-width: 1000px) 92vw, 56vw"); img.loading = "lazy";
    if (changed && motion) img.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 450, easing: "cubic-bezier(.16,1,.3,1)" });
    $("#spaceCaption").textContent = photos[index].title[language]; setTourButton($("#spaceTour"), index);
    $$("[data-space-photo]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.spacePhoto) === index)));
  }
  $("#expandSpace").addEventListener("click", () => openPhoto(spacePhoto, groups.spaces[space]));

  function buildHeritage() {
    $("#heritageList").replaceChildren(...groups.heritage.map((index, i) => {
      const art = el("article", "value"), fig = el("figure"), open = el("button", "value-photo"), img = el("img"), cap = el("figcaption"), title = el("span"), tour = el("button", "link-360"), body = el("div", "value-copy"), h = el("h3");
      img.loading = "lazy"; fill(img, photos[index], "(max-width: 860px) 92vw, 40vw");
      open.append(img); open.setAttribute("aria-label", `${t("expand")}: ${photos[index].title[language]}`); open.addEventListener("click", () => openPhoto(index, groups.heritage));
      title.textContent = photos[index].title[language]; setTourButton(tour, index, true); cap.append(title, tour); fig.append(open, cap);
      h.textContent = t("heritage" + i); body.append(h, ...t(`heritage${i}Desc`).split("\n\n").map((s) => { const p = el("p"); p.textContent = s; return p; }));
      art.append(fig, body); return art;
    }));
  }

  /* ---- phóng lớn ảnh ---- */
  const photoDialog = $("#photoDialog"); let photoIndex = 43, activePhotos = [43];
  function showPhoto(index) {
    photoIndex = index; const p = photos[index], img = $("#lightboxImage");
    fill(img, p, "100vw"); $("#photoTitle").textContent = p.title[language];
    $("#photoCount").textContent = `${activePhotos.indexOf(index) + 1} / ${activePhotos.length}`;
    $(".lightbox-move").hidden = activePhotos.length < 2; setTourButton($("#photoTour"), index, innerWidth < 860);
  }
  function openPhoto(index, group) { activePhotos = group; showPhoto(index); photoDialog.showModal(); }
  const stepPhoto = (d) => showPhoto(activePhotos[(activePhotos.indexOf(photoIndex) + d + activePhotos.length) % activePhotos.length]);
  $("#prevPhoto").addEventListener("click", () => stepPhoto(-1)); $("#nextPhoto").addEventListener("click", () => stepPhoto(1));
  $("#photoClose").addEventListener("click", () => photoDialog.close());
  $("[data-group=mot]").addEventListener("click", () => openPhoto(43, [43]));
  photoDialog.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") stepPhoto(-1); if (e.key === "ArrowRight") stepPhoto(1); });
  photoDialog.addEventListener("click", (e) => { if (e.target === photoDialog || e.target.classList.contains("lightbox-stage")) photoDialog.close(); });
  let touchX = null;
  photoDialog.addEventListener("touchstart", (e) => { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  photoDialog.addEventListener("touchend", (e) => { if (touchX === null) return; const d = e.changedTouches[0].clientX - touchX; touchX = null; if (Math.abs(d) > 50 && activePhotos.length > 1) stepPhoto(d > 0 ? -1 : 1); }, { passive: true });

  /* ---- cửa vòm: chọn nơi bắt đầu ---- */
  // place = nơi đang rê tới; -1 = chưa chọn, hiện ảnh lối đi (IMG_1245) và nút "Bước vào chùa" mở START.
  const START = 2;
  let place = -1, front = $("#gateA"), back = $("#gateB");
  const placeSrc = (i) => `assets/${i < 0 ? "vr360-loi-di" : "noi/" + places[i][0]}${innerWidth < 800 ? "-m" : ""}.webp`;
  function showPlace(i) {
    if (i === place && front.src) return;
    place = i; $$("#gateList button").forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
    const next = back; next.onload = () => { if (place !== i) return; next.classList.add("on"); front.classList.remove("on"); back = front; front = next; }; next.src = placeSrc(i);
  }
  // Máy có chuột: tải sẵn ảnh 8 nơi, từng ảnh một, để rê tới đâu hiện ngay tới đó.
  const ready = [];
  async function preloadPlaces() {
    if (!matchMedia("(hover: hover)").matches) return;
    for (let i = 0; i < places.length; i++) { const img = new Image(); img.src = placeSrc(i); ready.push(img); await img.decode().catch(() => {}); }
  }
  function buildPlaces() {
    $("#gateList").replaceChildren(...places.map((p, i) => {
      const item = el("li"), b = el("button"); b.innerHTML = `<span>${p[3 + li()]}</span>${icon("i-phai")}`; b.setAttribute("aria-current", String(i === place));
      b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") showPlace(i); }); b.addEventListener("focus", () => showPlace(i));
      b.addEventListener("click", () => { showPlace(i); enterPlace(i); }); item.append(b); return item;
    }));
  }
  const enterPlace = (i) => openTour(places[i][0], places[i][1] === null ? null : { yaw: places[i][1], pitch: places[i][2] });
  $("#gateEnter").addEventListener("click", () => enterPlace(place < 0 ? START : place));
  $("#gateList").addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") showPlace(-1); });

  /* ---- tour 360 (thư mục vr360) mở trong khung toàn màn hình ---- */
  const tourDialog = $("#tourDialog"), isPoint = (h) => /^#p\d{3}$/.test(h);
  let tourModule = null, tour = null, pushed = false, escInner = false, leaving = false;
  function loadTour() {
    if (!$("#tourCss")) { const link = el("link"); link.id = "tourCss"; link.rel = "stylesheet"; link.href = "vr360/tour.css"; document.head.prepend(link); }
    return (tourModule ||= import("./vr360/tour.js").catch((err) => { tourModule = null; throw err; }));
  }
  async function openTour(id, view) {
    if (photoDialog.open) photoDialog.close();
    if (!tourDialog.open) {
      pushed = !isPoint(location.hash);
      if (pushed) history.pushState(null, "", "#" + id);
      tourDialog.showModal(); document.documentElement.classList.add("tour-open");
    }
    $("#tourWait").hidden = false; $("#tourWait").textContent = t("tourWait");
    try {
      const { mountTour } = await loadTour();
      if (!tourDialog.open) return;
      if (tour) tour.go(id, view); else tour = mountTour($("#tourRoot"), { start: id, view, lang: language });
      $("#tourWait").hidden = true;
    } catch (err) { console.error(err); $("#tourWait").textContent = t("tourFail"); }
  }
  function shutTour() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    // đóng cửa sổ trước, gỡ khung 360 sau: gỡ có lỗi thì người xem vẫn về được trang
    tourDialog.close(); document.documentElement.classList.remove("tour-open", "mo-tour");
    const old = tour; tour = null;
    try { old?.destroy(); } catch (err) { console.error(err); $("#tourRoot").replaceChildren(); }
  }
  function leaveTour() {
    shutTour();
    if (pushed) { leaving = true; history.back(); } else history.replaceState(null, "", location.pathname + location.search);
    pushed = false;
  }
  $("#tourClose").addEventListener("click", leaveTour);
  tourDialog.addEventListener("cancel", (e) => { e.preventDefault(); if (!escInner) leaveTour(); });
  // Esc khi trong tour đang mở ảnh lớn, khung thông tin hay danh sách điểm: chỉ đóng lớp trên cùng, không thoát tour
  tourDialog.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const top = [".vr-light", ".vr-info", ".vr-list"].map((s) => $(s, tourDialog)).find((x) => x && !x.hidden);
    escInner = !!top; if (!top) return;
    e.preventDefault(); e.stopPropagation(); $('[data-act$="-close"]', top).click();
    setTimeout(() => { escInner = false; });
  }, true);
  addEventListener("popstate", () => {
    if (leaving) { leaving = false; if (isPoint(location.hash)) history.replaceState(null, "", location.pathname + location.search); return; } // vừa bấm “Về trang web”: không mở lại tour
    if (tourDialog.open && !isPoint(location.hash)) { pushed = false; shutTour(); } else if (!tourDialog.open && isPoint(location.hash)) openTour(location.hash.slice(1)); });
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-tour]"), b = e.target.closest("[data-tour-photo]");
    if (a) openTour(a.dataset.tour);
    if (b) { const [id, yaw, pitch] = photos[Number(b.dataset.tourPhoto)].tour; openTour(id, { yaw, pitch }); }
  });
  if ("IntersectionObserver" in window) new IntersectionObserver((entries, o) => { if (entries.some((e) => e.isIntersecting)) { o.disconnect(); showPlace(place); preloadPlaces(); loadTour().catch(() => {}); } }, { rootMargin: "900px" }).observe(gate);
  else showPlace(place);

  /* ---- ngôn ngữ ---- */
  function applyLanguage(next, persist) {
    language = next; document.documentElement.lang = next; document.title = t("pageTitle");
    $('meta[name="description"]').content = t("pageDescription");
    $$("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n); });
    $$("[data-i18n-aria-label]").forEach((e) => { e.setAttribute("aria-label", t(e.dataset.i18nAriaLabel)); });
    $$("[data-photo-alt]").forEach((e) => { e.alt = photos[Number(e.dataset.photoAlt)].title[language]; });
    $$("[data-photo-title]").forEach((e) => { e.textContent = photos[Number(e.dataset.photoTitle)].title[language]; });
    $$("[data-language]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.language === next)));
    setTourButton($(".story-photo .link-360"), 43, true);
    buildEras(); buildStrip(); buildSpaces(); buildHeritage(); buildPlaces(); applyMotion(); syncStrip(); closeMenu();
    if (persist) { save("hoi-son-language", next); const url = new URL(location.href); url.searchParams.set("lang", next); history.replaceState(null, "", url); }
  }
  $$("[data-language]").forEach((b) => b.addEventListener("click", () => applyLanguage(b.dataset.language, true)));
  applyLanguage(language);
  if (isPoint(location.hash)) openTour(location.hash.slice(1));

  /* ---- tiếng chuông mô phỏng, chỉ kêu khi bấm ---- */
  let audio, ringing = false;
  $("#bellButton").addEventListener("click", async () => {
    if (ringing) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return showToast(t("audioUnsupported"));
    try {
      audio ||= new Ctx(); await audio.resume(); ringing = true;
      const now = audio.currentTime, master = audio.createGain(); master.gain.value = 0.18; master.connect(audio.destination);
      [[220, 1, 5.8], [440.7, 0.4, 4], [604.5, 0.23, 3.2], [884, 0.12, 2.4], [1177, 0.05, 1.4]].forEach(([hz, volume, decay]) => {
        const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(volume, now + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
        o.connect(g); g.connect(master); o.start(now); o.stop(now + decay + 0.1);
      });
      showToast(t("bellToast")); setTimeout(() => { ringing = false; master.disconnect(); }, 6200);
    } catch { ringing = false; showToast(t("audioError")); }
  });
})();
