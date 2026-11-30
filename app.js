(() => {
  const DATA = window.REPOSOOP_DATA || { cards: [] };
  const cards = DATA.cards;
  const CAT_ORDER = ["클로드 스킬", "AI 에이전트", "자동화", "영상·음성", "디자인·웹", "마케팅·SNS", "공부·글쓰기", "돈·투자", "개발 도구", "기타"];
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const stars = (n) => (n == null ? "" : n >= 10000 ? `★ ${+(n / 10000).toFixed(1)}만` : `★ ${n.toLocaleString("ko-KR")}`);
  const ytId = (u) => (u || "").match(/shorts\/([\w-]+)/)?.[1];

  // 검색용 글 묶음 (소문자)
  for (const c of cards) {
    c._hay = [c.slug, c.name, c.ko_title, c.summary, c.description, c.tweet_title, ...(c.uses || []), ...(c.hashtags || []), ...(c.topics || []), ...(c.categories || [])]
      .join(" ").toLowerCase();
  }

  const state = { q: "", cat: "전체", onlyVideo: false };
  try { state.cat = sessionStorage.getItem("cat") || "전체"; } catch (e) {}

  // 분류 단추
  function renderCats() {
    const counts = { 전체: cards.length };
    for (const c of cards) for (const k of c.categories) counts[k] = (counts[k] || 0) + 1;
    const names = ["전체", ...CAT_ORDER.filter((k) => counts[k])];
    if (!names.includes(state.cat)) state.cat = "전체";
    $("#cats").innerHTML = names
      .map((k) => `<button class="chip" role="tab" aria-selected="${k === state.cat}" data-cat="${esc(k)}">${esc(k)}<small>${counts[k]}</small></button>`)
      .join("");
  }
  $("#cats").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    state.cat = b.dataset.cat;
    try { sessionStorage.setItem("cat", state.cat); } catch (e) {}
    renderCats();
    renderGrid();
  });

  // 카드 목록
  const tpl = $("#tpl-card");
  function renderGrid() {
    const words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = cards.filter((c) =>
      (state.cat === "전체" || c.categories.includes(state.cat)) &&
      (!state.onlyVideo || c.youtube) &&
      words.every((w) => c._hay.includes(w)));
    const grid = $("#grid");
    grid.replaceChildren(...list.map(makeCard));
    $("#empty").hidden = list.length > 0;
    $("#count").textContent = `${list.length}개`;
  }
  function makeCard(c) {
    const el = tpl.content.firstElementChild.cloneNode(true);
    const img = $("img", el);
    if (c.thumb) img.src = c.thumb; else $(".thumb", el).classList.add("no-img");
    img.onerror = () => $(".thumb", el).classList.add("no-img");
    $(".tw", el).textContent = c.tweet_title ? `“${c.tweet_title}”` : "";
    $(".name", el).textContent = c.name;
    $(".play", el).hidden = !c.youtube;
    const st = $(".star", el);
    if (c.stars != null) st.textContent = stars(c.stars); else st.hidden = true;
    $(".ko", el).textContent = c.ko_title || c.description || "";
    $(".tags", el).innerHTML = c.categories.map((k) => `<span class="tag">${esc(k)}</span>`).join("") +
      "";
    $(".card-btn", el).addEventListener("click", () => { location.hash = `#/${c.slug}`; });
    return el;
  }

  // 자세히 보기
  const dlg = $("#detail");
  function codeBox(text, cls = "") {
    return `<div class="code ${cls}"><code>${esc(text)}</code><button class="copy" type="button" data-copy="${esc(text)}">복사</button></div>`;
  }
  function openDetail(c) {
    const id = ytId(c.youtube);
    const askText = `${c.github} 을 내 컴퓨터에 설치하고 실행 방법을 쉽게 알려 줘`;
    $("#d-body").innerHTML = `
      <button class="close" type="button" aria-label="닫기">×</button>
      <div class="d-hero">
        ${c.thumb ? `<img src="${esc(c.thumb)}" alt="">` : ""}
        <div class="shade"></div>
        <div class="over"><span class="owner">${esc(c.owner)} /</span><h2 id="d-title">${esc(c.name)}</h2></div>
      </div>
      <div class="d-body">
        <p class="d-ko">${esc(c.ko_title || c.name)}</p>
        <div class="d-stats">
          ${c.categories.map((k) => `<span class="tag">${esc(k)}</span>`).join("")}
          ${c.stars ? `<span class="tag lang">${stars(c.stars)}</span>` : ""}
          ${c.language ? `<span class="tag lang">${esc(c.language)}</span>` : ""}
        </div>

        <div class="d-sec">
          <h3>🌱 어떤 스킬인가요?</h3>
          ${c.tweet_body ? `
          <figure class="tweet">
            <blockquote class="tweet-body${c.tweet_body.split("\n").length > 9 || c.tweet_body.length > 420 ? " folded" : ""}">${esc(c.tweet_body)}</blockquote>
            <button class="more" type="button">전체 보기</button>
            <figcaption>${c.tweet_author ? esc(c.tweet_author) + " · " : ""}${c.tweet_url ? `<a href="${esc(c.tweet_url)}" target="_blank" rel="noopener">원문 트윗 보기</a>` : "원문 트윗"}</figcaption>
          </figure>` : ""}
          ${c.summary ? `<p class="easy"><b>쉽게 말하면</b> ${esc(c.summary)}</p>` : ""}
          ${c.description ? `<p class="en">깃허브 소개: ${esc(c.description)}</p>` : ""}
        </div>

        ${c.uses && c.uses.length ? `
        <div class="d-sec">
          <h3>🧭 어디에 쓰나요?</h3>
          <ul>${c.uses.map((u) => `<li>${esc(u)}</li>`).join("")}</ul>
        </div>` : ""}

        <div class="d-sec">
          <h3>🛠️ 설치하기</h3>
          <div class="tabs" role="tablist">
            <button class="tab" role="tab" aria-selected="true" data-tab="ai">AI에게 부탁하기 (쉬움)</button>
            <button class="tab" role="tab" aria-selected="false" data-tab="cmd">명령어로 직접</button>
          </div>
          <div data-panel="ai">
            <ol class="ai-steps">
              <li>클로드 코드(Claude Code)나 코덱스(Codex) 같은 AI 코딩 도우미를 켜요.</li>
              <li>아래 문장을 복사해서 붙여 넣어요.${codeBox(askText, "ask")}</li>
              <li>도우미가 명령을 실행해도 되는지 물으면, 읽어 보고 허락해요.</li>
            </ol>
          </div>
          <div data-panel="cmd" hidden>
            ${c.install.map((x) => codeBox(x)).join("")}
            <p class="hint">터미널(명령 창)에 붙여 넣어 실행해요. 더 자세한 방법은 깃허브 설명서(README)를 봐요.</p>
          </div>
        </div>

        ${id ? `
        <div class="d-sec">
          <h3>▶️ 레포숲 영상으로 보기</h3>
          <iframe class="yt-frame" src="https://www.youtube-nocookie.com/embed/${esc(id)}" title="레포숲 영상" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
        </div>` : ""}

        <div class="d-sec">
          <h3>🔗 바로 가기</h3>
          <div class="links">
            <a class="link gh" href="${esc(c.github)}" target="_blank" rel="noopener">깃허브에서 보기</a>
            ${c.tweet_url ? `<a class="link" href="${esc(c.tweet_url)}" target="_blank" rel="noopener">원문 트윗 보기</a>` : ""}
            ${c.youtube ? `<a class="link yt" href="${esc(c.youtube)}" target="_blank" rel="noopener">유튜브에서 보기</a>` : ""}
          </div>
        </div>
      </div>`;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    document.title = `${c.name} — 레포숲`;
  }
  function closeDetail() {
    if (dlg.open) dlg.close();
    document.title = "레포숲 — 요즘 SNS에서 핫한 인기 오픈소스";
  }
  dlg.addEventListener("click", async (e) => {
    if (e.target === dlg || e.target.closest(".close")) { history.pushState("", "", location.pathname + location.search); closeDetail(); return; }
    const more = e.target.closest(".more");
    if (more) {
      const q = more.previousElementSibling;
      const open = q.classList.toggle("open");
      more.textContent = open ? "접기" : "전체 보기";
    }
    const tab = e.target.closest(".tab");
    if (tab) {
      dlg.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", t === tab));
      dlg.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab.dataset.tab));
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
  dlg.addEventListener("close", () => {
    if (location.hash.startsWith("#/")) history.pushState("", "", location.pathname + location.search);
    document.title = "레포숲 — 요즘 SNS에서 핫한 인기 오픈소스";
  });

  function route() {
    const m = location.hash.match(/^#\/(.+\/.+)$/);
    if (!m) return closeDetail();
    const slug = decodeURIComponent(m[1]).toLowerCase();
    const c = cards.find((x) => x.slug.toLowerCase() === slug);
    if (c) openDetail(c); else closeDetail();
  }
  window.addEventListener("hashchange", route);

  // 검색
  let t;
  $("#q").addEventListener("input", (e) => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value.trim(); renderGrid(); }, 120); });
  $("#onlyVideo").addEventListener("change", (e) => { state.onlyVideo = e.target.checked; renderGrid(); });

  if (DATA.updated_at) {
    const d = new Date(DATA.updated_at * 1000);
    $("#updated").textContent = `마지막 갱신 ${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
  }
  renderCats();
  renderGrid();
  route();
})();
