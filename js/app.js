(() => {
  "use strict";
  const STUDIO = "STUDIO";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => x * x * (3 - 2 * x);
  const DPR = Math.min(window.devicePixelRatio || 1, 3);
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  $$("[data-name]").forEach((e) => e.textContent = STUDIO);
  const pickSize = (img) => {
    const m = (img.getAttribute("src") || "").match(/^(media\/img\/[\w]+)-(s|l|xl)\.webp$/);
    if (!m) return;
    const need = Math.max(img.clientWidth || innerWidth, (img.clientHeight || 0) * 16 / 9) * DPR;
    const tag = need > 1700 ? "xl" : need < 760 ? "s" : "l";
    if (tag !== m[2]) img.src = `${m[1]}-${tag}.webp`;
  };
  const sizeAll = () => $$("img").forEach(pickSize);
  const hd = $("#hd"), hero = $("#hero");
  const navLinks = $$(".nav a");
  const secs = navLinks.map((a) => $(a.getAttribute("href")));
  const onScrollHeader = () => {
    const y = scrollY;
    hd.classList.toggle("solid", y > hero.offsetTop + hero.offsetHeight - innerHeight * 1.02);
    let cur2 = -1;
    secs.forEach((s, i) => {
      if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur2 = i;
    });
    navLinks.forEach((a, i) => a.classList.toggle("on", i === cur2 && y > hero.offsetHeight - innerHeight));
  };
  const menuBtn = $("#menuBtn"), menu = $("#menu");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menu.setAttribute("aria-hidden", !open);
    $(".lbl", menuBtn).textContent = open ? "CLOSE" : "MENU";
    document.documentElement.style.overflow = open ? "hidden" : "";
  };
  menuBtn.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  $$(".menu-links a").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    setMenu(false);
    const t = $(a.getAttribute("href"));
    requestAnimationFrame(() => scrollTo({ top: a.getAttribute("href") === "#top" ? 0 : t.offsetTop, behavior: "smooth" }));
    history.replaceState(null, "", a.getAttribute("href"));
  }));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setMenu(false);
      closeModal();
    }
  });
  const stage = $("#stage"), cv = $("#rise"), cx = cv.getContext("2d");
  const h01 = $("#h01"), h02 = $("#h02"), h05 = $("#h05");
  const c1 = $("#c1"), c2 = $("#c2"), c3 = $("#c3"), tip = $("#tip"), cue = $("#cue"), bar = $("#hbar");
  const N = 60, FTAG = innerWidth * DPR > 1300 ? "l" : "s";
  const frames = new Array(N).fill(null);
  const big = innerWidth * DPR > 1700 ? "xl" : innerWidth * DPR < 760 ? "s" : "l";
  h02.src = `media/img/02-${big}.webp`;
  h05.src = `media/img/05-${big}.webp`;
  if (big !== "l") {
    const i = new Image();
    i.onload = () => h01.src = i.src;
    i.src = `media/img/01-${big}.webp`;
  }
  const order = [];
  const seen = new Set();
  const push = (i) => {
    if (!seen.has(i)) {
      seen.add(i);
      order.push(i);
    }
  };
  push(0);
  push(N - 1);
  for (let step = N / 2; step >= 1; step = Math.floor(step / 2)) for (let i = 0; i < N; i += step) push(Math.round(i));
  for (let i = 0; i < N; i++) push(i);
  let loading = 0, oi = 0;
  const pump = () => {
    while (loading < 4 && oi < order.length) {
      const i = order[oi++];
      loading++;
      const im = new Image();
      im.decoding = "async";
      im.onload = () => {
        frames[i] = im;
        loading--;
        dirty = true;
        pump();
      };
      im.onerror = () => {
        loading--;
        pump();
      };
      im.src = `media/rise/${FTAG}/${String(i + 1).padStart(3, "0")}.webp`;
    }
  };
  const nearest = (f) => {
    for (let d = 0; d < N; d++) {
      if (frames[f - d]) return f - d;
      if (frames[f + d]) return f + d;
    }
    return -1;
  };
  const sizeCanvas = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    cv.width = Math.round(w * Math.min(DPR, 2));
    cv.height = Math.round(h * Math.min(DPR, 2));
    pc.width = Math.round(w * DPR);
    pc.height = Math.round(h * DPR);
    dirty = true;
  };
  const cover = (im) => {
    const s = Math.max(cv.width / im.width, cv.height / im.height);
    const w = im.width * s, h = im.height * s;
    return [Math.round((cv.width - w) / 2), Math.round((cv.height - h) / 2), Math.round(w), Math.round(h)];
  };
  let dirty = true, lastT = -1;
  const heroT = () => document.body.classList.contains("filming") ? 0 : clamp((scrollY - hero.offsetTop) / (hero.offsetHeight - innerHeight));
  const render = () => {
    const t = heroT();
    if (!dirty && t === lastT) return;
    dirty = false;
    lastT = t;
    const p = clamp(t / 0.6), fpos = p * (N - 1), f0 = Math.floor(fpos), fr = fpos - f0;
    const a = nearest(f0), b = nearest(Math.min(N - 1, f0 + 1));
    if (a >= 0) {
      cx.globalAlpha = 1;
      cx.drawImage(frames[a], ...cover(frames[a]));
      if (b >= 0 && b !== a && fr > 0.02) {
        cx.globalAlpha = fr;
        cx.drawImage(frames[b], ...cover(frames[b]));
        cx.globalAlpha = 1;
      }
      cv.style.opacity = 1;
    }
    h01.style.opacity = a >= 0 ? 1 - ramp(p, 5e-3, 0.05) : 1;
    const o2 = ramp(t, 0.58, 0.63);
    const d = ease(ramp(t, 0.66, 1));
    h02.style.opacity = o2 * (1 - ramp(t, 0.77, 0.81));
    h02.style.transform = `scale(${1 + d * 0.9})`;
    h05.style.opacity = ramp(t, 0.76, 0.81);
    h05.style.transform = `scale(${1.28 - 0.28 * ease(ramp(t, 0.74, 1))})`;
    c1.style.opacity = 1 - ramp(t, 0.1, 0.18);
    c1.style.transform = `translateY(${-ramp(t, 0.1, 0.18) * 30}px)`;
    const o2c = ramp(t, 0.24, 0.3) * (1 - ramp(t, 0.52, 0.58));
    c2.style.opacity = o2c;
    c2.style.transform = `translateY(${(1 - ramp(t, 0.24, 0.3)) * 30}px)`;
    c3.style.opacity = ramp(t, 0.84, 0.92);
    c3.style.transform = `translateY(${(1 - ramp(t, 0.84, 0.92)) * 30}px)`;
    c3.style.pointerEvents = t > 0.88 ? "auto" : "none";
    tip.style.opacity = 1 - ramp(t, 0.55, 0.62);
    cue.style.opacity = 1 - ramp(t, 0.01, 0.05);
    bar.style.transform = `scaleX(${t})`;
  };
  h02.style.transformOrigin = "50% 58%";
  h05.style.transformOrigin = "50% 70%";
  const film = $("#film"), fv = $("#fv"), fbar = $("#fbar"), flogo = $("#flogo"), replay = $("#replay");
  const FLOGO_AT = 2.6;
  let filmOn = false;
  const endFilm = () => {
    if (!filmOn) return;
    filmOn = false;
    document.body.classList.remove("filming");
    document.body.classList.add("film-done");
    fv.pause();
    replay.hidden = false;
    try {
      sessionStorage.setItem("filmSeen", "1");
    } catch (e) {
    }
    scrollTo(0, 0);
    req();
  };
  const startFilm = () => {
    filmOn = true;
    flogo.classList.remove("on");
    fbar.style.transform = "scaleX(0)";
    document.body.classList.add("filming");
    document.body.classList.remove("film-done");
    replay.hidden = true;
    scrollTo(0, 0);
    const go = () => {
      fv.currentTime = 0;
      const p = fv.play();
      film.classList.add("playing");
      if (p && p.catch) p.catch(() => endFilm());
    };
    if (fv.readyState >= 3) go();
    else fv.addEventListener("canplaythrough", go, { once: true });
  };
  fv.src = `${fv.dataset.src}-${innerWidth * DPR > 1300 ? "l" : "s"}.mp4`;
  fv.poster = "media/vid/film-poster.webp";
  fv.load();
  fv.addEventListener("timeupdate", () => {
    if (!(fv.duration > 0)) return;
    fbar.style.transform = `scaleX(${fv.currentTime / fv.duration})`;
    flogo.classList.toggle("on", fv.duration - fv.currentTime < FLOGO_AT);
  });
  fv.addEventListener("ended", () => setTimeout(endFilm, 900));
  fv.addEventListener("error", () => endFilm());
  $("#fskip").addEventListener("click", endFilm);
  replay.addEventListener("click", startFilm);
  addEventListener("keydown", (e) => {
    if (filmOn && (e.key === "Escape" || e.key === " ")) {
      e.preventDefault();
      endFilm();
    }
  });
  let filmSeen = false;
  try {
    filmSeen = sessionStorage.getItem("filmSeen") === "1";
  } catch (e) {
  }
  if (filmSeen) {
    document.body.classList.add("film-done");
    replay.hidden = false;
  } else startFilm();
  const pc = $("#pencil"), px = pc.getContext("2d");
  let strokes = [], marks = [], penAwake = false, lastPt = null;
  const PLOTS = [
    ["Plot 07", "Courtyard housing", "5 floors \xB7 8,200 m\xB2"],
    ["Plot 14", "Riverside block", "6 floors \xB7 12,400 m\xB2"],
    ["Plot 21", "School & park", "3 floors \xB7 6,900 m\xB2"],
    ["Plot 03", "Market square", "Open space \xB7 4,100 m\xB2"],
    ["Plot 18", "Office tower", "22 floors \xB7 31,000 m\xB2"],
    ["Plot 11", "Library", "4 floors \xB7 5,600 m\xB2"]
  ];
  let plotN = 0;
  const card = $("#plotcard");
  const wakePen = () => {
    if (!penAwake) {
      penAwake = true;
      requestAnimationFrame(penLoop);
    }
  };
  const penLoop = (now) => {
    px.clearRect(0, 0, pc.width, pc.height);
    px.lineCap = "round";
    px.lineJoin = "round";
    px.strokeStyle = "#d7261e";
    strokes = strokes.filter((s) => now - s.t < 2600);
    for (const s of strokes) {
      const age = (now - s.t) / 2600;
      px.globalAlpha = 1 - age * age;
      px.lineWidth = 2.2 * DPR;
      px.beginPath();
      px.moveTo(s.a[0] * DPR, s.a[1] * DPR);
      px.lineTo(s.b[0] * DPR, s.b[1] * DPR);
      px.stroke();
    }
    marks = marks.filter((m) => now - m.t < 4200);
    for (const m of marks) {
      const age = now - m.t, grow = ease(clamp(age / 650)), fade = 1 - ramp(age, 3400, 4200);
      px.globalAlpha = fade;
      px.lineWidth = 3 * DPR;
      px.beginPath();
      px.ellipse(m.x * DPR, m.y * DPR, m.r * DPR, m.r * 0.52 * DPR, -0.06, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2.08 * grow);
      px.stroke();
    }
    px.globalAlpha = 1;
    if (!marks.length && card.classList.contains("on")) card.classList.remove("on");
    if (strokes.length || marks.length) requestAnimationFrame(penLoop);
    else {
      penAwake = false;
      px.clearRect(0, 0, pc.width, pc.height);
    }
  };
  const local = (e) => {
    const r = stage.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || heroT() > 0.62) {
      lastPt = null;
      return;
    }
    const p = local(e);
    if (lastPt && Math.hypot(p[0] - lastPt[0], p[1] - lastPt[1]) < 80) strokes.push({ a: lastPt, b: p, t: performance.now() });
    lastPt = p;
    wakePen();
  });
  stage.addEventListener("pointerleave", () => lastPt = null);
  stage.addEventListener("click", (e) => {
    if (e.target.closest("a,button") || heroT() > 0.62) return;
    const [x, y] = local(e);
    marks.push({ x, y, r: Math.min(90, stage.clientWidth * 0.06), t: performance.now() });
    wakePen();
    const d = PLOTS[plotN++ % PLOTS.length];
    $(".k", card).textContent = d[0];
    $("b", card).textContent = d[1];
    $(".r", card).textContent = d[2];
    const cw = 240, left = clamp(x + 70, 16, stage.clientWidth - cw - 16), top = clamp(y - 60, 90, stage.clientHeight - 150);
    card.style.left = left + "px";
    card.style.top = top + "px";
    card.hidden = false;
    card.classList.remove("on");
    void card.offsetWidth;
    card.classList.add("on");
  });
  if (!fine) $("#tip span").textContent = "Tap the plan to mark a plot";
  const cur = $("#cur");
  if (fine) {
    $$("#stage,#buildFig").forEach((el) => el.classList.add("draw"));
    let mx = -1, my = -1;
    const curCheck = () => {
      const el = mx < 0 ? null : document.elementFromPoint(mx, my);
      const over = el && el.closest(".draw") && !el.closest("a,button,.btn") && !document.body.classList.contains("menu-open");
      cur.classList.toggle("on", !!over && !(el.closest("#stage") && heroT() > 0.62));
    };
    addEventListener("pointermove", (e) => {
      mx = e.clientX;
      my = e.clientY;
      cur.style.transform = `translate(${mx}px,${my}px)`;
      curCheck();
    }, { passive: true });
    addEventListener("scroll", curCheck, { passive: true });
    document.addEventListener("pointerleave", () => {
      mx = -1;
      cur.classList.remove("on");
    });
  }
  const fig = $("#buildFig"), bcut = $("#bcut"), hot = $("#hot"), bBtn = $("#buildBtn");
  fetch("media/img/04-cut.json").then((r) => r.json()).then((c) => {
    Object.assign(bcut.style, { left: c.x + "%", top: c.y + "%", width: c.w + "%", height: c.h + "%" });
    Object.assign(hot.style, { left: c.hx + "%", top: c.hy + "%" });
  }).catch(() => {
  });
  const build = () => {
    const on = !fig.classList.contains("built");
    fig.classList.toggle("built", on);
    $("span", bBtn).textContent = on ? "Clear the plot" : "Build plot 14";
  };
  hot.addEventListener("click", build);
  bBtn.addEventListener("click", build);
  new IntersectionObserver((en, ob) => en.forEach((x) => {
    if (x.isIntersecting && x.intersectionRatio > 0.6) {
      setTimeout(() => {
        if (!fig.classList.contains("built")) build();
      }, 1400);
      ob.disconnect();
    }
  }), { threshold: [0.6] }).observe(fig);
  const pimgs = $$("#pfig img"), steps = $$(".plist li");
  const setStep = (i) => {
    pimgs.forEach((im, k) => im.classList.toggle("on", k === i));
    steps.forEach((s, k) => s.classList.toggle("on", k === i));
  };
  steps.forEach((s, i) => s.addEventListener("click", () => setStep(i)));
  const PROJ = [
    { m: "09", p: "L09", t: "Harbour Cultural Centre", c: "Cultural \xB7 Waterfront", y: "2024", a: "18,600 m\xB2", s: "Competition win", d: "A terraced public building on the old dock: three offset floors under one long roof that becomes a public square, stepping down to the water." },
    { m: "P2", p: "L2", t: "North Quarter Housing", c: "Residential", y: "2023", a: "412 homes", s: "Built", d: "Four courtyard blocks around a shared garden, with stepped roof terraces so every home gets sun and a view of green." },
    { m: "P3", p: "L3", t: "Riverside Campus", c: "Education", y: "2025", a: "46,000 m\xB2", s: "On site", d: "Five teaching buildings around one quad, linked by a covered walk that opens the campus to the river path." },
    { m: "P4", p: "L4", t: "Lantern Library", c: "Civic", y: "2022", a: "9,800 m\xB2", s: "Built", d: "A round library of stacked reading rings, set back floor by floor, standing in a circular plaza that gathers the neighbourhood." },
    { m: "P5", p: "L5", t: "Market Hall & Square", c: "Public", y: "2021", a: "7,200 m\xB2", s: "Built", d: "A row of vaulted roofs over an open market, with arcades on both sides and a paved square for the weekend stalls." },
    { m: "P6", p: "L6", t: "Terrace Hotel", c: "Hospitality", y: "2026", a: "120 rooms", s: "In design", d: "Long terraces that follow the contours of the hill, each floor a garden for the one above, with a pool cut into the lowest step." }
  ];
  const grid = $("#grid");
  grid.innerHTML = PROJ.map((p, i) => `<a class="card rv" href="#work" data-i="${i}">
    <div class="fr"><img class="md" src="media/img/${p.m}-l.webp" alt="${p.t}, white architectural model" loading="lazy"><img class="pl" src="media/img/${p.p}-l.webp" alt="${p.t}, site plan" loading="lazy"><span class="tag">Site plan</span></div>
    <div class="meta"><h3><span class="n">${String(i + 1).padStart(2, "0")}</span>${p.t}</h3><span>${p.c} \xB7 ${p.y}</span></div></a>`).join("");
  const modal = $("#modal"), mbody = $("#mbody");
  let mi = 0;
  const openModal = (i) => {
    mi = (i + PROJ.length) % PROJ.length;
    const p = PROJ[mi];
    mbody.innerHTML = `<div class="mhero"><img src="media/img/${p.m}-${big}.webp" alt="${p.t}, white architectural model"><div class="mtitle"><p class="eyebrow">${p.c} \xB7 ${p.y}</p><h2>${p.t}</h2></div></div>
      <div class="mgrid"><div><p class="lead" style="color:#fff">${p.d}</p><dl><div><dt>Area</dt><dd>${p.a}</dd></div><div><dt>Status</dt><dd>${p.s}</dd></div><div><dt>Year</dt><dd>${p.y}</dd></div><div><dt>Role</dt><dd>Plan &amp; design</dd></div></dl></div>
      <figure class="mplan"><img src="media/img/${p.p}-${big === "s" ? "l" : big}.webp" alt="${p.t}, site plan"></figure></div>
      <div class="mnav"><button data-d="-1">Previous \xB7 ${PROJ[(mi + PROJ.length - 1) % PROJ.length].t}</button><button data-d="1">Next \xB7 ${PROJ[(mi + 1) % PROJ.length].t}</button></div>`;
    modal.classList.add("on");
    modal.setAttribute("aria-hidden", false);
    modal.scrollTop = 0;
    document.documentElement.style.overflow = "hidden";
  };
  function closeModal() {
    if (!modal.classList.contains("on")) return;
    modal.classList.remove("on");
    modal.setAttribute("aria-hidden", true);
    document.documentElement.style.overflow = "";
  }
  grid.addEventListener("click", (e) => {
    const c = e.target.closest(".card");
    if (c) {
      e.preventDefault();
      openModal(+c.dataset.i);
    }
  });
  mbody.addEventListener("click", (e) => {
    const b = e.target.closest("[data-d]");
    if (b) openModal(mi + +b.dataset.d);
  });
  $("#mClose").addEventListener("click", closeModal);
  if (fine) $$(".card").forEach((c) => {
    const fr = $(".fr", c);
    c.addEventListener("pointermove", (e) => {
      const r = fr.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      fr.style.transform = `rotateY(${x * 4}deg) rotateX(${-y * 4}deg)`;
    });
    c.addEventListener("pointerleave", () => fr.style.transform = "");
  });
  const PL = [
    { k: "S1", t: "Waterfront District", d: "A new neighbourhood on an old port edge: perimeter blocks with courtyards, a crescent park and two avenues that meet at the water.", f: [["Area", "42 ha"], ["Homes", "3,100"], ["Year", "2024"]] },
    { k: "S2", t: "Campus Extension", d: "A green spine that ties new faculties, sports and parking into the existing university, walkable end to end in eight minutes.", f: [["Area", "28 ha"], ["Buildings", "14"], ["Year", "2023"]] },
    { k: "S3", t: "Old Town Regeneration", d: "Infill blocks that repair the medieval street pattern around the market square, with a new garden along the line of the old wall.", f: [["Area", "12 ha"], ["New blocks", "19"], ["Year", "2025"]] }
  ];
  const tabs = $("#tabs"), sa = $("#sa"), sb = $("#sb"), sbwrap = $("#sbwrap"), sline = $("#sline"), slider = $("#slider"), pinfo = $("#pinfo");
  tabs.innerHTML = PL.map((p, i) => `<button role="tab" data-i="${i}">${p.t}</button>`).join("");
  const ssize = innerWidth * DPR > 1700 ? "xl" : "l";
  const setPlan = (i) => {
    const p = PL[i];
    $$("button", tabs).forEach((b, k) => b.classList.toggle("on", k === i));
    sa.src = `media/img/${p.k}-${ssize}.webp`;
    sa.alt = `${p.t}, master-plan drawing`;
    sb.src = `media/img/${p.k}m-${ssize}.webp`;
    sb.alt = `${p.t}, the same plan as a white model`;
    pinfo.innerHTML = `<div><h3>${p.t}</h3><p>${p.d}</p></div><dl>${p.f.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`;
  };
  tabs.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) setPlan(+b.dataset.i);
  });
  let split = 0.5, dragging = false;
  const setSplit = (v) => {
    split = clamp(v, 0.02, 0.98);
    sbwrap.style.clipPath = `inset(0 0 0 ${split * 100}%)`;
    sline.style.left = split * 100 + "%";
  };
  const fromEv = (e) => {
    const r = slider.getBoundingClientRect();
    setSplit((e.clientX - r.left) / r.width);
  };
  slider.addEventListener("pointerdown", (e) => {
    dragging = true;
    slider.setPointerCapture(e.pointerId);
    fromEv(e);
  });
  slider.addEventListener("pointermove", (e) => {
    if (dragging) fromEv(e);
  });
  slider.addEventListener("pointerup", () => dragging = false);
  slider.addEventListener("pointercancel", () => dragging = false);
  $("#knob").addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") setSplit(split - 0.05);
    if (e.key === "ArrowRight") setSplit(split + 0.05);
  });
  setPlan(0);
  setSplit(0.5);
  const count = (el) => {
    const n = parseFloat(el.dataset.n), suf = el.dataset.s || "", dec = (el.dataset.n.split(".")[1] || "").length, t0 = performance.now();
    const step = (now) => {
      const k = ease(clamp((now - t0) / 1600));
      el.textContent = (n * k).toFixed(dec) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  new IntersectionObserver((en, ob) => en.forEach((x) => {
    if (x.isIntersecting) {
      $$("[data-n]", x.target).forEach(count);
      ob.unobserve(x.target);
    }
  }), { threshold: 0.35 }).observe($("#numbers"));
  const vtag = innerWidth * DPR > 1100 ? "l" : "s";
  $$("video[data-src]").forEach((v) => {
    let started = false;
    new IntersectionObserver((en) => en.forEach((x) => {
      if (x.isIntersecting) {
        if (!started) {
          started = true;
          v.src = `${v.dataset.src}-${vtag}.mp4`;
          v.preload = "auto";
          v.load();
        }
        v.play().catch(() => {
        });
      } else if (started) v.pause();
    }), { rootMargin: "40% 0px" }).observe(v);
  });
  $$("#slist li").forEach((li) => li.addEventListener("click", () => {
    if (!fine) li.classList.toggle("on");
  }));
  $("#form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const body = `Name: ${f.get("name")}
Email: ${f.get("email")}
Site: ${f.get("site")}

${f.get("msg")}`;
    location.href = `mailto:hello@example.com?subject=${encodeURIComponent("New project \u2014 " + (f.get("site") || f.get("name")))}&body=${encodeURIComponent(body)}`;
  });
  $$(".rv img, figure.rv img, .rv .fr").filter((im) => !im.closest(".bcut")).forEach((im) => {
    im.classList.add("rvimg");
    im.addEventListener("transitionend", (e) => {
      if (e.propertyName === "--rv" && im.classList.contains("in")) im.classList.add("done");
    });
  });
  const rvo = new IntersectionObserver((en) => en.forEach((x) => {
    if (!x.isIntersecting) return;
    const el = x.target;
    el.classList.add("in");
    $$(".rvimg", el).forEach((im) => im.classList.add("in"));
    if (el.classList.contains("rvimg")) el.classList.add("in");
    rvo.unobserve(el);
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
  $$(".rv").forEach((el, i) => {
    el.style.transitionDelay = (el.closest(".grid") ? i % 2 * 0.08 : 0) + "s";
    rvo.observe(el);
  });
  const pars = $$(".par");
  const parallax = () => pars.forEach((im) => {
    const r = im.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const k = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight + r.height);
    im.style.transform = `translate3d(0,${Math.round(k * r.height * 0.16)}px,0)`;
  });
  const stepFromScroll = () => {
    let best = 0, bd = 1e9;
    steps.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - innerHeight * 0.5);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    const box = $(".steps").getBoundingClientRect();
    if (box.top < innerHeight * 0.6 && box.bottom > 0 && !steps[best].classList.contains("on")) setStep(best);
  };
  let ticking = false;
  const frame = () => {
    ticking = false;
    render();
    parallax();
    onScrollHeader();
    stepFromScroll();
  };
  const req = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(frame);
    }
  };
  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", () => {
    sizeCanvas();
    sizeAll();
    req();
  });
  sizeCanvas();
  pump();
  sizeAll();
  const kick = setInterval(() => {
    if (dirty) req();
    if (oi >= order.length && !loading) clearInterval(kick);
  }, 120);
  req();
})();
