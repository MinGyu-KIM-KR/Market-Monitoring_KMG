(() => {
// 공용 함수: 시리즈 읽기, 시점 비교, 차트
const DAY = 864e5, B0 = Date.UTC(1990, 0, 1);                      // 1990-01-01 월요일. 평일만 세는 공통 날짜축의 시작
const ixD = (t) => { const d = Math.floor((t - B0) / DAY), w = Math.floor(d / 7); return w * 5 + Math.min(d - w * 7, 4); };
const ix = (s) => ixD(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));
const N = ixD(Date.now()) + 6;
const DATE = new Array(N), ISO = new Array(N), YEAR = new Int16Array(N), DOY = new Float64Array(N);
for (let i = 0; i < N; i++) { const d = new Date(B0 + (Math.floor(i / 5) * 7 + i % 5) * DAY); DATE[i] = d; ISO[i] = d.toISOString().slice(0, 10); YEAR[i] = d.getUTCFullYear(); DOY[i] = Date.UTC(2000, d.getUTCMonth(), d.getUTCDate()); }
const uid = new WeakMap(); let uidN = 0;
const verOf = (rows) => { if (!rows) return 0; if (!uid.has(rows)) uid.set(rows, ++uidN); return uid.get(rows); };
const colC = new WeakMap();
// 데이터셋 한 열 -> 공통 날짜축 배열 (없는 날은 NaN)
const col = (ds, name) => {
  const d = dash.data(ds), rows = d.status === 'ok' ? d.data : null; if (!rows || !rows.length) return null;
  let m = colC.get(rows); if (!m) { m = {idx: rows.map((r) => ix(r.date)), c: {}}; colC.set(rows, m); }
  if (m.c[name] !== undefined) return m.c[name];
  if (!(name in rows[0])) return m.c[name] = null;
  const v = new Float64Array(N).fill(NaN);
  for (let i = 0; i < rows.length; i++) { const x = rows[i][name]; if (x !== null && x !== '' && x !== undefined && m.idx[i] >= 0 && m.idx[i] < N) v[m.idx[i]] = +x; }
  return m.c[name] = v;
};
// 데이터셋의 마지막 날짜 위치
const dsLast = (ds) => { const d = dash.data(ds), r = d.status === 'ok' ? d.data : null; return r && r.length ? ix(r[r.length - 1].date) : -1; };
const merge = (a, b) => { if (!a) return b; if (!b) return a; const v = a.slice(); for (let i = 0; i < N; i++) if (v[i] !== v[i]) v[i] = b[i]; return v; };
const map2 = (a, b, f) => { if (!a || !b) return null; const v = new Float64Array(N); for (let i = 0; i < N; i++) v[i] = f(a[i], b[i]); return v; };
const map1 = (a, f) => (a ? a.map(f) : null);
// 'krw:국고|3Y' 꼴의 이름으로 시리즈를 찾는다. 스왑 2.5Y는 2Y와 3Y의 평균
const memo = new Map();
const keep = (key, ds, fn) => { const k = key + '#' + ds.map((d) => verOf(dash.data(d).data)).join(','); if (memo.has(k)) return memo.get(k); if (memo.size > 900) memo.clear(); const v = fn(); memo.set(k, v); return v; };
const S = (id) => {
  const p = id.indexOf(':'), ds = id.slice(0, p), c = id.slice(p + 1);
  if (ds === 'govt') return keep(id, ['govt', 'govt_long'], () => merge(col('govt', c), col('govt_long', c)));
  if (ds === 'swap' && c.endsWith('|2.5Y')) { const a = col('swap', c); return a ? a : keep(id, ['swap'], () => map2(col('swap', c.replace('2.5Y', '2Y')), col('swap', c.replace('2.5Y', '3Y')), (x, y) => (x + y) / 2)); }
  return col(ds, c);
};
const mon = (t) => { const n = parseFloat(t), u = t.slice(-1); return u === 'Y' ? n * 12 : u === 'M' ? n : u === 'W' ? n * 7 / 30.4 : u === 'D' ? n / 30.4 : 999; };
const tensOf = (ds, g) => { const d = dash.data(ds); if (d.status !== 'ok' || !d.data.length) return []; return Object.keys(d.data[0]).filter((k) => k.startsWith(g + '|')).map((k) => k.slice(g.length + 1)); };
const addMonths = (d, m) => { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + m, 1)); const l = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate(); x.setUTCDate(Math.min(d.getUTCDate(), l)); return x; };
const lastIdx = (v) => { if (v) for (let i = N - 1; i >= 0; i--) if (v[i] === v[i]) return i; return -1; };
// 6번 '1일 전'은 나중에 넣은 것이라 번호는 끝이지만 화면에서는 현재 다음에 놓음(PAST 순서). 저장된 설정의 번호가 바뀌지 않게 함
const SNAP = ['현재', '1주 전', '1개월 전', '3개월 전', '6개월 전', '올해 첫날', '1일 전'], PAST = [6, 1, 2, 3, 4, 5];
// 기준일 i에서 비교 시점들의 목표 위치
const snapIdx = (i) => { const d = DATE[i]; return [i, ixD(+d - 7 * DAY), ixD(+addMonths(d, -1)), ixD(+addMonths(d, -3)), ixD(+addMonths(d, -6)), -1, i - 1]; };
const at = (v, j, tol = 8) => { for (let k = j; k >= 0 && k > j - tol; k--) if (v[k] === v[k]) return v[k]; return NaN; };
const firstOfYear = (v, i) => { const y = YEAR[i]; for (let k = ix(y + '-01-01'); k <= i; k++) if (v[k] === v[k]) return v[k]; return NaN; };
// 시점별 값 [현재, 1주 전, 1개월 전, 3개월 전, 6개월 전, 올해 첫날, 1일 전(직전 영업일 값)]
const snap = (v, i) => { if (!v) return SNAP.map(() => NaN); if (i === undefined) i = lastIdx(v); if (i < 0) return SNAP.map(() => NaN); const t = snapIdx(i); return t.map((j, k) => (k === 5 ? firstOfYear(v, i) : at(v, j))); };
// 최근 n년 백분위, 최저, 최고, 평균
const stat = (v, i, yrs = 1) => { const s = yrs ? ixD(+addMonths(DATE[i], -12 * yrs)) : 0, c = v[i]; let n = 0, lo = 0, mn = Infinity, mx = -Infinity, sum = 0, sq = 0; for (let j = Math.max(0, s); j <= i; j++) { const x = v[j]; if (x !== x) continue; n++; sum += x; sq += x * x; if (x < c - 1e-9) lo++; if (x < mn) mn = x; if (x > mx) mx = x; } const avg = sum / n, sd = n > 1 ? Math.sqrt(Math.max(0, (sq - n * avg * avg) / (n - 1))) : 0; return n < 2 ? {pct: null, n} : {pct: Math.round(100 * lo / (n - 1)), min: mn, max: mx, avg, sd, z: sd > 0 ? (c - avg) / sd : null, n}; };
const bad = (x) => x === null || x === undefined || isNaN(x);
const f1 = (x, d = 1) => (bad(x) ? '—' : (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}).replace('-', '−'));
const sg = (x, d = 1) => (bad(x) ? '—' : (x >= 0.5 * 10 ** -d ? '+' : '') + f1(x, d));
const cls = (x, d = 1) => (bad(x) || Math.abs(x) < 0.5 * 10 ** -d ? 'fl' : x > 0 ? 'up' : 'dn');
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const color = (i) => `var(--c${i % 8})`;
const legend = (items) => { const r = el('div', 'key'); r.style.flexWrap = 'wrap'; for (const [n, c, d] of items) { const a = el('span', 'lg'), i = el('i'); i.style.background = c; if (d) i.className = 'dot'; a.append(i, n); r.append(a); } return r; };

// 시리즈 색은 --c0(현재)부터 --c7까지. tone은 글자색과 배경색 사이의 회색
const ACC = 'var(--c0)', ink = (c) => `color-mix(in oklab,${c} 80%,var(--color-fg))`, tone = (p) => `color-mix(in oklab,var(--color-fg) ${p}%,var(--color-panel))`;
// 시간축 눈금: 짧으면 날짜, 1년 안팎이면 월, 길면 연도
const timeTicks = (a, b, n) => {
  const days = (b - a) / DAY, U = (y, m, d = 1) => new Date(Date.UTC(y, m, d));
  if (days <= 24) { const st = Math.max(1, Math.ceil(days / Math.min(n, 8))), o = []; for (let t = +a; t <= +b; t += st * DAY) o.push(new Date(t)); return [o, (d) => `${d.getUTCMonth() + 1}/${d.getUTCDate()}`, () => false]; }
  if (days <= 100) { const st = Math.max(1, Math.ceil(days / 7 / Math.min(n, 7))) * 7, o = []; for (let t = +a + ((8 - new Date(a).getUTCDay()) % 7) * DAY; t <= b; t += st * DAY) o.push(new Date(t)); return [o, (d) => `${d.getUTCMonth() + 1}/${d.getUTCDate()}`, () => false]; }
  const y0 = a.getUTCFullYear(), y1 = b.getUTCFullYear(), months = days / 30.4, o = [];
  if (months <= 40) { const st = [1, 2, 3, 6, 12].find((x) => months / x <= n) || 12; for (let y = y0; y <= y1; y++) for (let m = 0; m < 12; m += st) { const d = U(y, m); if (d >= a && d <= b) o.push(d); } return [o, (d) => (d.getUTCMonth() ? `${d.getUTCMonth() + 1}월` : String(d.getUTCFullYear())), (d) => !d.getUTCMonth()]; }
  const st = [1, 2, 3, 5, 10].find((x) => (y1 - y0 + 1) / x <= n) || 10; for (let y = y0; y <= y1; y++) if ((y1 - y) % st === 0) { const d = U(y, 0); if (d >= a) o.push(d); } return [o, (d) => String(d.getUTCFullYear()), () => true];
};
// 겹치지 않게 세로로 벌린 이름표 위치
const spread = (e, lo, hi, g = 14) => { e.sort((a, b) => a.y - b.y); for (let i = 0; i < e.length; i++) e[i].y = Math.max(e[i].y, i ? e[i - 1].y + g : lo); const over = e.length ? e[e.length - 1].y - hi : 0; if (over > 0) for (let i = e.length - 1; i >= 0; i--) e[i].y = Math.min(e[i].y, i === e.length - 1 ? hi : e[i + 1].y - g); return e; };

// 선 차트. series: [{name, color, w, dash, dot, tag(끝 이름표), back(마우스 강조 제외), pts: [[x, y]]}]
// o: avg 평균선, hilo 최고·최저 표시, area {pts: [[x, 하단, 상단]], name}
let gid = 0;
// 드래그 확대. 그래프 자리(화면/그리기 이름)마다 고른 구간을 기억해, 만기·국가를 바꿔도 같은 구간을 보여 줌. 기간 버튼이나 날짜를 바꾸면 풀림
const ZOOM = new Map(), zoomKey = (box) => { const d = box.closest('[data-draw]'); return d ? `${box.closest('[data-m]')?.dataset.m || box.closest('section')?.id || ''}/${d.dataset.draw}` : null; };
const zoomSig = (o) => { const p = dash.params(); return o.xt ? '' : [p.rg, p.rf, p.rt].join('|'); };   // 연도별 비교는 기간 선택과 무관
const zoomTag = (box) => { const z = ZOOM.get(zoomKey(box)); return z ? `${z.a}~${z.b}` : ''; };   // 확대가 바뀌면 다시 그리게 하는 표시
const zoomCut = (box, pts) => { const z = ZOOM.get(zoomKey(box)); if (!z || z.sig !== zoomSig({})) return pts; const q = pts.filter((p) => +p[0] >= z.a && +p[0] <= z.b); return q.length > 1 ? q : pts; };
const line = (box, o) => {
  box.replaceChildren();
  const W = box.clientWidth, H = o.h || 320;
  if (!W) return;
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';   // 값 상자·확대 버튼이 범례를 덮지 않게 그래프 안에 둠
  const zk = o.x || o.xgrid ? null : zoomKey(box), z0 = zk && ZOOM.get(zk); let Z = null;
  if (z0 && z0.sig !== zoomSig(o)) ZOOM.delete(zk);
  else if (z0) {
    const cut = (a) => a.filter((p) => +p[0] >= z0.a && +p[0] <= z0.b), last = (s, q) => (s.pill && q.length && q.at(-1) !== s.pts.at(-1) ? (o.split ? sg : f1)(q.at(-1)[1], o.dec ?? 1) : s.tag);   // 값 이름표는 확대 구간의 마지막 값으로
    const ser = o.series.map((s) => { const q = cut(s.pts); return {...s, pts: q, tag: last(s, q)}; });
    if (ser.some((s) => s.pts.length > 1)) {
      Z = z0; o = {...o, series: ser}; if (o.area) o.area = {...o.area, pts: cut(o.area.pts)};
      if (o.xt) { const d = [new Date(Z.a), new Date(Z.b)]; let t; o.xd = [Z.a, Z.b]; o.xt = (iw) => { t = timeTicks(d[0], d[1], Math.max(3, Math.floor(iw / 62))); return t[0]; }; o.xf = (k) => t[1](new Date(k)).replace(/^\d{4}$/, '1월'); }
    }
  }
  const all = o.series.flatMap((s) => s.pts);
  if (!all.length) { box.append(el('p', 'sub', '선택한 구간 값 없음')); return; }
  const svg = d3.select(box).append('svg').attr('height', H).attr('role', 'img').attr('aria-label', o.label || ''), width = (t, c) => { const q = svg.append('text').attr('class', c || null).text(t), w = q.node().getComputedTextLength(); q.remove(); return w; };
  const one0 = o.series.find((s) => s.pts.length), bd = o.band && one0 && one0.pts.length > 20 ? (() => { const a = d3.mean(one0.pts, (p) => p[1]), s = d3.deviation(one0.pts, (p) => p[1]); return s > 0 ? {a, s} : null; })() : null;
  let [lo, hi] = d3.extent([...all.map((p) => p[1]), ...(o.area ? o.area.pts.flatMap((p) => [p[1], p[2]]) : []), ...(bd ? [bd.a - 2 * bd.s, bd.a + 2 * bd.s] : [])]);
  if (o.zero && lo > 0 && lo < (hi - lo) * 0.6) lo = 0; if (o.zero && hi < 0 && -hi < (hi - lo) * 0.6) hi = 0;
  if (o.split) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
  const span = hi - lo || Math.abs(hi) * 0.02 || 1, m = {t: Z && !o.split ? 38 : 12, r: 14, b: 26, l: 40};
  const y = d3.scaleLinear([lo === 0 ? 0 : lo - span * (o.hilo ? 0.12 : 0.06), hi === 0 ? 0 : hi + span * (o.hilo ? 0.13 : 0.06)], [H - m.b, m.t]);
  const yt = y.ticks(H < 240 ? 3 : 5), yf = o.yf || ((v) => f1(v, Math.max(0, d3.precisionFixed(yt[1] - yt[0] || 1))));
  m.l = Math.ceil(Math.max(...yt.map((v) => width(yf(v))))) + 10;
  const tags = o.series.filter((s) => s.tag && s.pts.length); if (tags.length) m.r = Math.ceil(Math.max(...tags.map((s) => width(s.tag, 'tag')))) + 16;
  if (o.mg) { m.l = Math.max(m.l, o.mg.l); m.r = Math.max(m.r, o.mg.r); }   // 위 차트와 세로줄 맞춤
  const xs = all.map((p) => p[0]), num = o.x === 'num', x = (num ? d3.scaleLinear() : d3.scaleUtc()).domain(o.xd || d3.extent(xs, Number)).range([m.l, W - m.r]), iw = W - m.l - m.r;
  box._mg = {l: m.l, r: m.r, d: x.domain()};
  let xt, xf, major = () => false;
  if (o.xt) { xt = o.xt(iw); xf = o.xf; if (o.xgrid) major = () => true; } else [xt, xf, major] = timeTicks(x.domain()[0], x.domain()[1], Math.max(3, Math.floor(iw / 62)));
  svg.append('g').selectAll('line').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y).style('stroke', (d) => (d === 0 ? 'var(--cds-chart-reference)' : 'var(--cds-chart-grid)'));
  svg.append('g').selectAll('line').data(xt.filter((d) => major(d) && x(d) > m.l + 2)).join('line').attr('x1', x).attr('x2', x).attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-grid)');
  svg.append('g').selectAll('text').data(yt).join('text').attr('x', m.l - 8).attr('y', (d) => y(d) + 4).attr('text-anchor', 'end').text(yf);
  let px0 = -1e9; const xl = xt.map((d) => { const t = xf(d), w = width(t), c = Math.min(W - m.r - w / 2 + (tags.length ? 10 : 0), Math.max(m.l + w / 2 - 4, x(d))); return {d, t, w, c}; }).filter((q) => { if (q.c - q.w / 2 < px0 + 6) return false; px0 = q.c + q.w / 2; return true; });
  svg.append('g').selectAll('text').data(xl).join('text').attr('x', (q) => q.c).attr('y', H - 7).attr('text-anchor', 'middle').attr('class', (q) => (major(q.d) && !o.xgrid ? 'maj' : null)).text((q) => q.t);
  if (o.area) svg.append('path').attr('d', d3.area((p) => x(p[0]), (p) => y(p[1]), (p) => y(p[2]))(o.area.pts)).style('fill', 'var(--c7)').style('opacity', 0.2);
  const S0 = o.series.filter((s) => s.pts.length), one = S0[0], gen = d3.line((p) => x(p[0]), (p) => y(p[1])); if (o.step) gen.curve(d3.curveStepAfter); const genS = d3.line((p) => x(p[0]), (p) => y(p[1])).curve(d3.curveStepAfter), gp = (s) => (s.step ? genS : gen)(s.pts);
  if (o.avg && one.pts.length > 20) {
    const a = d3.mean(one.pts, (p) => p[1]); svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(a)).attr('y2', y(a)).style('stroke', tone(50)).style('stroke-dasharray', '5 4');
    o.avgY = [a, y(a)];
  }
  if (bd) {
    const yb = (k) => y(bd.a + k * bd.s), g = svg.append('g');
    for (const [k, op] of [[2, 0.07], [1, 0.1]]) g.append('rect').attr('x', m.l).attr('width', iw).attr('y', yb(k)).attr('height', Math.max(0, yb(-k) - yb(k))).style('fill', 'var(--c7)').style('opacity', op);
    for (const k of [2, 1, -1, -2]) g.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', yb(k)).attr('y2', yb(k)).style('stroke', 'var(--c7)').style('stroke-width', 1).style('stroke-dasharray', Math.abs(k) === 2 ? '2 3' : '4 3').style('opacity', 0.8);
    o.bandL = [2, 1, -1, -2].map((k) => [k, yb(k)]);
  }
  if (o.fill && !bd && one.pts.length > 1) {
    const id = 'g' + (++gid), g = svg.append('defs').append('linearGradient').attr('id', id).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1); g.append('stop').attr('offset', 0).style('stop-color', one.color).style('stop-opacity', 0.2); g.append('stop').attr('offset', 1).style('stop-color', one.color).style('stop-opacity', 0);
    svg.append('path').attr('d', d3.area((p) => x(p[0]), () => H - m.b, (p) => y(p[1])).curve(o.step ? d3.curveStepAfter : d3.curveLinear)(one.pts)).style('fill', `url(#${id})`);
  }
  if (o.split && one.pts.length > 1) {   // 0 위아래를 다른 색으로 채운 영역. split: [위 색, 아래 색]
    const id = 'g' + (++gid), df = svg.append('defs'), d = d3.area((p) => x(p[0]), () => y(0), (p) => y(p[1]))(one.pts);
    [[m.t, y(0) - m.t], [y(0), H - m.b - y(0)]].forEach(([a, h], i) => { df.append('clipPath').attr('id', id + i).append('rect').attr('x', m.l).attr('width', iw).attr('y', a).attr('height', Math.max(0, h)); svg.append('path').attr('d', d).attr('clip-path', `url(#${id + i})`).style('fill', o.split[i]).style('opacity', 0.32); });
  }
  const G0 = svg.append('g').selectAll('g').data(S0).join('g');
  G0.filter((s) => s.halo).append('path').attr('d', gp).style('fill', 'none').style('stroke', 'var(--color-panel)').style('stroke-width', (s) => (s.w || 2) + 2).style('stroke-linejoin', 'round');
  const P0 = G0.append('path').attr('d', gp).style('fill', 'none').style('stroke', (s) => s.color).style('stroke-width', (s) => s.w || 2).style('stroke-linejoin', 'round').style('stroke-linecap', 'round').style('stroke-dasharray', (s) => s.dash || null);
  for (const s of S0) {
    if (s.marks) svg.append('g').selectAll('circle').data(s.pts).join('circle').attr('cx', (p) => x(p[0])).attr('cy', (p) => y(p[1])).attr('r', 3).style('fill', s.color).style('stroke', 'var(--color-panel)').style('stroke-width', 1.5);
    if (s.dot) { const p = s.pts[s.pts.length - 1]; svg.append('circle').attr('cx', x(p[0])).attr('cy', y(p[1])).attr('r', 4.5).style('fill', s.color).style('stroke', 'var(--color-panel)').style('stroke-width', 2); }
  }
  // 최고·최저와 평균은 선 위에 바로 적는다
  if (o.hilo && one.pts.length > 5) {
    const mk = (p, up, lab) => { const cc = up ? 'var(--up)' : 'var(--dn)', t = `${lab} ${f1(p[1], o.dec ?? 1)}`, w = width(t, 'note'), cx = Math.max(m.l + w / 2 + 2, Math.min(W - m.r - w / 2 - 2, x(p[0]))); svg.append('circle').attr('cx', x(p[0])).attr('cy', y(p[1])).attr('r', 3).style('fill', 'var(--color-panel)').style('stroke', cc).style('stroke-width', 2); svg.append('text').attr('class', 'note').style('fill', cc).attr('x', cx).attr('y', y(p[1]) + (up ? -9 : y(p[1]) + 20 > H - m.b ? -10 : 18)).attr('text-anchor', 'middle').text(t); return cx; };
    const mx = d3.greatest(one.pts, (p) => p[1]), mn = d3.least(one.pts, (p) => p[1]); if (mx[1] - mn[1] > 1e-9) { mk(mx, true, '최고'); mk(mn, false, '최저'); }
  }
  if (o.avgY) { const t = `평균 ${f1(o.avgY[0], o.dec ?? 1)}`, w = width(t, 'note'), gap = (a) => { const c = one.pts.filter((p) => x(p[0]) >= a && x(p[0]) <= a + w); return c.length ? d3.min(c, (p) => Math.min(Math.abs(y(p[1]) - o.avgY[1] + 10), Math.abs(y(p[1]) - o.avgY[1] - 10))) : 99; }, xa = d3.range(m.l + (bd ? 78 : 4), W - m.r - w, 16), best = d3.greatest(xa, gap) ?? m.l + 4, c = one.pts.filter((p) => x(p[0]) >= best && x(p[0]) <= best + w), above = !c.length || d3.mean(c, (p) => y(p[1])) > o.avgY[1]; svg.append('text').attr('class', 'note').attr('x', best).attr('y', o.avgY[1] + (above ? -6 : 15)).text(t); }
  if (o.bandL) svg.append('g').selectAll('text').data(o.bandL).join('text').attr('class', 'note sdl').attr('x', m.l + 5).attr('y', (d) => d[1] - 4).text((d) => `${d[0] > 0 ? '+' : '−'}${Math.abs(d[0])}σ ${f1(bd.a + d[0] * bd.s, o.dec ?? 1)}`);
  const T0 = spread(tags.map((s) => ({s, y: y(s.pts[s.pts.length - 1][1])})), m.t + 2, H - m.b - 2);
  for (const d of T0) if (d.s.pill) { const w = width(d.s.tag, 'tag'); svg.append('rect').attr('x', W - m.r + 4).attr('y', d.y - 9.5).attr('width', w + 10).attr('height', 19).attr('rx', 6).style('fill', d.s.color); }
  const tg = svg.append('g').selectAll('text').data(T0).join('text').attr('class', 'tag').attr('x', W - m.r + 9).attr('y', (d) => d.y + 4).style('fill', (d) => (d.s.pill ? '#fff' : d.s.tagColor || ink(d.s.color))).text((d) => d.s.tag);
  // 마우스·터치: 세로선, 가장 가까운 선 강조, 값 목록
  const cur = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('display', 'none'), dots = svg.append('g'), tip = el('div', 'tip'); tip.hidden = true; box.append(tip);
  const keys = [...new Set(xs.map(Number))].sort((a, b) => a - b), maps = S0.map((s) => s.pts.map((p) => +p[0])), many = S0.filter((s) => !s.back).length > 2;
  const hl = (s) => { const on = s && many; G0.style('opacity', (q) => (!on || q === s ? 1 : 0.22)); P0.style('stroke-width', (q) => (on && q === s ? Math.max(2.4, q.w || 2) : q.w || 2)); tg.style('opacity', (q) => (!on || q.s === s ? 1 : 0.35)); };
  const move = (ev) => {
    const [px, py] = d3.pointer(ev, svg.node()), k = keys[d3.bisectCenter(keys, +x.invert(px))], tol = num ? 1e-6 : 4 * DAY, hit = [];
    S0.forEach((s, i) => { const j = d3.bisectCenter(maps[i], k); if (Math.abs(maps[i][j] - k) <= tol) hit.push([s, s.pts[j]]); });
    if (!hit.length) return;
    const near = d3.least(hit, (h) => Math.abs(y(h[1][1]) - py)), on = many && Math.abs(y(near[1][1]) - py) < 26 ? near[0] : null; hl(on);
    cur.style('display', null).attr('x1', x(k)).attr('x2', x(k));
    dots.selectAll('circle').data(hit).join('circle').attr('cx', (h) => x(h[1][0])).attr('cy', (h) => y(h[1][1])).attr('r', (h) => (h[0] === on || !many ? 4.5 : 3)).style('fill', (h) => h[0].color).style('stroke', 'var(--color-panel)').style('stroke-width', 1.5);
    tip.replaceChildren(el('b', '', o.tt(k, hit)));
    for (const [s, p] of o.sortTip ? [...hit].sort((a, b) => b[1][1] - a[1][1]) : hit) { const r = el('div', s === on ? 'on' : ''), n = el('span'), sw = el('i'); sw.style.background = s.color; n.append(sw, s.name); r.append(n, el('b', 'num', f1(p[1], o.dec ?? 1))); tip.append(r); }
    if (bd) { const h = hit.find((q) => q[0] === one); if (h) { const r = el('div', 'zrow'); r.append(el('span', '', '평균 대비'), el('b', 'num', `${sg((h[1][1] - bd.a) / bd.s, 2)}σ`)); tip.append(r); } }
    if (o.tipx) { const a = o.tipx(k); if (a) { const r = el('div'); r.append(el('span', '', a[0]), el('b', 'num', a[1])); tip.append(r); } }
    if (o.area?.tip) { const a = o.area.tip(k); if (a) { const r = el('div'); r.append(el('span', '', a[0]), el('b', 'num', a[1])); tip.append(r); } }
    tip.hidden = false; const tw = tip.offsetWidth, left = x(k) + 14 + tw > W ? x(k) - tw - 14 : x(k) + 14; tip.style.left = Math.max(0, Math.min(W - tw, left)) + 'px'; tip.style.top = '6px';
  };
  const out = () => { tip.hidden = true; cur.style('display', 'none'); dots.selectAll('circle').remove(); hl(null); };
  // 마우스로 가로로 끌면 그 구간만 확대, 두 번 누르거나 '원래대로'를 누르면 되돌림. 터치는 값 보기로만 씀
  const redraw = () => dash.draw(zk.slice(zk.indexOf('/') + 1)), reset = () => { ZOOM.delete(zk); redraw(); }, clampX = (ev) => Math.max(m.l, Math.min(W - m.r, d3.pointer(ev, svg.node())[0])); let g = null;
  const span2 = () => { const [a, b] = [g.a, g.b].sort((p, q) => p - q).map((v) => +x.invert(v)); return keys.filter((k) => k >= a && k <= b); };
  if (zk) {
    svg.style('cursor', 'crosshair').style('user-select', 'none');
    const sel = svg.append('rect').attr('y', m.t).attr('height', H - m.b - m.t).style('fill', 'var(--c0)').style('opacity', 0.14).style('pointer-events', 'none').style('display', 'none');
    const end = (ev, ok) => { if (!g) return; const q = g.on && ok ? span2() : []; g = null; sel.style('display', 'none'); out(); if (q.length > 2) { ZOOM.set(zk, {a: q[0], b: q.at(-1), sig: zoomSig(o)}); redraw(); } };
    svg.on('pointerdown.z', (ev) => { if (ev.button || ev.pointerType === 'touch') return; const p = clampX(ev); g = {a: p, b: p, on: false}; try { svg.node().setPointerCapture(ev.pointerId); } catch (e) { /* 이미 뗀 경우 */ } })
      .on('pointermove.z', (ev) => {
        if (!g) return; g.b = clampX(ev); if (Math.abs(g.b - g.a) > 5) g.on = true; if (!g.on) return;
        const l = Math.min(g.a, g.b), w = Math.abs(g.b - g.a), q = span2(); out(); sel.style('display', null).attr('x', l).attr('width', w); if (!q.length) return;
        tip.replaceChildren(el('b', '', `${o.tt(q[0], [])} ~ ${o.tt(q.at(-1), [])}`), el('div', '', q.length > 2 ? '놓으면 이 구간만 확대' : '구간이 너무 짧음')); tip.hidden = false; const tw = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(W - tw, l + w / 2 - tw / 2)) + 'px'; tip.style.top = '6px';
      }).on('pointerup.z', (ev) => end(ev, true)).on('pointercancel.z', (ev) => end(ev, false)).on('dblclick.z', () => { if (Z) reset(); });
    if (Z && !o.split) { const b = el('button', 'zb', `${o.tt(+x.domain()[0], [])} ~ ${o.tt(+x.domain()[1], [])}`); b.type = 'button'; b.append(el('b', '', '원래대로')); b.setAttribute('aria-label', '확대 풀기'); b.onclick = reset; b.style.left = m.l + 'px'; box.append(b); }
  }
  svg.on('pointermove', (ev) => { if (!g?.on) move(ev); }).on('pointerdown', move).on('pointerleave', () => { if (!g) out(); }); box._hl = (n) => hl(n ? S0.find((s) => s.name === n) : null);
};

const monthTicks = (iw) => d3.range(0, 12, iw > 460 ? 1 : iw > 240 ? 2 : 3).map((i) => Date.UTC(2000, i, 1));
// 올해부터 거꾸로 5년은 각자 색, 그보다 오래된 해는 회색
const yearColor = (y, cur) => (cur - y < 5 ? color(cur - y) : 'var(--c7)');
const yearsOf = (v) => { const s = new Set(); if (v) for (let i = 0; i < N; i++) if (v[i] === v[i]) s.add(YEAR[i]); return [...s]; };
// 연도별 겹쳐 보기. mode 'B'면 작년 이전을 범위와 평균으로 묶고, 'L'이어도 최근 5년보다 오래된 해는 범위로 묶는다
const overlay = (box, v, off, h, label, dec, mode = 'L', small = false) => {
  const Y = yearsOf(v), cur = Y[Y.length - 1], by = new Map(Y.map((y) => [y, []])), xd = [Date.UTC(2000, 0, 1), Date.UTC(2000, 11, 31)];
  if (v) for (let i = 0; i < N; i++) if (v[i] === v[i]) by.get(YEAR[i]).push([DOY[i], v[i]]);
  const on = Y.filter((y) => !off.includes(String(y))), old = on.filter((y) => (mode === 'B' ? y < cur : y < cur - 4)), grp = old.length > 1 ? old : [], lines = on.filter((y) => !grp.includes(y) || (mode === 'B' && y === cur - 1));
  let area = null, avg = null;
  if (grp.length) {
    const G = d3.range(xd[0], xd[1] + 1, 3 * DAY), val = grp.map((y) => { const p = by.get(y), k = p.map((q) => q[0]); return G.map((g) => { const j = d3.bisectRight(k, g) - 1; return j >= 0 && g - k[j] <= 12 * DAY ? p[j][1] : NaN; }); }), pts = [], mean = [];
    G.forEach((g, j) => { const a = val.map((q) => q[j]).filter((z) => z === z); if (a.length) { pts.push([g, d3.min(a), d3.max(a)]); mean.push([g, d3.mean(a)]); } });
    const nm = `${grp[0]}~${grp[grp.length - 1]}`; area = {pts, tip: (k) => { const p = pts[d3.bisectCenter(pts.map((q) => q[0]), k)]; return p ? [`${nm} 범위`, `${f1(p[1], dec)} ~ ${f1(p[2], dec)}`] : null; }};
    avg = {name: `${nm} 평균`, color: 'var(--c7)', dash: '5 4', w: 1.6, pts: mean, tag: small ? null : '평균', tagColor: 'var(--color-fg-muted)'};
  }
  const series = lines.map((y) => ({name: String(y), color: yearColor(y, cur), halo: y === cur, w: y === cur ? (small ? 2.3 : 3) : small ? 1.2 : 1.7, dot: y === cur, tag: small ? null : String(y), pts: by.get(y)}));
  line(box, {h, label, dec, area, xd, xt: monthTicks, xf: (d) => new Date(d).getUTCMonth() + 1 + '월', series: [...(avg ? [avg] : []), ...series], tt: (k) => { const d = new Date(k); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; }});
};
// 만기별 변동 막대
const dbars = (box, cats, vals, o) => {
  box.replaceChildren(); const W = box.clientWidth, H = o.h || 120; if (!W || !vals.some((v) => !bad(v))) return;
  const svg = d3.select(box).append('svg').attr('height', H).attr('role', 'img').attr('aria-label', o.label || ''), m = {t: 16, b: 14}, mx = d3.max(vals, (v) => Math.abs(v) || 0) || 1, lo = Math.min(0, d3.min(vals.filter((v) => !bad(v)))), hi = Math.max(0, d3.max(vals.filter((v) => !bad(v))));
  const y = d3.scaleLinear([lo, hi === lo ? 1 : hi], [H - (lo < 0 ? m.b + 4 : 4), hi > 0 ? m.t : 4]), x = d3.scalePoint(cats, [o.l, W - o.r]), st = x.step() || 40, w = Math.min(22, st * 0.62);
  svg.append('line').attr('x1', o.l - w / 2).attr('x2', W - o.r + w / 2).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--cds-chart-reference)');
  const D = cats.map((c, i) => [c, vals[i]]).filter((d) => !bad(d[1]));
  svg.append('g').selectAll('path').data(D).join('path').style('fill', (d) => (d[1] >= 0 ? 'var(--up)' : 'var(--dn)')).attr('d', ([c, v]) => { const a = x(c) - w / 2, y0 = y(0), y1 = y(v), r = Math.min(3, Math.abs(y1 - y0)), q = v >= 0 ? 1 : -1; return `M${a},${y0}V${y1 + q * r}Q${a},${y1} ${a + r},${y1}H${a + w - r}Q${a + w},${y1} ${a + w},${y1 + q * r}V${y0}Z`; });
  const ev = Math.max(1, Math.ceil(30 / st)); svg.append('g').selectAll('text').data(D.filter((d) => cats.indexOf(d[0]) % ev === 0)).join('text').attr('x', (d) => x(d[0])).attr('y', (d) => y(d[1]) + (d[1] >= 0 ? -5 : 13)).attr('text-anchor', 'middle').attr('class', 'sm').text((d) => sg(d[1], Math.abs(mx) >= 10 ? 0 : 1));
};
// 묶은 막대 + 합계 점. cats: 이름, series: [{name, color, v: []}], dot: {name, v: []}
const bars = (box, o) => {
  box.replaceChildren(); const W = box.clientWidth, H = o.h || 300; if (!W) return;
  const all = [...o.series.flatMap((s) => s.v), ...(o.dot ? o.dot.v : [])].filter((x) => !bad(x)); if (!all.length) { box.append(el('p', 'sub', '값 없음')); return; }
  const svg = d3.select(box).append('svg').attr('height', H).attr('role', 'img').attr('aria-label', o.label || '');
  const m = {t: 12, r: 8, b: 26, l: 44}, y = d3.scaleLinear([Math.min(0, d3.min(all)), Math.max(0, d3.max(all))], [H - m.b, m.t]).nice(5), x = d3.scaleBand(o.cats, [m.l, W - m.r]).paddingInner(0.28).paddingOuter(0.12);
  svg.append('g').selectAll('line').data(y.ticks(5)).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', (d) => y(d)).attr('y2', (d) => y(d)).style('stroke', (d) => (d === 0 ? 'var(--cds-chart-reference)' : 'var(--cds-chart-grid)'));
  svg.append('g').selectAll('text').data(y.ticks(5)).join('text').attr('x', m.l - 7).attr('y', (d) => y(d) + 4).attr('text-anchor', 'end').text((v) => f1(v, 0));
  const every = Math.ceil(o.cats.length * 34 / (W - m.l - m.r));
  svg.append('g').selectAll('text').data(o.cats.filter((c, i) => i % every === 0)).join('text').attr('x', (c) => x(c) + x.bandwidth() / 2).attr('y', H - 7).attr('text-anchor', 'middle').text((c) => c);
  const k = o.series.length, w = Math.min(24, (x.bandwidth() - 2 * (k - 1)) / k), off0 = (x.bandwidth() - (w * k + 2 * (k - 1))) / 2;
  o.series.forEach((s, i) => svg.append('g').selectAll('path').data(s.v.map((v, j) => [o.cats[j], v]).filter((d) => !bad(d[1]))).join('path').style('fill', s.color).attr('d', ([c, v]) => {
    const a = x(c) + off0 + i * (w + 2), y0 = y(0), y1 = y(v), r = Math.min(3, w / 2, Math.abs(y1 - y0)), q = v >= 0 ? 1 : -1;
    return `M${a},${y0}V${y1 + q * r}Q${a},${y1} ${a + r},${y1}H${a + w - r}Q${a + w},${y1} ${a + w},${y1 + q * r}V${y0}Z`; }));
  if (o.dot) svg.append('g').selectAll('circle').data(o.dot.v.map((v, j) => [o.cats[j], v]).filter((d) => !bad(d[1]))).join('circle').attr('cx', (d) => x(d[0]) + x.bandwidth() / 2).attr('cy', (d) => y(d[1])).attr('r', 4.5).style('fill', 'var(--color-fg)').style('stroke', 'var(--color-panel)').style('stroke-width', 2);
  const tip = el('div', 'tip'); tip.hidden = true; box.append(tip);
  svg.append('g').selectAll('rect').data(o.cats).join('rect').attr('x', (c) => x(c) - x.step() * 0.14).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'transparent').style('cursor', o.click ? 'pointer' : null)
    .on('pointermove pointerdown', (ev, c) => { const j = o.cats.indexOf(c); tip.replaceChildren(el('b', '', c)); for (const s of [...o.series, ...(o.dot ? [{...o.dot, color: 'var(--color-fg)'}] : [])]) { const r = el('div'), n = el('span'), sw = el('i'); sw.style.background = s.color; n.append(sw, s.name); r.append(n, el('b', 'num', f1(s.v[j], 1))); tip.append(r); } tip.hidden = false; const l = x(c) + x.bandwidth() + 8; tip.style.left = (l + tip.offsetWidth > W ? Math.max(0, x(c) - tip.offsetWidth - 8) : l) + 'px'; tip.style.top = '6px'; })
    .on('pointerleave', () => { tip.hidden = true; }).on('click', (ev, c) => o.click?.(c));
};
window.MM = {ACC, tone, dbars, DAY, N, DATE, ISO, YEAR, ix, ixD, col, merge, map1, map2, keep, S, mon, tensOf, addMonths, lastIdx, SNAP, PAST, snapIdx, at, snap, stat, bad, f1, sg, cls, el, color, legend, line, zoomCut, zoomTag, overlay, yearColor, yearsOf, bars, verOf, dsLast};

})();
