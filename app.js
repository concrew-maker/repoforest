(() => {
  const BASE = "";
  const DATA = window.REPOSOOP_DATA || { cards: [] };
  const cards = DATA.cards;
  const CAT_ORDER = ["클로드 스킬", "AI 에이전트", "자동화", "영상·음성", "디자인·웹", "마케팅·SNS", "공부·글쓰기", "돈·투자", "개발 도구", "기타"];
  // 분류마다 책 천 색 (보라 계열은 쓰지 않음)
  const CLOTH = {
    "클로드 스킬": ["#2f5d46", "#3d6b4f", "#27503c", "#46705a"],
    "AI 에이전트": ["#7a2e2a", "#8b3a2c", "#6a2622", "#93452f"],
    "자동화": ["#24405f", "#2d4b6e", "#1d3550", "#365878"],
    "영상·음성": ["#8a5a1c", "#9a6a24", "#7a4c16", "#a3732e"],
    "디자인·웹": ["#2b6466", "#336f70", "#22585a", "#3b7a78"],
    "마케팅·SNS": ["#8c3f22", "#9a4a2a"],
    "공부·글쓰기": ["#5b5f2a", "#686c33"],
    "돈·투자": ["#3f4a3a", "#4b5844"],
    "개발 도구": ["#3a3631", "#46403a", "#2f2b27", "#524a40"],
    "기타": ["#5a4636", "#664f3d"],
  };
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const stars = (n) => (n == null ? "" : n >= 10000 ? `★ ${+(n / 10000).toFixed(1)}만` : `★ ${n.toLocaleString("ko-KR")}`);
  const ytId = (u) => (u || "").match(/shorts\/([\w-]+)/)?.[1];
  const src = (p) => (!p ? "" : /^https?:/.test(p) ? p : BASE + p);
  const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  for (const c of cards) {
    c._hay = [c.slug, c.name, c.ko_title, c.summary, c.description, c.tweet_title, ...(c.uses || []), ...(c.hashtags || []), ...(c.topics || []), ...(c.categories || [])].join(" ").toLowerCase();
    const cat = c.categories[0] || "기타";
    const pal = CLOTH[cat] || CLOTH["기타"];
    const h = hash(c.slug);
    c._color = pal[h % pal.length];
    c._h = 182 + (h % 46);                                         // 책 키 182~227
    const s = c.stars || 0;
    c._w = Math.round(38 + Math.min(26, Math.log10(s + 10) * 5.2));  // 별이 많을수록 두꺼운 책
  }
  const bySlug = new Map(cards.map((c) => [c.slug.toLowerCase(), c]));

  const state = { q: "", cat: "전체", onlyVideo: false };

  // ── 서가 안내 단추
  function renderCats() {
    const counts = { 전체: cards.length };
    for (const c of cards) for (const k of c.categories) counts[k] = (counts[k] || 0) + 1;
    const names = ["전체", ...CAT_ORDER.filter((k) => counts[k])];
    $("#cats").innerHTML = names.map((k) => `<button class="chip" type="button" aria-pressed="${k === state.cat}" data-cat="${esc(k)}">${esc(k)}<small>${counts[k]}</small></button>`).join("");
  }
  $("#cats").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    state.cat = b.dataset.cat;
    renderCats(); render();
    $("#store").scrollIntoView({ block: "start" });
  });

  // ── 표지 · 책등
  const cover = (c, big) => `
    <div class="cv" style="--c:${c._color}">
      ${c.youtube ? `<span class="ribbon" title="레포숲 영상 있음"></span>` : ""}
      <div class="cv-img">${c.thumb ? `<img src="${esc(src(c.thumb))}" alt="" ${big ? "" : 'loading="lazy"'}>` : ""}</div>
      <p class="cv-t" ${big ? 'id="r-title"' : ""}>${esc(c.ko_title || c.name)}</p>
      <p class="cv-n">${esc(c.owner)} / ${esc(c.name)}</p>
      <p class="cv-pub"><span>레포숲 서점</span><span>${c.stars ? stars(c.stars) : ""}</span></p>
    </div>`;
  const spine = (c) => {
    const cls = c._w >= 54 ? "wide" : c._w <= 42 ? "thin" : "";
    return `<div class="slot"><button class="spine ${cls}" type="button" data-slug="${esc(c.slug)}" style="--c:${c._color};--w:${c._w}px;--h:${c._h}px" aria-label="${esc((c.ko_title || c.name) + " — " + c.slug)}">
      <span class="sp-top">${esc(c.owner)}</span>
      <span class="sp-title">${esc(c.ko_title || c.name)}</span>
      <span class="sp-name">${esc(c.name)}</span>
      <span class="sp-foot">${c.stars ? `<span>${stars(c.stars).replace("★ ", "★")}</span>` : ""}${c.youtube ? `<span class="yt">▶</span>` : ""}</span>
    </button></div>`;
  };
  const faceOut = (c) => `<div class="slot"><button class="face-btn" type="button" data-slug="${esc(c.slug)}" aria-label="${esc((c.ko_title || c.name) + " — " + c.slug)}">${cover(c)}</button></div>`;
  const bay = (no, title, list, hint = "") => `
    <section class="bay">
      <header class="bay-sign"><span class="no">${no}</span><h2>${esc(title)}</h2><span class="cnt">${list.length}권</span>${hint ? `<span class="hint">${hint}</span>` : ""}</header>
      <div class="case"><div class="shelf">${list.map(spine).join("")}</div></div>
    </section>`;

  function render() {
    const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = cards.filter((c) =>
      (state.cat === "전체" || c.categories.includes(state.cat)) && (!state.onlyVideo || c.youtube) && words.every((w) => c._hay.includes(w)));
    const store = $("#store");
    let html = "";
    if (state.cat === "전체" && !words.length && !state.onlyVideo) {
      const fresh = list.slice(0, 12);
      html += `
        <section class="bay">
          <header class="bay-sign"><span class="no">NEW</span><h2>이번 주 새로 들어온 책</h2><span class="cnt">${fresh.length}권</span><span class="hint">표지를 누르면 책이 펼쳐져요</span></header>
          <div class="case new"><div class="face-row">${fresh.map(faceOut).join("")}</div></div>
        </section>`;
      let i = 1;
      for (const cat of CAT_ORDER) {
        const inCat = list.filter((c) => (c.categories[0] || "기타") === cat);
        if (inCat.length) html += bay(`${String.fromCharCode(64 + i++)}서가`, cat, inCat, i === 2 ? "책등에 마우스를 올리면 미리 보여요" : "");
      }
    } else if (list.length) {
      const title = words.length ? `"${state.q}" 찾은 책` : state.cat === "전체" ? "영상 있는 책" : state.cat;
      html = bay("서가", title, list);
    }
    store.innerHTML = html;
    $("#empty").hidden = list.length > 0;
    $("#count").textContent = `책 ${list.length}권`;
  }

  // ── 책등 미리 보기
  const peek = $("#peek");
  let peekT;
  function showPeek(btn) {
    const c = bySlug.get(btn.dataset.slug.toLowerCase());
    if (!c) return;
    peek.innerHTML = `${c.thumb ? `<img src="${esc(src(c.thumb))}" alt="">` : ""}<b>${esc(c.ko_title || c.name)}</b><small>${esc(c.slug)}${c.stars ? " · " + stars(c.stars) : ""}</small><span class="go">눌러서 책 펼치기 →</span>`;
    peek.hidden = false;
    const r = btn.getBoundingClientRect();
    const w = 250;
    let x = r.left + r.width / 2 - w / 2;
    x = Math.max(10, Math.min(innerWidth - w - 10, x));
    peek.style.left = x + "px";
    const ph = peek.offsetHeight;
    peek.style.top = (r.top - ph - 22 > 70 ? r.top - ph - 22 : r.bottom + 12) + "px";
    requestAnimationFrame(() => peek.classList.add("on"));
  }
  function hidePeek() { peek.classList.remove("on"); clearTimeout(peekT); peekT = setTimeout(() => { if (!peek.classList.contains("on")) peek.hidden = true; }, 180); }
  if (finePointer) {
    $("#store").addEventListener("pointerover", (e) => { const b = e.target.closest(".spine"); if (b) showPeek(b); });
    $("#store").addEventListener("pointerout", (e) => { const b = e.target.closest(".spine"); if (b && !b.contains(e.relatedTarget)) hidePeek(); });
  }
  addEventListener("scroll", hidePeek, { passive: true });

  $("#store").addEventListener("click", (e) => {
    const b = e.target.closest(".spine, .face-btn");
    if (!b) return;
    lastFrom = b;
    location.hash = `#/${b.dataset.slug}`;
  });

  // ── 책 펼치기
  const reader = $("#reader"), book = $(".book", reader), fly = $(".fly", reader);
  let lastFrom = null, openSlug = null, busy = false;

  function codeBox(text, cls = "") {
    return `<div class="code ${cls}"><code>${esc(text)}</code><button class="copy" type="button" data-copy="${esc(text)}">복사</button></div>`;
  }
  function tweetSec(c, n) {
    return `<div class="ch">
      <h3><i>${n}장</i>어떤 스킬인가요?</h3>
      ${c.tweet_body ? `<figure class="tweet">
        <blockquote class="${c.tweet_body.split("\n").length > 9 || c.tweet_body.length > 420 ? "folded" : ""}">${esc(c.tweet_body)}</blockquote>
        ${c.tweet_body.split("\n").length > 9 || c.tweet_body.length > 420 ? `<button class="more" type="button">전체 보기</button>` : ""}
        <figcaption>${c.tweet_author ? esc(c.tweet_author) + " · " : ""}${c.tweet_url ? `<a href="${esc(c.tweet_url)}" target="_blank" rel="noopener">원문 트윗 보기</a>` : "원문 트윗"}</figcaption>
      </figure>` : ""}
      ${c.summary ? `<p class="easy"><b>쉽게 말하면</b>${esc(c.summary)}</p>` : ""}
      ${c.description ? `<p class="en">깃허브 소개: ${esc(c.description)}</p>` : ""}
    </div>`;
  }
  function head(c) {
    return `<p class="pg-owner">${esc(c.owner)} /</p>
      <h2 class="pg-title">${esc(c.name)}</h2>
      <p class="pg-ko">${esc(c.ko_title || "")}</p>
      <div class="pg-tags">${c.categories.map((k) => `<span class="tag">${esc(k)}</span>`).join("")}${c.stars ? `<span class="tag">${stars(c.stars)}</span>` : ""}${c.language ? `<span class="tag">${esc(c.language)}</span>` : ""}</div>`;
  }
  function fill(c) {
    const id = ytId(c.youtube);
    const askText = `${c.github} 을 내 컴퓨터에 설치하고 실행 방법을 쉽게 알려 줘`;
    $(".front", reader).innerHTML = cover(c, true);
    $(".page-l", reader).innerHTML = `
      ${head(c)}
      ${c.thumb ? `<div class="pg-img"><img src="${esc(src(c.thumb))}" alt=""></div>` : ""}
      ${tweetSec(c, 1)}`;
    $(".page-r", reader).innerHTML = `
      <div class="only-single">${head(c)}${tweetSec(c, 1)}</div>
      ${c.uses && c.uses.length ? `<div class="ch"><h3><i>2장</i>어디에 쓰나요?</h3><ul>${c.uses.map((u) => `<li>${esc(u)}</li>`).join("")}</ul></div>` : ""}
      <div class="ch">
        <h3><i>3장</i>설치하기</h3>
        <div class="tabs" role="tablist">
          <button class="tab" role="tab" aria-selected="true" data-tab="ai">AI에게 부탁하기 (쉬움)</button>
          <button class="tab" role="tab" aria-selected="false" data-tab="cmd">명령어로 직접</button>
        </div>
        <div data-panel="ai"><ol>
          <li>클로드 코드(Claude Code)나 코덱스(Codex) 같은 AI 코딩 도우미를 켜요.</li>
          <li>아래 문장을 복사해서 붙여 넣어요.${codeBox(askText, "ask")}</li>
          <li>도우미가 명령을 실행해도 되는지 물으면, 읽어 보고 허락해요.</li>
        </ol></div>
        <div data-panel="cmd" hidden>
          ${(c.install || []).map((x) => codeBox(x)).join("")}
          <p class="hint">터미널(명령 창)에 붙여 넣어 실행해요. 더 자세한 방법은 깃허브 설명서(README)를 봐요.</p>
        </div>
      </div>
      ${id ? `<div class="ch"><h3><i>4장</i>레포숲 영상으로 보기</h3><iframe class="yt-frame" src="https://www.youtube-nocookie.com/embed/${esc(id)}" title="레포숲 영상" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>` : ""}
      <div class="ch"><h3><i>부록</i>바로 가기</h3>
        <div class="links">
          <a class="link gh" href="${esc(c.github)}" target="_blank" rel="noopener">깃허브에서 보기</a>
          ${c.tweet_url ? `<a class="link" href="${esc(c.tweet_url)}" target="_blank" rel="noopener">원문 트윗 보기</a>` : ""}
          ${c.youtube ? `<a class="link yt" href="${esc(c.youtube)}" target="_blank" rel="noopener">유튜브에서 보기</a>` : ""}
        </div>
      </div>
      <p class="colophon">레포숲 서점 · ${esc(c.slug)}</p>`;
  }
  function sizeBook() {
    const single = matchMedia("(max-width: 860px)").matches;
    const W = document.documentElement.clientWidth, VH = document.documentElement.clientHeight;
    reader.classList.toggle("single", single);
    const P = single ? Math.min(W - 24, 520) : Math.min(470, (W - 80) / 2);
    const H = single ? VH - 76 : Math.min(680, VH - 90, P * 1.42);
    book.style.setProperty("--P", P + "px");
    book.style.setProperty("--H", H + "px");
    $(".stage", reader).style.paddingTop = single ? "44px" : "0";
  }
  function flyFrom(el, reverse) {
    if (!el || reduced || !el.isConnected) return Promise.resolve();
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return Promise.resolve();
    const cv = $(".cover", reader).getBoundingClientRect();
    const dx = r.left + r.width / 2 - (cv.left + cv.width / 2);
    const dy = r.top + r.height / 2 - (cv.top + cv.height / 2);
    const from = `translate(${dx}px, ${dy}px) scale(${r.width / cv.width}, ${r.height / cv.height})`;
    const kf = [{ transform: from, opacity: .6 }, { transform: "none", opacity: 1 }];
    const a = fly.animate(reverse ? kf.reverse() : kf, { duration: reverse ? 380 : 520, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
    return a.finished;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

  async function openBook(c) {
    if (openSlug === c.slug) return;
    hidePeek();
    openSlug = c.slug;
    busy = true;
    fill(c);
    sizeBook();
    book.classList.remove("open");
    reader.hidden = false;
    document.body.classList.add("reading");
    const from = lastFrom && lastFrom.dataset.slug === c.slug ? lastFrom : document.querySelector(`#store [data-slug="${CSS.escape(c.slug)}"]`);
    from?.closest(".slot")?.classList.add("taken");
    fly.getAnimations().forEach((a) => a.cancel());
    requestAnimationFrame(() => reader.classList.add("on"));
    await flyFrom(from, false);
    await wait(80);
    book.classList.add("open");
    await wait(850);
    $(".page-r", reader).scrollTop = 0;
    $(".page-l", reader).scrollTop = 0;
    $(".close", reader).focus({ preventScroll: true });
    document.title = `${c.ko_title || c.name} — 레포숲 서점`;
    busy = false;
  }
  async function closeBook() {
    if (reader.hidden) return;
    const slug = openSlug;
    openSlug = null;
    book.classList.remove("open");
    await wait(700);
    const el = lastFrom && lastFrom.isConnected && lastFrom.dataset.slug === slug ? lastFrom : document.querySelector(`#store [data-slug="${CSS.escape(slug || "")}"]`);
    reader.classList.remove("on");
    await flyFrom(el, true);
    fly.getAnimations().forEach((a) => a.cancel());
    reader.hidden = true;
    document.body.classList.remove("reading");
    document.querySelectorAll(".slot.taken").forEach((s) => s.classList.remove("taken"));
    el?.focus({ preventScroll: true });
    document.title = "레포숲 서점 — 요즘 SNS에서 핫한 인기 오픈소스";
  }
  const goHome = () => history.pushState("", "", location.pathname + location.search);
  reader.addEventListener("click", async (e) => {
    if (e.target.closest(".close") || e.target.classList.contains("reader-bg") || e.target.classList.contains("stage")) { goHome(); closeBook(); return; }
    const more = e.target.closest(".more");
    if (more) { const q = more.previousElementSibling; more.textContent = q.classList.toggle("open") ? "접기" : "전체 보기"; }
    const tab = e.target.closest(".tab");
    if (tab) {
      const box = tab.closest(".ch");
      box.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", t === tab));
      box.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab.dataset.tab));
    }
    const cp = e.target.closest(".copy");
    if (cp) {
      try { await navigator.clipboard.writeText(cp.dataset.copy); } catch (err) {
        const ta = document.createElement("textarea"); ta.value = cp.dataset.copy; document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove();
      }
      cp.textContent = "복사됨"; cp.classList.add("done");
      setTimeout(() => { cp.textContent = "복사"; cp.classList.remove("done"); }, 1500);
    }
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !reader.hidden) { goHome(); closeBook(); } });
  addEventListener("resize", () => { if (!reader.hidden) sizeBook(); });

  function route() {
    const m = location.hash.match(/^#\/(.+\/.+)$/);
    if (!m) return closeBook();
    const c = bySlug.get(decodeURIComponent(m[1]).toLowerCase());
    if (c) openBook(c); else closeBook();
  }
  addEventListener("hashchange", route);

  // ── 찾기
  let t;
  $("#q").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); render(); }, 140); });
  $("#onlyVideo").addEventListener("change", (e) => { state.onlyVideo = e.target.checked; render(); });

  // ── 창밖 눈
  const cvs = $("#snow"), ctx = cvs.getContext("2d");
  let flakes = [], snowing = !reduced, raf;
  function sizeSnow() {
    const r = cvs.getBoundingClientRect(), d = devicePixelRatio || 1;
    cvs.width = r.width * d; cvs.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    flakes = Array.from({ length: Math.round(r.width * r.height / 2600) }, () => ({
      x: Math.random() * r.width, y: Math.random() * r.height, r: .6 + Math.random() * 2.2, v: .25 + Math.random() * .7, s: Math.random() * 6.28,
    }));
  }
  function drawSnow() {
    const w = cvs.clientWidth, h = cvs.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (const f of flakes) {
      if (snowing) { f.y += f.v; f.s += .01; f.x += Math.sin(f.s) * .3; if (f.y > h) { f.y = -4; f.x = Math.random() * w; } }
      ctx.globalAlpha = .35 + f.r / 3.5;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill();
    }
    if (snowing) raf = requestAnimationFrame(drawSnow);
  }
  const snowBtn = $("#snowBtn");
  function setSnow(on) {
    snowing = on; cancelAnimationFrame(raf); drawSnow();
    snowBtn.textContent = on ? "눈 멈추기" : "눈 내리기";
    snowBtn.setAttribute("aria-pressed", String(!on));
  }
  snowBtn.addEventListener("click", () => setSnow(!snowing));
  new IntersectionObserver(([en]) => { if (!reduced && snowBtn.getAttribute("aria-pressed") === "false") { snowing = en.isIntersecting; cancelAnimationFrame(raf); if (snowing) drawSnow(); } }).observe(cvs);
  addEventListener("resize", () => { sizeSnow(); drawSnow(); });
  sizeSnow(); setSnow(!reduced);

  if (DATA.updated_at) {
    const d = new Date(DATA.updated_at * 1000);
    $("#updated").textContent = `마지막 입고 ${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
  }
  /* 배경음악: 브라우저가 소리 자동 재생을 막아서, 방문자가 처음 누르거나 키를 칠 때 잔잔하게 켠다.
     한 번 끄면 기억해서 다음에도 켜지 않는다. */
  const bgm = $("#bgm"), bgmBtn = $("#bgmBtn"), BGM_VOL = 0.22, BGM_KEY = "reposoop-bgm";
  let fadeT;
  const fadeTo = (to, ms, done) => {
    clearInterval(fadeT);
    const from = bgm.volume, t0 = performance.now();
    fadeT = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      bgm.volume = from + (to - from) * k;
      if (k === 1) { clearInterval(fadeT); done && done(); }
    }, 40);
  };
  const showBgm = (on) => {
    bgmBtn.setAttribute("aria-pressed", String(on));
    bgmBtn.setAttribute("aria-label", on ? "배경음악 끄기" : "배경음악 켜기");
    bgmBtn.querySelector(".bgm-txt").textContent = on ? "음악 끄기" : "음악 켜기";
  };
  const playBgm = () => {
    bgm.volume = 0;
    return bgm.play().then(() => { showBgm(true); fadeTo(BGM_VOL, 2500); return true; }).catch(() => { showBgm(false); return false; });
  };
  const stopBgm = () => { showBgm(false); fadeTo(0, 600, () => bgm.pause()); };
  bgmBtn.addEventListener("click", () => {
    if (bgm.paused || bgmBtn.getAttribute("aria-pressed") === "false") { localStorage.setItem(BGM_KEY, "on"); playBgm(); }
    else { localStorage.setItem(BGM_KEY, "off"); stopBgm(); }
  });
  const FIRST = ["click", "keydown", "touchend"];
  const unhook = () => FIRST.forEach((t) => removeEventListener(t, firstTouch, true));
  function firstTouch(ev) {
    if (localStorage.getItem(BGM_KEY) === "off" || (ev.target.closest && ev.target.closest("#bgmBtn"))) return unhook();
    if (bgm.paused) playBgm().then((ok) => ok && unhook());
  }
  FIRST.forEach((t) => addEventListener(t, firstTouch, true));
  // 들어오자마자 켜 보고, 브라우저가 막으면 처음 누를 때 켠다
  if (localStorage.getItem(BGM_KEY) !== "off") playBgm().then((ok) => ok && unhook());
  document.addEventListener("visibilitychange", () => {
    if (bgmBtn.getAttribute("aria-pressed") !== "true") return;
    if (document.hidden) bgm.pause(); else bgm.play().catch(() => {});
  });

  renderCats();
  render();
  route();
})();
