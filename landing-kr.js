/**
 * matchup.fit/kr 첫 화면 — 셀러용 랜딩(2026-11-26 오너 시안 프레젠테이션1.pdf).
 * 문구는 kr/landing.ko.txt, 머리글·바닥글·글꼴은 build-kr.js가 영어 첫 화면(matchup.fit/)에서 가져와 한국어로 바꾼다.
 * 이 파일은 그 사이에 들어가는 단락(간판·what·피팅룸·how·why)과 그 CSS·동작만 만든다.
 *
 * what·how·why 상자: 왼쪽(how는 오른쪽) 목록 줄에 마우스를 올리면(휴대폰은 누르면) 큰 낱말(what) 자리의
 * 흰 칸이 넓어지면서 그 줄의 설명이 나온다. 설명이 길면 상자가 세로로 늘어난다.
 */
"use strict";

const fs = require("fs");
const path = require("path");

// 시안의 다섯 색(조임 → 여유 막대와 같은 줄) — 핏 카드 막대에 그대로 쓴다
const C = { red: "#E89E9E", pink: "#F3C4C6", green: "#C8D9C4", blue: "#BCD8E3", slate: "#94ADB5", ink: "#0F172A", navy: "#1E2B47" };
// 카드는 매치업 기본 색(위 C) 그대로, 카드 바깥의 흰 바탕을 짙은 색으로(11/26 오너: 파스텔 카드가 흰 바탕에서 흐려 보임).
// 시안의 카드 테두리 남색 계열. 머리글·바닥글은 사이트 것 그대로(흰색).
const BG = "#1C2735";
// 글꼴(11/26 오너): 프리텐다드 — 이 페이지 전체(머리글·바닥글 포함)
const FONT = "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
const FONT_CSS = '<link rel="stylesheet" crossorigin href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">';
// 로고(11/26 오너: 흐르지 않게 가운데 고정, 마우스를 올리면 커짐, 링크는 landing.ko.txt '로고:' 줄)
const LOGOS = {
  shopify: (src) => `<img src="/kr/img/logos/shopify.svg" alt="" width="30" height="30"><span>shopify</span>`,
  cafe24: (src) => `<img src="${src}/assets/logo/cafe24.svg" alt="카페24" width="112" height="20" style="height:22px;width:auto">`,
  wordpress: () => `<img src="/kr/img/logos/wordpress.svg" alt="워드프레스" width="44" height="44">`,
  woocommerce: () => `<img src="/kr/img/logos/woo.svg" alt="우커머스" width="48" height="48" style="height:48px">`,
  wix: () => `<img src="/kr/img/logos/wix.svg" alt="윅스" width="64" height="44" style="width:64px">`,
};

function parse(file) {
  const out = {};
  let cur = null;
  let item = null;
  fs.readFileSync(file, "utf8").split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trimEnd();
    if (!line.trim() || line.startsWith("#")) return;
    const sec = line.match(/^\[(\w+)\]$/);
    if (sec) { cur = out[sec[1]] = { vals: {}, buttons: [], logos: [], items: [] }; item = null; return; }
    if (!cur) throw new Error(`kr/landing.ko.txt line ${i + 1}: write a [section] line first`);
    if (line.startsWith("* ")) { item = { label: line.slice(2).trim(), detail: [] }; cur.items.push(item); return; }
    if (item && line.startsWith("==")) { item.detail.push({ em: true, text: line.replace(/^==\s*/, "") }); return; }
    const dg = item && line.match(/^도식:\s*\/kr\/img\/([\w-]+\.svg)\s*(?:\|\s*(.*))?$/);
    if (dg) {
      const f = path.join(__dirname, "kr", "img", dg[1]);
      if (!fs.existsSync(f)) throw new Error(`kr/landing.ko.txt line ${i + 1}: kr/img/${dg[1]} 파일이 없음`);
      item.detail.push({ diagram: { svg: fs.readFileSync(f, "utf8").trim(), alt: (dg[2] || "").trim() } }); return;
    }
    const bt = item && line.match(/^버튼:\s*(.+?)\s*->\s*(\S+)$/);
    if (bt) {
      if (!/^(https:\/\/|\/)/.test(bt[2])) throw new Error(`kr/landing.ko.txt line ${i + 1}: 버튼 주소는 https:// 또는 / 로 시작`);
      item.detail.push({ btn: { label: bt[1], href: bt[2] } }); return;
    }
    if (item && line.startsWith("· ")) { item.detail.push({ li: true, text: line.slice(2).trim() }); return; }
    const ph = item && line.match(/^사진:\s*(\S+)\s*(?:\|\s*(.*))?$/);
    if (ph) {
      if (!/^(https:\/\/|\/)/.test(ph[1])) throw new Error(`kr/landing.ko.txt line ${i + 1}: 사진 주소는 https:// 또는 / 로 시작`);
      item.detail.push({ photo: { src: ph[1], alt: (ph[2] || "").trim() } }); return;
    }
    // 사진 바로 다음 줄(12/2 오너): '사진 아래: 글'은 사진 밑 설명, '사진 크기: 80%'는 그 사진만 줄여 보이기
    const pa = item && line.match(/^사진 (아래|크기):\s*(.+)$/);
    if (pa) {
      const last = item.detail[item.detail.length - 1];
      if (!last || !last.photo) throw new Error(`kr/landing.ko.txt line ${i + 1}: '사진 ${pa[1]}:'은 사진: 줄 바로 다음에`);
      if (pa[1] === "아래") { last.photo.caption = pa[2].trim(); return; }
      const pct = Number((pa[2].match(/^(\d{1,3})\s*%$/) || [])[1]);
      if (!(pct >= 10 && pct <= 100)) throw new Error(`kr/landing.ko.txt line ${i + 1}: 사진 크기는 10%~100% (예: 80%)`);
      last.photo.scale = pct; return;
    }
    const im = item && line.match(/^그림:\s*(\S+)\s*(?:\|\s*(.*))?$/);
    if (im) {
      if (!/^(https:\/\/|\/)/.test(im[1])) throw new Error(`kr/landing.ko.txt line ${i + 1}: 그림 주소는 https:// 또는 / 로 시작`);
      item.detail.push({ img: { src: im[1], alt: (im[2] || "").trim() } }); return;
    }
    if (item && line.startsWith("-- ")) { item.detail.push({ sub: true, text: line.slice(3).trim() }); return; }
    const tb = item && line.match(/^(표|칸):\s*(.*)$/);
    if (tb) {
      const cells = tb[2].split("|").map(x => x.trim());
      if (tb[1] === "표") { item.detail.push({ table: { head: cells, rows: [] } }); return; }
      const t = [...item.detail].reverse().find(d => d.table);
      if (!t) throw new Error(`kr/landing.ko.txt line ${i + 1}: "칸:" needs a "표:" line above it`);
      t.table.rows.push(cells); return;
    }
    const g = item && line.match(/^(그래프|막대|범례):\s*(.*)$/);
    if (g) {
      const [, k, v] = g;
      if (k === "그래프") { item.detail.push({ chart: { title: v.trim(), bars: [], legend: [] } }); return; }
      const ch = [...item.detail].reverse().find(d => d.chart);
      if (!ch) throw new Error(`kr/landing.ko.txt line ${i + 1}: "${k}:" needs a "그래프:" line above it`);
      if (k === "범례") ch.chart.legend = v.split(",").map(x => x.trim()).filter(Boolean);
      else {
        const [name, nums = ""] = v.split("=").map(x => x.trim());
        const vals = nums.split(",").map(x => Number(x.trim()));
        if (!name || !vals.length || vals.some(n => !isFinite(n))) throw new Error(`kr/landing.ko.txt line ${i + 1}: 막대: 이름 = 숫자, 숫자`);
        ch.chart.bars.push({ name, vals });
      }
      return;
    }
    if (line.startsWith("- ")) {
      if (!item) throw new Error(`kr/landing.ko.txt line ${i + 1}: a "- " line needs a "* " line above it`);
      item.detail.push({ bullet: true, text: line.slice(2).trim() }); return;
    }
    const kv = line.match(/^([^:]+):\s*(.*)$/);
    if (kv && !item) {
      const [, k, v] = kv;
      if (k.trim() === "버튼") {
        const [label, href] = v.split("->").map(s => s.trim());
        if (!label || !href) throw new Error(`kr/landing.ko.txt line ${i + 1}: 버튼: 글자 -> 주소`);
        cur.buttons.push({ label, href });
      } else if (k.trim() === "로고") {
        const [name, href = ""] = v.split("->").map(s => s.trim());
        if (!LOGOS[name]) throw new Error(`kr/landing.ko.txt line ${i + 1}: 로고 이름은 ${Object.keys(LOGOS).join(", ")} 중 하나`);
        if (href && !/^(https:\/\/|\/)/.test(href)) throw new Error(`kr/landing.ko.txt line ${i + 1}: 로고 주소는 https:// 또는 / 로 시작`);
        cur.logos.push({ name, href });
      } else cur.vals[k.trim()] = v.trim();
      return;
    }
    if (!item) throw new Error(`kr/landing.ko.txt line ${i + 1}: write "키: 값", "* 줄" or "- 설명"`);
    item.detail.push({ bullet: false, text: line.trim() });
  });
  for (const need of ["hero", "what", "fitting", "how", "why"]) {
    if (!out[need]) throw new Error(`kr/landing.ko.txt: [${need}] section is missing`);
  }
  return out;
}

// 묶은 막대그래프(SVG). 값 위에 숫자를 적어 표 없이도 읽히게.
const CHART_COLORS = ["#2F7FE0", "#E8692A", "#64748B"];
function chartSvg(ch, esc = (x) => String(x).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]))) {
  const W = 560, H = 260, L = 34, R = 8, T = 18, B = 34;
  const max = Math.max(...ch.bars.flatMap(b => b.vals));
  const step = max > 10 ? 5 : max > 4 ? 2 : 1, top = Math.ceil(max / step) * step || 1;
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const n = ch.bars[0] ? ch.bars[0].vals.length : 0, gw = (W - L - R) / ch.bars.length, bw = Math.min(26, gw / (n + 2));
  let g = "";
  for (let v = 0; v <= top; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#E2E8F0"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#64748B">${v}</text>`;
  ch.bars.forEach((b, bi) => {
    const cx = L + gw * bi + gw / 2, x0 = cx - (bw * n + 4 * (n - 1)) / 2;
    b.vals.forEach((v, vi) => {
      const x = x0 + vi * (bw + 4);
      g += `<rect x="${x}" y="${y(v)}" width="${bw}" height="${y(0) - y(v)}" rx="3" fill="${CHART_COLORS[vi % 3]}"/>`
        + `<text x="${x + bw / 2}" y="${y(v) - 5}" text-anchor="middle" font-size="11" font-weight="700" fill="#0F172A">${v}</text>`;
    });
    g += `<text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="12" fill="#334155">${esc(b.name)}</text>`;
  });
  const legend = (ch.legend || []).map((l, i) => `<span><i style="background:${CHART_COLORS[i % 3]}"></i>${esc(l)}</span>`).join("");
  const alt = ch.bars.map(b => `${b.name} ${b.vals.map((v, i) => `${(ch.legend || [])[i] || ""} ${v}`).join(", ")}`).join("; ");
  return `<figure class="kx-chart"><figcaption>${esc(ch.title)}</figcaption>`
    + `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ch.title + ": " + alt)}">${g}</svg>`
    + (legend ? `<div class="kx-legend">${legend}</div>` : "") + `</figure>`;
}

function build({ esc, source, krDir }) {
  const t = parse(path.join(krDir, "landing.ko.txt"));
  const lines = (s) => esc(s || "").split("|").join("<br>");
  const marked = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*]+)\*/g, '<span class="kx-key">$1</span>');
  const btn = (b, cls) => {
    const ext = /^https?:/.test(b.href);
    return `<a class="${cls}" href="${esc(b.href)}"${ext ? ' rel="noopener"' : ""}>${esc(b.label)}</a>`;
  };
  const v = (sec, k) => {
    const x = t[sec].vals[k];
    if (x === undefined) throw new Error(`kr/landing.ko.txt [${sec}]: "${k}:" line is missing`);
    return x;
  };

  // ── 1. 간판 ──
  const sizes = [[260, "US 8"], [270, "US 9"], [280, "US 10"]];
  const start = sizes.length - 1;   // 시안: 280에서 시작
  const card = `
        <div class="kx-fit" data-kx-fit aria-label="사이즈별 착용감 예시">
          <p class="kx-fit-title">이 신발에서의 내 핏</p>
          <div class="kx-fit-feet">${sizes.map(([mm], i) =>
            `<img src="/kr/img/fit-feet-${mm}.webp" alt="${mm} 사이즈를 신었을 때 두 발 부위별 착용감" width="380" height="385"${i === start ? ' class="is-on"' : ' aria-hidden="true"'}>`).join("")}</div>
          <div class="kx-fit-bar"><span>조임</span><span>여유</span></div>
          <i class="kx-fit-scale" aria-hidden="true"></i>
          <p class="kx-fit-note">사이즈를 키우거나 줄였을 때 발의 각 부위에<br>어떻게 착용감이 달라지는지 확인해 보세요.</p>
          <div class="kx-fit-size">
            <button type="button" class="kx-fit-arrow" data-d="-1" aria-label="한 치수 작게"><svg viewBox="0 0 12 22" aria-hidden="true"><path d="M10.5 1.5 1.5 11l9 9.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>
            <p aria-live="polite">${sizes.map(([mm, us], i) => `<span data-i="${i}"${i === start ? "" : " hidden"}><b>${mm}</b><small>${us} · US Men's</small></span>`).join("")}</p>
            <button type="button" class="kx-fit-arrow" data-d="1" aria-label="한 치수 크게"><svg viewBox="0 0 12 22" aria-hidden="true"><path d="M1.5 1.5 10.5 11l-9 9.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>
          </div>
        </div>`;

  // 로고 줄: 로고 줄 폭 안에서 왼쪽으로 흐르고(같은 묶음 두 벌을 이어 붙여 끊김 없이), 마우스를 올리면 멈추고 그 로고가 커진다.
  // 주소가 없는 로고는 링크 없이 보이기만 한다. 두 번째 묶음은 화면 읽기·탭 이동에서 뺀다.
  const logoSet = (copy) => t.hero.logos.map(({ name, href }) => {
    const cls = `kx-logo${name === "shopify" ? " kx-logo-shopify" : ""}`;
    const inner = LOGOS[name](source);
    if (!href) return `<span class="${cls}"${copy ? ' aria-hidden="true"' : ""}>${inner}</span>`;
    const ext = /^https:/.test(href);
    return `<a href="${esc(href)}" class="${cls}"${ext ? ' target="_blank" rel="noopener"' : ""}${copy ? ' tabindex="-1" aria-hidden="true"' : ""}>${inner}</a>`;
  }).join("");
  // 한 묶음 = 로고 두 벌(간격을 좁혀도 묶음이 로고 줄 폭보다 길어야 이음매가 안 보인다)
  const logos = `<div class="kx-logo-track"><div class="kx-logo-set">${logoSet(false)}${logoSet(true)}</div><div class="kx-logo-set" aria-hidden="true">${logoSet(true)}${logoSet(true)}</div></div>`;
  const hero = `
  <section class="kx-hero" data-kx-section="hero">
    <div class="kx-wrap kx-hero-grid">
      <div class="kx-hero-text">
        <p class="kx-eyebrow">${esc(v("hero", "작은 제목"))}</p>
        <h1>${lines(v("hero", "제목"))}</h1>
        <p class="kx-lead">${lines(v("hero", "설명"))}</p>
        <div class="kx-cta">${t.hero.buttons.map((b, i) => btn(b, i === 0 ? "kx-btn kx-btn-line" : "kx-btn kx-btn-light")).join("")}</div>
      </div>${card}
    </div>
  </section>
  <section class="kx-logos" aria-label="${esc(t.hero.vals["로고 제목"] || "쓸 수 있는 쇼핑몰")}">
    <div class="kx-logo-row">${logos}</div>
  </section>`;

  // ── 2·4·5. 펼치는 상자 ──
  const expander = (key, word, color, wordColor, panelFirst) => {
    const items = t[key].items;
    if (!items.length) throw new Error(`kr/landing.ko.txt [${key}]: needs "* " lines`);
    const list = items.map((it, i) =>
      `<li><button type="button" class="kx-item" data-i="${i}" aria-expanded="false" aria-controls="kx-${key}-${i}">${marked(it.label)}</button></li>`).join("");
    const details = items.map((it, i) => {
      // '==' 줄이나 그래프가 있으면 글 모드: '- '는 소제목, 그냥 줄은 본문, '=='는 강조, 그래프는 막대그래프 — 적은 순서대로
      const rich = it.detail.some(d => d.em || d.chart || d.img || d.table || d.sub || d.photo || d.li || d.diagram || d.btn);
      let body;
      if (rich) {
        body = it.detail.map((d, j, all) => d.btn ? `${all[j - 1] && all[j - 1].btn ? "" : '<div class="kx-actions">'}<a class="kx-btn ${all[j - 1] && all[j - 1].btn ? "kx-btn-line" : "kx-btn-light"}" href="${esc(d.btn.href)}"${/^https:/.test(d.btn.href) ? ' target="_blank" rel="noopener"' : ""}>${esc(d.btn.label)}</a>${all[j + 1] && all[j + 1].btn ? "" : "</div>"}`
          : d.diagram ? `<figure class="kx-diagram" role="img" aria-label="${esc(d.diagram.alt)}">${d.diagram.svg.replace("<svg ", '<svg aria-hidden="true" focusable="false" ')}</figure>`
          : d.li ? `${all[j - 1] && all[j - 1].li ? "" : "<ul>"}<li>${marked(d.text)}</li>${all[j + 1] && all[j + 1].li ? "" : "</ul>"}`
          : d.photo ? `<figure class="kx-photo"><img src="${esc(d.photo.src)}" alt="${esc(d.photo.alt)}" loading="lazy"${d.photo.scale ? ` style="max-width:${d.photo.scale}%;max-height:${Math.round(440 * d.photo.scale / 100)}px"` : ""}>${d.photo.caption ? `<figcaption>${marked(d.photo.caption)}</figcaption>` : ""}</figure>`
          : d.img ? `<figure class="kx-shot"><img src="${esc(d.img.src)}" alt="${esc(d.img.alt)}" loading="lazy"></figure>`
          : d.chart ? chartSvg(d.chart)
          : d.table ? `<div class="kx-table${d.table.head.length < 3 ? " kx-table-plain" : ""}"><table><thead><tr>${d.table.head.map((c, j) => j || c ? `<th scope="col">${marked(c)}</th>` : `<td></td>`).join("")}</tr></thead><tbody>${
              d.table.rows.map(r => `<tr>${r.map((c, j) => j ? `<td>${marked(c)}</td>` : `<th scope="row">${marked(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>`
          : d.sub ? `<h4>${marked(d.text)}</h4>`
          : d.em ? `<p class="kx-em">${marked(d.text)}</p>`
          : d.bullet ? `<h3>${marked(d.text)}</h3>` : `<p>${marked(d.text)}</p>`).join("");
      } else {
        const bul = it.detail.filter(d => d.bullet).map(d => `<li>${marked(d.text)}</li>`).join("");
        const par = it.detail.filter(d => !d.bullet).map(d => `<p>${marked(d.text)}</p>`).join("");
        body = par + (bul ? `<ul>${bul}</ul>` : "");
      }
      return `<div class="kx-detail${rich ? " kx-rich" : ""}" id="kx-${key}-${i}" data-i="${i}" hidden>${body}</div>`;
    }).join("");
    return `
  <section class="kx-sec" id="${key}" data-kx-section="${key}">
    <div class="kx-wrap">
      <div class="kx-box${panelFirst ? " kx-panel-first" : ""}" data-kx style="--kx-c:${color}; --kx-w:${wordColor}">
        <div class="kx-listcol"><ul class="kx-list" aria-label="${esc(word)}">${list}</ul></div>
        <div class="kx-panel"><span class="kx-word" aria-hidden="true">${esc(word)}</span>${details}
          <div class="kx-pinbar"><span class="kx-pinhint">누르면 고정돼요</span><button type="button" class="kx-close">닫기 <span aria-hidden="true">✕</span></button></div></div>
      </div>
    </div>
  </section>`;
  };

  // ── 3. 피팅룸 ──
  const fitting = `
  <section class="kx-sec" id="fitting" data-kx-section="fitting">
    <div class="kx-wrap">
      <div class="kx-try">
        <p class="kx-try-word" aria-hidden="true">${esc(v("fitting", "큰 글자"))}</p>
        <div class="kx-try-text">
          <h2>${lines(v("fitting", "제목"))}</h2>
          <p>${lines(v("fitting", "설명"))}</p>
          ${t.fitting.buttons.map(b => btn(b, "kx-btn kx-btn-navy")).join("")}
        </div>
      </div>
    </div>
  </section>`;

  const sections = hero
    + expander("what", "what", C.blue, C.blue, false)
    + fitting
    + expander("how", "how", C.pink, C.pink, true)
    + expander("why", "why", C.red, C.red, false);
  return { sections, css: FONT_CSS + "\n" + CSS, js: JS };
}

const CSS = `<style>
  body, body * { font-family: ${FONT} !important; }
  body, body > div:has(#faq) { background: ${BG} !important; }   /* 영어 첫 화면은 body 안의 감싸는 div가 흰 바탕을 깐다 */
  /* 짙은 바탕 위의 '자주 묻는 질문'(가격 페이지에서 가져온 단락) */
  #faq h2, #faq p:first-child { color: #FFFFFF !important; }
  #faq p { color: rgba(255,255,255,.78) !important; }
  #faq div { border-color: rgba(255,255,255,.16) !important; }
  .kx-wrap { max-width: 1120px; margin: 0 auto; padding: 0 clamp(1.25rem,4vw,2.5rem); box-sizing: border-box; }
  .kx-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 1.75rem; border-radius: 12px;
    font-size: 1rem; font-weight: 500; text-decoration: none; transition: background 140ms ease, color 140ms ease; box-sizing: border-box; }
  /* 간판은 흰 바탕(11/26 오너) — 테두리 버튼 + 진한 채움 버튼 */
  .kx-btn-line { border: 1.5px solid ${C.ink}; color: ${C.ink}; }
  .kx-btn-line:hover { background: ${C.ink}; color: #FFFFFF; }
  .kx-btn-light { border: 1.5px solid ${C.ink}; background: ${C.ink}; color: #FFFFFF; }
  .kx-btn-light:hover { background: ${C.navy}; border-color: ${C.navy}; color: #FFFFFF; }
  .kx-btn-navy { border: 1.5px solid ${C.navy}; color: ${C.navy}; background: rgba(255,255,255,.35); min-width: 13rem; }
  .kx-btn-navy:hover { background: ${C.navy}; color: #FFFFFF; }

  /* 1. 간판 */
  .kx-hero { background: #FFFFFF; }
  .kx-hero-grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: clamp(2rem,5vw,4rem); align-items: center;
    padding-top: clamp(3rem,7vw,5.5rem); padding-bottom: clamp(3rem,7vw,5.5rem); }
  .kx-eyebrow { margin: 0 0 1.25rem; font-size: 0.9375rem; font-weight: 700; color: ${C.ink}; }
  .kx-hero h1 { margin: 0; font-size: clamp(2.375rem,5.6vw,4.25rem); font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; color: ${C.ink}; }
  .kx-lead { margin: 1.5rem 0 0; font-size: clamp(1rem,1.6vw,1.1875rem); line-height: 1.6; color: #475569; }
  .kx-cta { display: flex; flex-wrap: wrap; gap: 0.875rem; margin-top: 2.25rem; }
  .kx-fit { justify-self: end; width: min(100%, 360px); background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 22px; padding: 1.5rem 1.25rem 1.25rem;
    box-shadow: 0 18px 40px -18px rgba(15,23,42,.35); text-align: center; box-sizing: border-box; }
  .kx-fit-title { margin: 0; font-size: 1.0625rem; font-weight: 700; color: #334155; }
  .kx-fit-feet { position: relative; aspect-ratio: 380 / 385; width: 82%; margin: 0.75rem auto 0; }
  .kx-fit-feet img { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity 220ms ease; }
  .kx-fit-feet img.is-on { opacity: 1; }
  .kx-fit-bar { display: flex; justify-content: space-between; width: 72%; margin: 0.5rem auto 0.25rem; font-size: 0.75rem; color: #334155; }
  .kx-fit-scale { display: block; width: 72%; height: 10px; margin: 0 auto;
    background: linear-gradient(90deg, ${C.red} 0 20%, ${C.pink} 20% 40%, ${C.green} 40% 60%, ${C.blue} 60% 80%, ${C.slate} 80% 100%); }
  .kx-fit-note { margin: 0.875rem 0 0; font-size: 0.75rem; line-height: 1.55; color: #475569; }
  .kx-fit-size { display: flex; align-items: center; justify-content: space-between; margin-top: 0.75rem; }
  .kx-fit-size p { margin: 0; }
  .kx-fit-size b { display: block; font-size: 2rem; font-weight: 800; line-height: 1.1; color: ${C.ink}; }
  .kx-fit-size small { font-size: 0.75rem; color: #64748B; }
  .kx-fit-arrow { width: 44px; height: 44px; border: 0; background: none; color: #334155; cursor: pointer; padding: 10px 14px; }
  .kx-fit-arrow svg { width: 100%; height: 100%; display: block; }
  .kx-fit-arrow:disabled { opacity: 0.25; cursor: default; }

  /* 로고 줄 — 가운데 고정, 마우스를 올리면 커짐 */
  .kx-logos { border-bottom: 1px solid rgba(255,255,255,.12); padding: clamp(1.75rem,4vw,2.75rem) clamp(1.25rem,4vw,2.5rem); }
  /* 흐르는 구역은 본문 폭(1120px)의 70%(11/27 오너) — 휴대폰은 화면 폭 그대로 */
  .kx-logo-row { max-width: 784px; margin: 0 auto; overflow: hidden; padding: 0.75rem 0;
    -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); }
  .kx-logo-track { display: flex; width: max-content; animation: kx-marquee 40s linear infinite; }
  .kx-logo-row:hover .kx-logo-track, .kx-logo-row:focus-within .kx-logo-track { animation-play-state: paused; }
  /* 로고 사이 약 102px(11/27 오너: 146px에서 30% 좁힘). 묶음 끝에도 같은 간격을 둬서 이음매가 같은 간격 */
  .kx-logo-set { display: flex; align-items: center; gap: 6.375rem; padding-right: 6.375rem; }
  @keyframes kx-marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
  .kx-logo { display: inline-flex; align-items: center; gap: 0.375rem; height: 52px; color: #FFFFFF; text-decoration: none; opacity: 0.85;
    transition: transform 200ms cubic-bezier(.2,.7,.2,1), opacity 200ms ease; }
  .kx-logo:hover, .kx-logo:focus-visible { transform: scale(1.18); opacity: 1; }
  .kx-logo, .kx-logo:hover, .kx-logo:visited, .kx-logo:focus-visible { color: #FFFFFF !important; }   /* 사이트 공통 링크 색(마우스 올림 검정)을 덮음 */
  .kx-logo img { height: 34px; width: auto; display: block; filter: brightness(0) invert(1); }   /* 짙은 바탕 — 로고를 흰색으로 */
  .kx-logo-shopify span { font-size: 1.5rem; font-weight: 800; font-style: italic; letter-spacing: -0.02em; }
  @media (prefers-reduced-motion: reduce) {
    .kx-logo { transition: none; }
    .kx-logo-track { animation: none; width: auto; justify-content: center; }
    .kx-logo-set { flex-wrap: wrap; justify-content: center; gap: 3rem; padding-right: 0; }
    .kx-logo-set > [aria-hidden] { display: none; }
    .kx-logo-set + .kx-logo-set { display: none; }
    .kx-logo-row { -webkit-mask-image: none; mask-image: none; }
  }

  /* 2·4·5. 펼치는 상자 */
  .kx-sec { padding: clamp(2.5rem,6vw,4.5rem) 0 0; }
  .kx-sec + .kx-sec { padding-top: 5px; }   /* 카드끼리 5px, 모서리 각지게(11/27 오너) */
  .kx-box { display: grid; grid-template-columns: 73fr 27fr; min-height: clamp(22rem,42vw,30rem); border-radius: 0; overflow: hidden;
    border: 0; background: #FFFFFF; transition: grid-template-columns 420ms cubic-bezier(.2,.7,.2,1); }
  .kx-box.kx-panel-first { grid-template-columns: 27fr 73fr; }
  .kx-box.is-open { grid-template-columns: 43fr 57fr; }
  .kx-box.kx-panel-first.is-open { grid-template-columns: 57fr 43fr; }
  .kx-panel-first .kx-panel { order: -1; }
  /* 목록 칸: 설명이 길어 상자가 아래로 늘어나도 목록 줄은 제자리(마우스 아래 줄이 움직이면 다른 줄이 열린다) */
  .kx-listcol { background: var(--kx-c); }
  .kx-list { list-style: none; margin: 0; padding: clamp(2rem,5vw,4rem) clamp(1.5rem,4vw,3.5rem); min-height: clamp(22rem,42vw,30rem); box-sizing: border-box;
    display: flex; flex-direction: column; justify-content: center; gap: clamp(1rem,2.4vw,1.75rem); }
  .kx-item { all: unset; box-sizing: border-box; cursor: pointer; font-size: clamp(1.375rem,2.7vw,2.125rem); font-weight: 800; color: ${C.ink};
    line-height: 1.25; transition: color 200ms ease; word-break: keep-all; }
  .kx-item:focus-visible { outline: 2px solid ${C.ink}; outline-offset: 4px; border-radius: 4px; }
  .kx-key { font-size: 1.5em; text-decoration: underline; text-decoration-thickness: 3px; text-underline-offset: 6px; letter-spacing: -0.02em; }
  .kx-box.is-open .kx-item { color: rgba(15,23,42,.28); }
  .kx-box.is-open .kx-item[aria-expanded="true"] { color: ${C.ink}; }
  .kx-panel { position: relative; display: flex; align-items: center; justify-content: center; padding: clamp(2rem,5vw,3.5rem) clamp(1.5rem,4vw,3rem); }
  /* 큰 글자는 세로로 눕혀(시계 방향 90°) 색 칸 쪽 가장자리에 붙인다(11/27 오너 시안) */
  .kx-box:not(.is-open) .kx-panel { justify-content: flex-start; padding-left: 0; padding-right: 0; }
  .kx-panel-first:not(.is-open) .kx-panel { justify-content: flex-end; }
  .kx-word { writing-mode: vertical-rl; font-size: clamp(5rem,11vw,9.5rem); line-height: 0.82; font-weight: 800; color: var(--kx-w);
    letter-spacing: -0.02em; white-space: nowrap; overflow-wrap: normal; word-break: normal; margin-left: var(--kx-pull, 0); }
  /* how는 180° 돌려(아래→위로 읽힘) 글자 바닥이 오른쪽 분홍 칸에 닿게 */
  .kx-panel-first .kx-word { transform: rotate(180deg); margin-left: 0; margin-right: var(--kx-pull, 0); }
  .kx-box.is-open .kx-word { display: none; }
  /* 고정 줄: 미리 보기 땐 '누르면 고정돼요', 고정되면 '닫기 ✕' */
  .kx-pinbar { display: none; position: absolute; top: 0.875rem; right: 1rem; align-items: center; gap: 0.5rem; font-size: 0.8125rem; color: #64748B; }
  .kx-panel-first .kx-pinbar { right: auto; left: 1rem; }
  .kx-box.is-open .kx-pinbar { display: flex; }
  .kx-close { all: unset; cursor: pointer; padding: 0.375rem 0.75rem; border: 1px solid #CBD5E1; border-radius: 999px; font-size: 0.8125rem; font-weight: 600; color: ${C.ink}; background: #FFFFFF; }
  .kx-close:hover, .kx-close:focus-visible { background: ${C.ink}; border-color: ${C.ink}; color: #FFFFFF; }
  .kx-box:not(.is-pinned) .kx-close { display: none; }
  .kx-box.is-pinned .kx-pinhint { display: none; }
  .kx-box.is-open .kx-panel { padding-top: 3.25rem; }
  .kx-detail { width: 100%; animation: kx-in 320ms ease both; }
  .kx-detail p { margin: 0 0 1rem; font-size: 1.0625rem; line-height: 1.7; color: #1E293B; }
  .kx-detail ul { margin: 0; padding-left: 1.25rem; display: flex; flex-direction: column; gap: 1.1rem; }
  .kx-detail li { font-size: clamp(1rem,1.6vw,1.1875rem); font-weight: 700; line-height: 1.55; color: ${C.ink}; }
  .kx-detail .kx-key { font-size: 1em; text-decoration-thickness: 2px; text-underline-offset: 4px; }
  /* 글 모드(소제목·본문·강조·그래프) */
  .kx-rich { align-self: flex-start; }
  .kx-rich h3 { margin: 2.25rem 0 0.625rem; font-size: clamp(1.0625rem,1.5vw,1.25rem); font-weight: 800; line-height: 1.45; color: ${C.ink}; letter-spacing: -0.01em; word-break: keep-all; }
  .kx-rich h3:first-child { margin-top: 0; }
  .kx-rich p { margin: 0 0 0.75rem; font-size: 0.975rem; line-height: 1.75; color: #334155; word-break: keep-all; }
  .kx-rich .kx-em { margin: 0.875rem 0 0; padding: 0.75rem 1rem; background: var(--kx-c); font-size: 1rem; font-weight: 800; line-height: 1.55; color: ${C.ink}; }
  .kx-chart { margin: 1rem 0 0.25rem; }
  .kx-rich strong { font-weight: 800; color: ${C.ink}; }
  .kx-rich ul { margin: 0.25rem 0 0.875rem; padding-left: 1.25rem; display: block; }
  .kx-rich li { margin: 0 0 0.375rem; font-size: 0.975rem; font-weight: 400; line-height: 1.7; color: #334155; word-break: keep-all; }
  .kx-photo { margin: 1.25rem 0 1rem; }
  .kx-diagram { margin: 1.25rem 0 1.25rem; }
  .kx-diagram svg { display: block; width: 100%; height: auto; margin: 0 auto; font-family: inherit; }
  .kx-actions { display: flex; flex-wrap: wrap; gap: 0.625rem; margin: 1.5rem 0 0.5rem; }
  .kx-photo img { display: block; max-width: 100%; max-height: 440px; width: auto; height: auto; margin: 0 auto; }
  .kx-photo figcaption { margin-top: 0.5rem; font-size: 0.85rem; line-height: 1.5; color: #64748B; text-align: center; word-break: keep-all; }
  .kx-rich h4 { margin: 1.5rem 0 0.375rem; font-size: 0.975rem; font-weight: 800; line-height: 1.5; color: ${C.ink}; word-break: keep-all; }
  .kx-table { margin: 1rem 0 0.5rem; overflow-x: auto; }
  .kx-table table { width: 100%; border-collapse: collapse; font-size: 0.875rem; line-height: 1.55; word-break: keep-all; }
  .kx-table th, .kx-table td { padding: 0.625rem 0.625rem; text-align: left; vertical-align: top; border-bottom: 1px solid #E2E8F0; color: #334155; }
  .kx-table thead th { font-weight: 800; color: ${C.ink}; border-bottom: 2px solid ${C.ink}; }
  .kx-table thead td { border-bottom: 2px solid ${C.ink}; }
  .kx-table tbody th { font-weight: 700; color: ${C.ink}; white-space: nowrap; }
  .kx-table th:last-child, .kx-table td:last-child { background: var(--kx-c); color: ${C.ink}; font-weight: 600; }
  .kx-table thead th:last-child { font-weight: 800; }
  /* 두 칸 표(비교가 아닌 항목·설명 표)는 마지막 열 색 띠 없이 */
  .kx-table-plain th:last-child, .kx-table-plain td:last-child { background: none; color: #334155; font-weight: 400; }
  .kx-table-plain thead th:last-child, .kx-table-plain thead th { color: ${C.ink}; font-weight: 800; }
  .kx-shot { margin: 1.5rem 0 0.5rem; text-align: center; }
  .kx-shot img { display: inline-block; width: 100%; max-width: 300px; height: auto; border-radius: 12px; box-shadow: 0 12px 32px -14px rgba(15,23,42,.35); }
  .kx-chart figcaption { font-size: 0.875rem; font-weight: 700; color: #334155; margin-bottom: 0.5rem; }
  .kx-chart svg { display: block; width: 100%; height: auto; }
  .kx-legend { display: flex; flex-wrap: wrap; gap: 1rem; font-size: 0.8125rem; color: #334155; margin-top: 0.25rem; }
  .kx-legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 0.375rem; vertical-align: -1px; }
  @keyframes kx-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }

  /* 3. 피팅룸 */
  .kx-try { display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 2rem; background: ${C.green}; border-radius: 0;
    padding: clamp(2.5rem,6vw,4.5rem) clamp(1.5rem,5vw,4.5rem); }
  /* '신어보기' 크기 = what·how·why 큰 글자와 같게(11/26 오너) */
  .kx-try-word { margin: 0; font-size: clamp(2.5rem,6vw,4.75rem); font-weight: 800; color: rgba(15,23,42,.42); letter-spacing: -0.02em; line-height: 1; white-space: nowrap; }
  .kx-try-text { text-align: right; }
  .kx-try-text h2 { margin: 0; font-size: clamp(1.625rem,3.4vw,2.375rem); font-weight: 800; line-height: 1.3; color: ${C.ink}; letter-spacing: -0.02em; }
  .kx-try-text p { margin: 1rem 0 1.5rem; font-size: 1rem; font-weight: 600; color: #1E293B; }

  @media (max-width: 860px) {
    .kx-hero-grid { grid-template-columns: 1fr; }
    .kx-fit { justify-self: center; }
    .kx-try { grid-template-columns: 1fr; }
    .kx-try-text { text-align: left; }
  }
  @media (max-width: 719.98px) {
    /* 휴대폰: 목록 위, 설명 아래(누르면 펼침) */
    .kx-box, .kx-box.is-open, .kx-box.kx-panel-first, .kx-box.kx-panel-first.is-open { grid-template-columns: 1fr; min-height: 0; }
    .kx-panel-first .kx-panel { order: 0; }
    .kx-panel { min-height: 9rem; }
    .kx-list { min-height: 0; }
    .kx-box:not(.is-open) .kx-panel, .kx-panel-first:not(.is-open) .kx-panel { justify-content: center; }
    .kx-word, .kx-panel-first .kx-word { writing-mode: horizontal-tb; font-size: clamp(3rem,14vw,4.5rem); line-height: 1; margin: 0; transform: none; }
  }
</style>`;

// 동작: 마우스를 올리면 펼침, 상자에서 나가면 접힘. 누르기(휴대폰)·키보드는 그 줄을 열고 닫는다.
const JS = `<script>
(function () {
  document.querySelectorAll("[data-kx]").forEach(function (box) {
    // 마우스를 올리면 미리 보기(상자에서 나가면 닫힘), 누르면 고정(마우스가 나가도 그대로 — 닫기·같은 줄 다시 누르기·Esc로 닫음).
    // 휴대폰은 마우스 올리기가 없으니 누르면 바로 고정.
    var items = box.querySelectorAll(".kx-item"), details = box.querySelectorAll(".kx-detail"), pinned = null, cur = null;
    var hover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    function show(i, pin) {
      var was = box.classList.contains("is-open");
      cur = i; pinned = i !== null && pin ? i : null;
      box.classList.toggle("is-open", i !== null);
      box.classList.toggle("is-pinned", pinned !== null);
      items.forEach(function (b) { b.setAttribute("aria-expanded", String(b.getAttribute("data-i") === String(i))); });
      details.forEach(function (d) { d.hidden = d.getAttribute("data-i") !== String(i); });
      // 닫혀서 글이 줄면 상자 머리가 화면 위로 사라질 수 있다 — 상자 처음으로 돌려놓기
      if (was && i === null && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start" });
      // 휴대폰: 설명이 목록 아래에 열리니 화면 밖이면 보이게
      if (!hover && i !== null) {
        var d = box.querySelector('.kx-detail[data-i="' + i + '"]'), r = d && d.getBoundingClientRect();
        if (r && r.top > window.innerHeight - 80) d.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    items.forEach(function (b) {
      var i = b.getAttribute("data-i");
      if (hover) b.addEventListener("mouseenter", function () { if (pinned === null) show(i, false); });
      b.addEventListener("click", function () { show(pinned === i ? null : i, pinned !== i); });
      // 키보드로 왔을 때만 연다(누르기는 focus와 click이 같이 와서 열자마자 닫힌다)
      b.addEventListener("focus", function () { try { if (b.matches(":focus-visible") && pinned === null) show(i, false); } catch (e) {} });
    });
    box.querySelector(".kx-close").addEventListener("click", function () {
      var back = box.querySelector('.kx-item[data-i="' + cur + '"]'); show(null, false); if (back) back.focus({ preventScroll: true });
    });
    box.addEventListener("keydown", function (e) { if (e.key === "Escape" && cur !== null) show(null, false); });
    if (hover) box.addEventListener("mouseleave", function () { if (pinned === null) show(null, false); });
  });
  // 세로 큰 글자를 색 칸 벽에 딱 붙인다: 줄 상자와 글자 바닥선 사이 틈을 재서 그만큼 당김(em 단위라 크기가 바뀌어도 맞음)
  function pull() {
    document.querySelectorAll(".kx-word").forEach(function (w) {
      try {
        var cs = getComputedStyle(w), c = document.createElement("canvas").getContext("2d");
        c.font = cs.fontWeight + " 100px " + cs.fontFamily;
        var m = c.measureText(w.textContent), lh = parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) * 100;
        if (!m.fontBoundingBoxDescent || !lh) return;
        var boxDesc = m.fontBoundingBoxDescent - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent - lh) / 2;
        // 글자 바닥선을 벽에 맞춘다 — why의 y 꼬리처럼 내려가는 획은 같은 색 벽 속으로 묻힌다(11/27 오너 시안)
        w.style.setProperty("--kx-pull", (-boxDesc / 100) + "em");
      } catch (e) {}
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pull); else pull();
  var fit = document.querySelector("[data-kx-fit]");
  if (fit) {
    var imgs = fit.querySelectorAll(".kx-fit-feet img"), labels = fit.querySelectorAll(".kx-fit-size span"),
        arrows = fit.querySelectorAll(".kx-fit-arrow"), cur = imgs.length - 1;
    function go(n) {
      cur = Math.max(0, Math.min(imgs.length - 1, n));
      imgs.forEach(function (im, i) { im.classList.toggle("is-on", i === cur); if (i === cur) im.removeAttribute("aria-hidden"); else im.setAttribute("aria-hidden", "true"); });
      labels.forEach(function (s, i) { s.hidden = i !== cur; });
      arrows[0].disabled = cur === 0; arrows[1].disabled = cur === imgs.length - 1;
    }
    arrows.forEach(function (a) { a.addEventListener("click", function () { go(cur + Number(a.getAttribute("data-d"))); }); });
    go(cur);
  }
})();
</script>`;

module.exports = { build, parse };
