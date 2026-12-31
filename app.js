(() => {
const $ = s => document.querySelector(s), INK = "#170906", MARK = "#a5301f", GOLD = "#fbe3ae", RICE = "#f4ecdd";
const KAI = 'Kai,KaiMore,"Kaiti SC",STKaiti,"Songti SC","Noto Serif SC",serif', BRUSH = 'Brush,Kai,KaiMore,"Kaiti SC",serif';
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- 只记三样：声音开关、他/她/TA、抽过哪些。存不了也照样能玩 ---------- */
const mem = { snd: false, who: "他", used: [] };
try {
  const v = JSON.parse(localStorage.getItem("xnq") || "{}");
  if (typeof v.snd === "boolean") mem.snd = v.snd;
  if (["他", "她", "TA"].includes(v.who)) mem.who = v.who;
  if (Array.isArray(v.used)) mem.used = [...new Set(v.used)].filter(n => SIGNS.some(s => s.id === n));
} catch (e) {}
const keep = () => { try { localStorage.setItem("xnq", JSON.stringify(mem)); } catch (e) {} };
const say = s => s.replace(/他/g, mem.who);                    // 他 → 她 / TA
const cells = s => say(s).replace(/「/g, "﹁").replace(/」/g, "﹂").match(/TA|[^]/gu) || []; // 竖排的一格一格
const byId = n => SIGNS.concat(HIDDEN).find(s => s.id === n);
const num = n => { const d = "零一二三四五六七八九"; return n < 11 ? (n === 10 ? "十" : d[n]) : (n < 20 ? "" : d[n / 10 | 0]) + "十" + (n % 10 ? d[n % 10] : ""); };
const label = s => s.level === "隐藏" ? s.name : "第" + num(s.id) + "签";
const grade = s => s.level + "签";

/* ---------- 状态 ---------- */
let sign = null, forHim = false;       // forHim：换签之后，这一支是替他抽的
let draft = { reply: "", name: "", mine: "", l1: "", l2: "" };
let state = "home", anims = [], t0 = 0, seen = mem.used.length > 0;
let forced = +new URLSearchParams(location.search).get("sign") || 0;   // 测试用：?sign=41 指定第一次抽到哪支
const T = 6400;

/* ---------- 画布：签纸 ---------- */
const pics = {};
const loadPic = k => new Promise(r => { const i = new Image(); i.onload = i.onerror = () => r(); i.src = ASSETS[k]; pics[k] = i; });
const TINT = { 上上: null, 上: "rgba(255,214,170,.05)", 中: "rgba(255,226,190,.10)", 下: "rgba(120,60,50,.09)", 下下: "rgba(90,50,50,.15)" };
function paper(cv, pic, w, h, k, s, frame) {                    // w、h 是红纸本身的大小，四周各留 16
  const g = cv.getContext("2d");
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, cv.width, cv.height); g.scale(k, k);
  g.drawImage(pics[pic], 0, 0, w + 32, h + 32);
  if (s && TINT[s.level]) { g.globalCompositeOperation = "source-atop"; g.fillStyle = TINT[s.level]; g.fillRect(0, 0, w + 32, h + 32); g.globalCompositeOperation = "source-over"; }
  g.strokeStyle = frame || INK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(27, 14); g.lineTo(27, h + 5); g.lineTo(w + 5, h + 5); g.lineTo(w + 5, 14); g.stroke();
  return g;
}
function glyph(g, c, x, y, z, font, color) {                    // 一个字，x 是中线，y 是上沿
  g.font = `${c === "TA" ? z * .72 : z}px ${font}`; g.fillStyle = color; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(c, x, y + z * .53);
}
// 签名：两个字竖排；四个字排成两列。返回每个字的位置
function nameCells(name, cx, y, z, narrow) {
  const a = cells(name);
  if (a.length <= 2) return a.map((c, i) => [c, cx, y + i * z, z]);
  if (narrow) return a.map((c, i) => [c, cx, y + i * z * 2 / a.length, z * 2 / a.length]);
  const s = z * .62, half = Math.ceil(a.length / 2);
  return a.map((c, i) => [c, cx + (i < half ? s / 2 : -s / 2), y + (z * 2 - half * s) / 2 + (i % half) * s, s]);
}
// 签文：按标点分列，从右到左
function textCells(text, cx, y, z, gap, colGap, maxH) {
  const cols = say(text).split(/[，。]/).filter(Boolean).map(cells), n = Math.max(...cols.map(c => c.length));
  const step = Math.min(z * (1 + gap), maxH / n), s = step / (1 + gap), W = (cols.length - 1) * colGap;
  return cols.map((c, i) => c.map((ch, j) => [ch, cx + W / 2 - i * colGap, y + j * step, s]));
}

/* ---------- 看签页上的字：每个字单独一格，不用竖排模式（iPhone 会把竖排的单字切掉一半） ---------- */
let chars = [];
function put(c, x, y, z, font, at, color) {
  const s = document.createElement("div"); s.className = "c w"; s.textContent = c;
  const f = c === "TA" ? z * .72 : z;
  s.style.cssText = `left:${x - z}px;top:${y - z / 2}px;width:${2 * z}px;height:${2 * z}px;line-height:${2 * z}px;font-size:${f}px;font-family:${font};color:${color}`;
  $("#words").append(s); chars.push([s, at]);
}
function layout(s) {
  $("#words").textContent = ""; chars = [];
  const hid = s.level === "隐藏", C = hid ? GOLD : INK, late = hid ? 350 : 0;
  paper($("#paper"), "paper", 188, 716, 3, s, hid ? GOLD : INK);
  if (hid) {
    if (s.id === 62) nameCells(s.name, 195, 112, 118).forEach((c, i) => put(...c, BRUSH, 4650 + late + i * 170, C));
    textCells(s.text, 195, s.id === 62 ? 390 : 232, s.id === 62 ? 24 : 27, .2, 56, 300).forEach((col, i) => col.forEach((c, j) => put(...c, KAI, 4900 + late + i * 260 + j * 60, C)));
  } else {
    const g = [...grade(s)];
    g.forEach((c, i) => put(c, 195 + (i - (g.length - 1) / 2) * 24.7, 76, 19, KAI, 4600 + i * 55, C));
    nameCells(s.name, 195, 112, 118).forEach((c, i) => put(...c, BRUSH, 4650 + i * 130, C));
    const three = s.text.split(/[，。]/).filter(Boolean).length > 2;
    textCells(s.text, 195, 384, 24, .16, three ? 50 : 62, 204).forEach((col, i) => col.forEach((c, j) => put(...c, KAI, 4850 + i * 150 + j * 55, C)));
    for (const [h, t, x, at] of [["宜", s.yi, 335, 5150], ["忌", s.ji, 55, 5400]]) {
      put(h, x, 436, 22, KAI, at, MARK);
      cells(t).forEach((c, j) => put(c, x, 480 + j * 19, 17, KAI, at + 80 + j * 50, INK));
    }
  }
  const alt = hid ? s.text : `${grade(s)}，${s.name}。${s.text}宜：${s.yi}。忌：${s.ji}。`;
  $("#words").setAttribute("role", "img"); $("#words").setAttribute("aria-label", say(alt));
  $("#ask").textContent = s.id === 61 ? "写上去" : s.id === 62 ? say("替他抽一支") : forHim ? say("我来替他解签") : say("让他来解签");
  $("#again").hidden = s.id === 62;
}

/* ---------- 动画：每个元素一条完整时间线，跳过时直接走到结尾；只动 transform 和 opacity ---------- */
const E = { in: "cubic-bezier(.5,0,.9,.5)", out: "cubic-bezier(.15,.6,.35,1)", io: "cubic-bezier(.45,0,.55,1)" };
const m = s => ({ transform: s }), o = v => ({ opacity: v });
function tr(el, k) {
  const f = k.map(([t, p, e]) => ({ ...p, offset: t / T, easing: e || "linear" }));
  if (k[0][0] > 0) f.unshift({ ...k[0][1], offset: 0 });
  const l = k[k.length - 1]; if (l[0] < T) f.push({ ...l[1], offset: 1 });
  anims.push(el.animate(f, { duration: T, fill: "both" }));
}
function build(hid) {
  tr($("#title"), [[0, m("translateY(0)"), E.in], [420, m("translateY(-340px)")]]);
  tr($("#home"), [[0, o(1)], [160, o(0)]]);
  const u0 = 4320, u1 = hid ? 5330 : 4980;                      // 隐藏签展开慢一点
  tr($("#win"), [[0, m("translateY(-748px)")], [u0, m("translateY(-748px)"), E.out], [u1, m("translateY(0px)")]]);
  tr($("#sheet"), [[0, m("translateY(748px)")], [u0, m("translateY(748px)"), E.out], [u1, m("translateY(0px)")]]);
  tr($("#roll"), [[0, { transform: "translateY(0px) scaleY(1.5)", opacity: 0 }], [u0, { transform: "translateY(0px) scaleY(1.5)", opacity: 1 }, E.out], [u1, { transform: "translateY(740px) scaleY(.4)", opacity: 1 }], [u1 + 90, { transform: "translateY(740px) scaleY(.1)", opacity: 0 }]]);
  tr($("#hang"), [[0, m("scaleY(1)")], [u1 - 60, m("scaleY(1)"), E.out], [u1 + 90, m("scaleY(1.016)"), E.io], [u1 + 240, m("scaleY(.995)"), E.io], [u1 + 380, m("scaleY(1)")], [6010, m("scaleY(1)")], [6050, m("translateY(3px)")], [6110, m("translateY(-1px)")], [6170, m("translateY(0)")]]);
  for (const [s, t] of chars) tr(s, [[0, { opacity: 0, transform: "scale(.93)" }], [t, { opacity: 0, transform: "scale(.93)" }, E.out], [Math.min(T, t + 420), { opacity: 1, transform: "scale(1)" }]]);
  tr($("#seal"), [[0, { opacity: 0, transform: "scale(1.9) rotate(-5deg)" }], [5850, { opacity: 0, transform: "scale(1.9) rotate(-5deg)" }, E.in], [6010, { opacity: 1, transform: "scale(.96) rotate(0deg)" }, E.out], [6120, { opacity: 1, transform: "scale(1) rotate(0deg)" }]]);
  tr($("#acts"), [[0, o(0)], [6150, o(0)], [T, o(1)]]);
}
function clearAnims() { const a = anims; anims = []; a.forEach(x => { x.finished.catch(() => {}); x.cancel(); }); }
const now = () => state === "home" ? 0 : state === "run" ? Math.min(T, performance.now() - t0) : T;
const born = performance.now();
let sway = 0;                                                   // 开了摇一摇以后，签筒跟着手机轻轻晃
(function loop() {
  if (!document.hidden && !$("#view").hidden && state !== "read") SCENE.draw(now(), still ? 0 : performance.now() - born + sway);
  requestAnimationFrame(loop);
})();

function shake() {
  if (state !== "home" && state !== "read") return;
  const f = byId(forced); forced = 0;
  const s = f || DRAW.next(mem.used, { noHidden: forHim });
  if (f && f.level !== "隐藏" && !mem.used.includes(f.id)) mem.used.push(f.id);
  keep(); run(s, false);
}
function run(s, instant) {
  clearAnims(); clearSounds(); sign = s; draft = { reply: "", name: draft.name, mine: "", l1: "", l2: "" };
  mark("read"); layout(s); SCENE.label(s.id === 61 ? "" : label(s)); SCENE.gold(s.level === "隐藏" ? 1 : 0);
  $("#acts").style.visibility = "hidden"; $("#tap").hidden = false;
  state = "run"; t0 = performance.now(); build(s.level === "隐藏");
  const mine = anims;
  Promise.all(mine.map(a => a.finished)).then(() => { if (mine === anims) finish(); }).catch(() => {});
  if (instant || still) {
    mine.forEach(a => a.finish());
    if (!instant) for (const q of ["#words", "#hang"]) $(q).animate([{ opacity: 0 }, { opacity: 1 }], 500);
  } else sounds();
}
function finish() { state = "read"; seen = true; SCENE.draw(T); $("#acts").style.visibility = "visible"; $("#tap").hidden = true;
  document.fonts.load("20px KaiMore", "们").catch(() => {}); }           // 趁她看签，先把常用字下好
function skip() { if (state === "run" && seen) { clearSounds(); anims.forEach(a => a.finish()); } }
$("#tap").addEventListener("click", () => state === "home" ? shake() : skip());
$("#tap").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("#tap").click(); } });
const again = () => { forHim = false; show("view"); shake(); };
$("#again").addEventListener("click", again); $("#more").addEventListener("click", again);

/* ---------- 刷新不丢签：当前这支记在网址的 # 后面（只有编号，没有她写的字） ---------- */
function mark(p) { try { history.replaceState(null, "", location.pathname + location.search + (sign ? `#${sign.id}${forHim ? "h" : ""}${p === "form" ? "w" : ""}` : "")); } catch (e) {} }

/* ---------- 换页 ---------- */
function show(id) {
  $("#toast").classList.remove("on");
  for (const p of ["view", "form", "share"]) $("#" + p).hidden = p !== id;
  document.documentElement.style.background = document.body.style.background = id === "share" ? "#dccdb4" : "";
  document.body.scrollTop = 0; window.scrollTo(0, 0); if (id !== "view") $("#" + id).scrollTop = 0;
}
let toastT; function toast(s) { const e = $("#toast"); e.textContent = s; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 2600); }

/* ---------- 复制 ---------- */
async function copy(text, okMsg) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {}
  if (!ok) {
    const a = document.createElement("textarea"); a.value = text; a.readOnly = true; a.style.cssText = "position:fixed;left:0;top:0;opacity:0;font-size:16px";
    document.body.append(a); a.select(); a.setSelectionRange(0, text.length);
    try { ok = document.execCommand("copy"); } catch (e) {} a.remove();
  }
  if (ok) toast(okMsg);
  else { $("#manual").hidden = false; const a = $("#mText"); a.value = text; a.focus({ preventScroll: true }); a.setSelectionRange(0, text.length); }
}
$("#mOk").addEventListener("click", () => { $("#manual").hidden = true; });
const card = s => say(`【${grade(s)} · ${s.name}】\n${s.text}\n宜：${s.yi}　忌：${s.ji}`);
const words = {
  ask: s => `我在新年签筒里替我们俩摇了一支签：\n${card(s)}\n\n你来替我解这支签。用你平时跟我说话的口气，别像算命先生，也别写成祝福模板。说说这支签放在我们俩身上是什么意思，再告诉我新的一年你打算怎么对我。80 字以内，直接说，不用标题。`,
  him: s => `我在新年签筒里替你摇了一支签：\n${card(s)}\n\n这支我来替你解：\n${draft.mine.trim()}\n\n听完回我一句。用你平时跟我说话的口气，80 字以内，直接说，不用标题。`,
  blank: () => `我在新年签筒里摇到一支空签，签纸上没有字，今年由我们自己写。\n我写的是：${draft.l1.trim()}\n\n你来接下一句，拼成我们俩的签文。14 个字以内，只写这一句，不用解释。`,
};

/* ---------- 填字的页面 ---------- */
function field(tag, key, text, ph, max) {
  const l = document.createElement("label"), e = document.createElement(tag); l.textContent = text;
  e.placeholder = ph; e.maxLength = max; e.value = draft[key]; if (tag === "input") { e.type = "text"; e.className = "line"; e.autocomplete = "off"; e.enterKeyHint = "done"; }
  e.dataset.k = key; e.addEventListener("input", () => { draft[key] = e.value; }); l.append(e); $("#fields").append(l); return e;
}
function copyBtn(text, fn) { const b = document.createElement("button"); b.type = "button"; b.className = "copy"; b.textContent = text; b.addEventListener("click", fn); $("#fields").append(b); return b; }
function openForm() {
  const s = sign, hid = s.level === "隐藏"; $("#fields").textContent = ""; $("#fTip").textContent = "";
  const g = paper($("#mini"), "title", 104, 296, 252 / 136 * 1, s, hid ? GOLD : INK);
  nameCells(s.name, 68, 98, 66, true).forEach(([c, x, y, z]) => glyph(g, c, x, y, z, BRUSH, hid ? GOLD : INK));
  if (!hid) [...grade(s)].forEach((c, i, a) => glyph(g, c, 68, 246 + i * 19 - (a.length - 2) * 4, 16, KAI, INK));
  if (s.id === 61) {
    $("#fTitle").textContent = "今年的签\n你们自己写"; field("input", "l1", "你写一句", "14 个字以内", 14);
    copyBtn(say("复制，请他接一句"), () => draft.l1.trim() ? copy(words.blank(), say("复制好了，去发给他")) : toast("先写上你的那一句"));
    field("input", "l2", say("他写的一句"), say("把他接的那句贴在这里"), 14);
  } else if (forHim) {
    $("#fTitle").textContent = say("这支是他的\n你来替他解"); field("textarea", "mine", "你的解法", "这支签放在他身上，是什么意思？".replace("他", mem.who), 200).style.height = "120px";
    copyBtn(say("复制，发给他"), () => draft.mine.trim() ? copy(words.him(s), say("复制好了，去发给他")) : toast("先写一句你的解法"));
    field("textarea", "reply", say("他听完回的话"), "贴在这里", 600).style.height = "120px";
    field("input", "name", say("署名"), say("他的名字，可以不填"), 12);
  } else {
    $("#fTitle").textContent = say("把他的话\n贴回来");
    field("textarea", "reply", say("他的解签"), "长按这里，粘贴", 600);
    copyBtn("再复制一次", () => copy(words.ask(s), say("复制好了，去发给他")));
    field("input", "name", "署名", say("他的名字，可以不填"), 12);
  }
  $("#fGo").textContent = "盖章，出图"; show("form"); mark("form");
}
$("#ask").addEventListener("click", () => {
  if (sign.id === 62) { forHim = true; shake(); return; }
  const s = sign; openForm();
  if (s.id !== 61 && !forHim) copy(words.ask(s), say("复制好了，去发给他，再把回复贴回来"));
});
$("#fBack").addEventListener("click", () => { show("view"); mark("read"); });

/* ---------- 出图：1080 × 1440 ---------- */
const split = s => { try { return [...new Intl.Segmenter("zh", { granularity: "grapheme" }).segment(s)].map(x => x.segment); } catch (e) { return Array.from(s); } };
const NOHEAD = "，。！？、；：」』）】》…—～,.!?;:)]}’”%";
const NOTAIL = "「『（【《([{‘“";
function wrap(g, text, W) {                                     // 中文逐字断行，英文单词不拆，标点不放行首
  const out = [];
  for (const para of text.replace(/\r\n?/g, "\n").replace(/\t/g, " ").split("\n")) {
    const tk = []; for (const c of split(para)) { const l = tk[tk.length - 1]; if (l && /^[\w'’@#&+\-./:]+$/.test(l) && /^[\w'’@#&+\-./:]$/.test(c)) tk[tk.length - 1] += c; else tk.push(c); }
    let line = [];
    const wid = a => g.measureText(a.join("")).width;
    for (let t of tk) {
      while (g.measureText(t).width > W) {                      // 特别长的英文或链接，硬拆
        if (line.length) { out.push(line.join("")); line = []; }
        const a = split(t); let n = a.length; while (n > 1 && g.measureText(a.slice(0, n).join("")).width > W) n--; out.push(a.slice(0, n).join("")); t = a.slice(n).join("");
      }
      if (!t || (t === " " && !line.length && out.length)) continue;
      if (line.length && wid([...line, t]) > W) {
        const next = [t];
        if (NOHEAD.includes(t)) while (line.length > 1) { const p = line.pop(); next.unshift(p); if (!NOHEAD.includes(p)) break; }
        while (line.length > 1 && NOTAIL.includes(line[line.length - 1])) next.unshift(line.pop());
        out.push(line.join("")); line = next;
      } else line.push(t);
    }
    out.push(line.join(""));
  }
  while (out.length > 1 && !out[out.length - 1].trim()) out.pop();
  return out;
}
function flow(g, text, x, y, W, H, max, min) {                  // 先缩小字号，再截断加省略号
  let z = max, L, lh;
  for (; ; z -= 1) { g.font = `${z}px ${KAI}`; L = wrap(g, text, W); lh = z * 1.62; if (L.length * lh <= H || z <= min) break; }
  const n = Math.max(1, Math.floor(H / lh));
  if (L.length > n) { L = L.slice(0, n); const a = split(L[n - 1]); while (a.length && g.measureText(a.join("") + "…").width > W) a.pop(); L[n - 1] = a.join("") + "…"; }
  g.fillStyle = INK; g.textAlign = "left"; g.textBaseline = "middle";
  const y0 = y + Math.max(0, (H - L.length * lh) / 2); L.forEach((l, i) => g.fillText(l, x, y0 + (i + .5) * lh));
  return { size: z, lines: L };
}
const K = 1080 / 356;                                           // 设计稿宽 356
async function poster(sealed) {
  const s = sign, hid = s.level === "隐藏", c = document.createElement("canvas"); c.width = 1080; c.height = 1440;
  const p = document.createElement("canvas"); p.width = 232 * K; p.height = 294 * K;
  const C = hid ? GOLD : INK, pg = paper(p, "card", 200, 262, K, s, C);
  if (hid) [[draft.l1, 146], [draft.l2, 86]].forEach(([t, x]) => { const a = cells(t.trim()), st = Math.min(27, 205 / a.length); a.forEach((ch, i) => glyph(pg, ch, x, 46 + i * st, st / 1.14, KAI, C)); });
  else {
    nameCells(s.name, 159, 52, 74, true).forEach(a => glyph(pg, ...a, BRUSH, C));
    const gr = [...grade(s)]; gr.forEach((ch, i) => glyph(pg, ch, 159, 216 + i * 15.6 - (gr.length - 2) * 4, 13, KAI, C));
    const three = s.text.split(/[，。]/).filter(Boolean).length > 2;
    textCells(s.text, 75, 62, 18, .16, three ? 28 : 38, 190).forEach(col => col.forEach(a => glyph(pg, ...a, KAI, C)));
  }
  const g = c.getContext("2d"); g.fillStyle = RICE; g.fillRect(0, 0, 1080, 1440);
  g.drawImage(p, 62 * K, -24 * K);
  if (!hid) for (const [h, t, x] of [["宜", s.yi, 317.5], ["忌", s.ji, 38.5]]) { glyph(g, h, x * K, 54 * K, 17 * K, KAI, MARK); cells(t).forEach((ch, i) => glyph(g, ch, x * K, (88 + i * 14.4) * K, 13 * K, KAI, INK)); }
  const X = 32 * K, W = 292 * K, top = 276 * K, H = 122 * K; let info;
  if (hid) { g.font = `${17 * K}px ${KAI}`; g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("空签上的字，是我们自己写的。", 540, 338 * K); }
  else if (forHim) { const h1 = 46 * K; flow(g, "我替" + mem.who + "解：" + draft.mine.trim(), X, top, W, h1, 44, 26); info = flow(g, mem.who + "说：" + draft.reply.trim(), X, top + h1 + 8 * K, W, H - h1 - 8 * K, 48, 26); }
  else info = flow(g, draft.reply.trim(), X, top, W, H, 56, 26);
  g.fillStyle = INK; g.textAlign = "left"; g.textBaseline = "middle"; g.font = `${14 * K}px ${KAI}`;
  const nm = draft.name.trim(); if (nm && !hid) g.fillText("—— " + nm, X, 420 * K, 230 * K);
  g.globalAlpha = .8; g.font = `${13 * K}px ${KAI}`; g.fillText("新年签 · " + label(s), X, 443 * K); g.globalAlpha = 1;
  if (sealed) g.drawImage(pics.seal, 274 * K, 404 * K, 50 * K, 50 * K);
  c.info = info; return c;
}
const blobOf = c => new Promise(r => { try { c.toBlob(b => r(b), "image/png"); } catch (e) { r(null); } });
let blob = null, urls = [], busy = false;
async function makeShare() {
  if (busy) return;
  if (sign.id === 61 ? !(draft.l1.trim() && draft.l2.trim()) : !draft.reply.trim()) { toast(sign.id === 61 ? "两句都写上，才能盖章" : say("先把他的话贴进来")); return; }
  if (forHim && !draft.mine.trim()) { toast("先写一句你的解法"); return; }
  busy = true;
  try {
    const all = Object.values(draft).join("") + "—·…" + mem.who;
    await Promise.race([Promise.all([`20px Kai`, `20px KaiMore`, `20px Brush`].map(f => document.fonts.load(f, all + "签").catch(() => {}))), new Promise(r => setTimeout(r, 8000))]);
    const [a, b] = [await blobOf(await poster(false)), await blobOf(await poster(true))];
    urls.forEach(u => URL.revokeObjectURL(u)); urls = []; blob = b;
    const src = async x => { const u = URL.createObjectURL(x); urls.push(u); return u; };
    const A = $("#imgA"), B = $("#imgB"), S = $("#stamp");
    A.src = await src(a); B.src = await src(b); await Promise.all([A, B].map(i => i.decode ? i.decode().catch(() => {}) : 0));
    $("#edit").textContent = sign.id === 61 ? "改一改" : say("改一改他的话");
    let can = false; try { can = !!navigator.canShare && navigator.canShare({ files: [new File([b], "a.png", { type: "image/png" })] }); } catch (e) {}
    $("#send").hidden = !can;
    show("share");
    if (still) B.animate([{ opacity: 0 }, { opacity: 1 }], 400);
    else {                                                      // 「啪」地盖一枚章，纸轻轻震一下
      B.animate([{ opacity: 0 }, { opacity: 0, offset: .99 }, { opacity: 1 }], { duration: 620 });
      S.animate([{ opacity: 0, transform: "scale(2.1) rotate(-6deg)" }, { opacity: 0, transform: "scale(2.1) rotate(-6deg)", offset: .55, easing: E.in }, { opacity: 1, transform: "scale(1)" }], { duration: 620 });
      $("#shot").animate([{ transform: "none" }, { transform: "translateY(4px) scale(.997)" }, { transform: "translateY(-1px)" }, { transform: "none" }], { duration: 170, delay: 610 });
      if (mem.snd) thud(.6, .9);
    }
  } catch (e) { toast("出图没成功，再点一次试试"); }
  busy = false;
}
$("#fGo").addEventListener("click", makeShare);
$("#edit").addEventListener("click", () => { openForm(); });
const inApp = /MicroMessenger|xhsdiscover|discover\/|QQ\/|Weibo/i.test(navigator.userAgent), ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent));
async function give() {
  try { await navigator.share({ files: [new File([blob], "新年签.png", { type: "image/png" })] }); return true; }
  catch (e) { return e && e.name === "AbortError"; }
}
$("#send").addEventListener("click", async () => { if (!await give()) toast("这里分享不了，长按图片试试"); });
$("#save").addEventListener("click", async () => {
  if (inApp) return toast("长按图片，选「保存图片」");
  if (ios) { if (!$("#send").hidden) { toast("选「存储图像」，就到相册里了"); if (await give()) return; } return toast("长按图片，选「存储到照片」"); }
  try { const a = document.createElement("a"); a.href = urls[1]; a.download = "新年签.png"; document.body.append(a); a.click(); a.remove(); toast("已经开始保存。没找到的话，长按图片"); }
  catch (e) { toast("长按图片保存"); }
});

/* ---------- 声音：全部用代码合成，默认关 ---------- */
let ac = null, live = [];
const audio = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) { ac = null; } return ac; };
function clack(at, f, v) {                                      // 竹签碰撞
  if (!ac) return; const t = ac.currentTime + at, n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * .05, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * .006));
  const q = ac.createBiquadFilter(), g = ac.createGain(); q.type = "bandpass"; q.frequency.value = f; q.Q.value = 5; g.gain.value = v; n.buffer = b; n.connect(q).connect(g).connect(ac.destination); n.start(t); live.push(n);
}
function thud(at, v) {                                          // 盖章
  if (!ac) return; const t = ac.currentTime + at, s = ac.createOscillator(), g = ac.createGain(); s.frequency.setValueAtTime(150, t); s.frequency.exponentialRampToValueAtTime(48, t + .12);
  g.gain.setValueAtTime(v * .7, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); s.connect(g).connect(ac.destination); s.start(t); s.stop(t + .2); live.push(s); clack(at, 700, v * .6);
}
function sounds() {
  if (!mem.snd || !audio()) return;
  for (let k = 0; k < 9; k++) for (let j = 0; j < 5; j++) clack(.43 + k * .23 + Math.random() * .1, 1500 + Math.random() * 1900, .25 + Math.random() * .35);
  clack(2.81, 1300, 1.1); clack(2.83, 2100, .6); clack(3.0, 1500, .5); clack(3.11, 1700, .25); thud(6.0, .8);
}
function clearSounds() { live.forEach(n => { try { n.stop(); } catch (e) {} }); live = []; }

/* ---------- 设置 ---------- */
function paint() {
  document.querySelectorAll("[data-who]").forEach(b => { b.classList.toggle("on", b.dataset.who === mem.who); b.setAttribute("aria-pressed", b.dataset.who === mem.who); });
  $("#snd").textContent = mem.snd ? "开" : "关"; $("#snd").classList.toggle("on", mem.snd); $("#snd").setAttribute("aria-label", "声音" + (mem.snd ? "开" : "关"));
}
document.querySelectorAll("[data-who]").forEach(b => b.addEventListener("click", () => { mem.who = b.dataset.who; keep(); paint(); }));
$("#snd").addEventListener("click", () => { mem.snd = !mem.snd; keep(); paint(); if (mem.snd && audio()) clack(0, 1800, .6); });

/* ---------- 摇一摇：要 HTTPS；iPhone 还要点按钮同意。不行就只用点的，不报错也不反复问 ---------- */
let hits = [], last = null;
function onMotion(e) {
  const a = e.accelerationIncludingGravity || e.acceleration; if (!a || a.x == null) return;
  if (last) {
    const d = Math.abs(a.x - last.x) + Math.abs(a.y - last.y) + Math.abs(a.z - last.z), t = performance.now();
    if (d > 16) { hits.push(t); hits = hits.filter(x => t - x < 900); }
    if (hits.length >= 4 && state === "home" && !$("#view").hidden) { hits = []; if (mem.snd) audio(); shake(); }
  }
  last = { x: a.x, y: a.y, z: a.z };
}
const motionOn = () => { let got = false; const ok = e => { const a = e.accelerationIncludingGravity; if (!got && a && a.x != null) { got = true; $("#hint").textContent = "摇一摇，或者点一下"; } onMotion(e); }; addEventListener("devicemotion", ok); };
if (window.isSecureContext && window.DeviceMotionEvent && navigator.maxTouchPoints > 0) {
  if (typeof DeviceMotionEvent.requestPermission === "function") {
    const b = $("#motion"); b.hidden = false;
    b.addEventListener("click", async () => { let r = ""; try { r = await DeviceMotionEvent.requestPermission(); } catch (e) {} b.hidden = true; if (r === "granted") motionOn(); });
  } else motionOn();
}

/* ---------- 开始 ---------- */
const fit = () => { const v = $("#view"), pad = parseFloat(getComputedStyle(v).paddingTop) || 0; $("#stage").style.transform = `scale(${Math.min(innerWidth / 390, (innerHeight - pad) / 800)})`; $("#stage").style.top = pad + "px"; };
addEventListener("resize", () => { if (!$("#view").hidden) fit(); }); fit(); paint();
$("#seal").src = $("#stamp").src = ASSETS.seal;
const fonts = Promise.all([document.fonts.load("20px Kai", "第签"), document.fonts.load("20px Brush", "签")]).catch(() => {});
Promise.all([...["paper", "title", "card", "seal"].map(loadPic), Promise.race([fonts, new Promise(r => setTimeout(r, 4000))])]).then(() => {
  const title = () => { const g = paper($("#title canvas"), "title", 104, 296, 3, null, INK); ["新", "年", "签"].forEach((c, i) => glyph(g, c, 68, 90 + i * 66, 66, BRUSH, INK)); };
  title(); SCENE.label("第一签"); fonts.then(() => { title(); if (state === "home") SCENE.label("第一签"); });
  const h = /^#(\d+)(h?)(w?)$/.exec(location.hash), s = h && !forced && byId(+h[1]);
  if (s) { forHim = !!h[2]; run(s, true); if (h[3] && s.id !== 62) setTimeout(openForm, 0); }
  document.documentElement.dataset.ready = "1";
});
})();
