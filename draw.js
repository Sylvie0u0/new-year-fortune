// 抽签：先抽等级，再从这个等级里抽一支没抽过的；一个等级抽完了，就把这个等级重新洗牌。
window.DRAW = (() => {
  const ODDS = { 上上: 25, 上: 40, 中: 27, 下: 6, 下下: 2 }; // 百分比，加起来 100
  const HIDDEN_RATE = 0.03;                                   // 隐藏签，每次约 3%
  const FIRST_OK = ["上上", "上", "中"];                       // 第一支保证中签或更好，也不出隐藏签
  const rand = () => {
    try { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; } catch (e) { return Math.random(); }
  };
  const pick = (a, r) => a[Math.floor(r() * a.length)];

  // used：已经抽过的编号（会被就地修改）。opt.noHidden：这次不出隐藏签。
  function next(used, opt = {}, r = rand) {
    const first = !used.length;
    if (!first && !opt.noHidden && r() < HIDDEN_RATE) return pick(window.HIDDEN, r);
    const levels = Object.keys(ODDS).filter(k => !first || FIRST_OK.includes(k));
    let x = r() * levels.reduce((s, k) => s + ODDS[k], 0), level = levels[levels.length - 1];
    for (const k of levels) { if (x < ODDS[k]) { level = k; break; } x -= ODDS[k]; }
    const all = window.SIGNS.filter(s => s.level === level);
    let left = all.filter(s => !used.includes(s.id));
    if (!left.length) {
      const last = used[used.length - 1];
      for (const s of all) used.splice(used.indexOf(s.id), 1);
      left = all.filter(s => s.id !== last || all.length === 1);
    }
    const s = pick(left, r);
    used.push(s.id);
    return s;
  }
  return { next, ODDS, HIDDEN_RATE };
})();
