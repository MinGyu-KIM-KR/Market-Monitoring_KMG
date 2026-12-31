(() => {
const {verOf, DAY, N, DATE, ISO, YEAR, ix, ixD, keep, map1, map2, S, mon, tensOf, addMonths, lastIdx, SNAP, PAST, snapIdx, at, snap, stat, bad, f1, sg, cls, el, color, legend, line, zoomCut, zoomTag, overlay, yearColor, yearsOf, bars, dsLast, ACC, tone, dbars} = window.MM;
const P = () => dash.params();
const KO = {KOFRK: 'KOFR(한국자금)', 'CD': 'CD IRS', 'KOFR': 'KOFR IRS', 'CRS': 'CRS(SOFR)'};
const ko = (s) => KO[s] || String(s).replace(/^(공사|시은|여전|회사채|사모)(A)/, '$1 $2');
const SEC = ['통안', '국민주택1종', '정부보증채', '서울도시철도', '지역개발채', '공사AAA', '공사AA+', '공사AA0', '공사AA-', '산금', '중금', '시은AAA', '시은AA+', '여전AA+', '여전AA0', '여전AA-', '여전A+', '회사채AAA', '회사채AA+', '회사채AA0', '회사채AA-', '회사채A+', '사모AAA', '사모AA+', '사모AA0', '사모AA-', '사모A+'];
const NAT = ['한국', '미국', '독일', '프랑스', '이탈리아', '벨기에', '영국', '일본', '호주', '중국', '캐나다'];
const OIS = {미국: 'SOFR', 독일: 'ESTR', 프랑스: 'ESTR', 이탈리아: 'ESTR', 벨기에: 'ESTR', 영국: 'SONIA', 일본: 'TONA', 캐나다: 'CORRA'};
const SEMI = {미국: 1, 영국: 1, 일본: 1, 이탈리아: 1, 캐나다: 1};                     // 국채 이자가 연 2회인 나라
const T3 = ['3M', '6M', '9M', '1Y', '1.5Y', '2Y', '2.5Y', '3Y', '4Y', '5Y'];
const sortT = (a) => [...a].sort((x, y) => mon(x) - mon(y));
const gId = (c, t) => (c === '한국' ? 'krw:국고|' : 'govt:' + c + '|') + t;
const gTens = (c) => (c === '한국' ? tensOf('krw', '국고') : sortT(new Set([...tensOf('govt', c), ...tensOf('govt_long', c)])));
const gDs = (...cs) => [...(cs.includes('한국') ? ['krw'] : []), ...(cs.some((c) => c !== '한국') ? ['govt', 'govt_long'] : [])];
const swT = (i) => { const t = tensOf('swap', i).filter((x) => !/[DW]$/.test(x)); if (t.includes('2Y') && t.includes('3Y') && !t.includes('2.5Y')) t.push('2.5Y'); return sortT(t); };
// 스왑금리를 채권 이자 주기(k = 연 2회 또는 1회)로 환산. 원화 IRS는 분기 지급(Act/365), 해외 OIS는 연 1회 지급. SOFR·ESTR은 Act/360이라 365/360을 먼저 곱함
const A360 = (i) => (i === 'SOFR' || i === 'ESTR' ? 365 / 360 : 1);
const conv = (v, i, k) => map1(v, i === 'CD' || i === 'KOFR' ? (r) => 100 * k * ((1 + r / 400) ** (4 / k) - 1) : (r) => 100 * k * ((1 + r * A360(i) / 100) ** (1 / k) - 1));
const swap = (i, t, k) => { const v = S(`swap:${i}|${t}`); return k && v ? keep(`conv|${i}|${t}|${k}`, ['swap'], () => conv(v, i, k)) : v; };
const sub = (key, ds, a, b) => keep(key, ds, () => map2(a, b, (x, y) => (x - y) * 100));
// 변동 표시: 금리(%)는 bp, 할인계수(DF)는 할인계수 차이 그대로
const chg = (d, u) => (u === 'DF' ? sg(d, 5) : sg(u === '%' ? d * 100 : d)), chgC = (d, u) => (u === 'DF' ? cls(d, 5) : cls(u === '%' ? d * 100 : d)), kU = (u) => (u === '%' ? 100 : u === 'DF' ? 1e4 : 1), decU = (u) => (u === '%' ? 3 : u === 'DF' ? 5 : 1);
const cap = (p) => p.charAt(0).toUpperCase() + p.slice(1);

// ---------------------------------------------------------------- 화면별 계산 모델
// 반환: {ds, name, unit, dec, tens, val(만기), rows?, pick?}
const inter = (a, b) => a.filter((t) => b.includes(t));
const legs = (m, name, tens, val) => { // 만기 조합: A만 없으면 금리 수준, C가 있으면 버터플라이
  const p = P(), A = p[m + 'A'], B = tens.includes(p[m + 'B']) ? p[m + 'B'] : tens.includes('10Y') ? '10Y' : tens[tens.length - 1], C = p[m + 'C'];
  const a = A && tens.includes(A) ? A : '', c = a && C && tens.includes(C) ? C : '';
  if (!a) return {key: B, title: `${name} ${B} 금리`, unit: '%', dec: 3, v: val(B)};
  const ds = MODEL_DS[m]();
  if (c) return {key: a + c + B, title: `${name} ${a}–${c}–${B} 버터플라이, 2×${c} − ${a} − ${B}`, unit: 'bp', dec: 1, v: keep(`fly|${name}|${a}|${c}|${B}`, ds, () => { const x = val(a), y = val(c), z = val(B); return x && y && z ? y.map((q, i) => (2 * q - x[i] - z[i]) * 100) : null; })};
  return {key: a + B, title: `${name} ${a}–${B} 스프레드, ${B} − ${a}`, unit: 'bp', dec: 1, v: sub(`leg|${name}|${a}|${B}`, ds, val(B), val(a))};
};
const MODEL_DS = {
  zcv: () => ['zero', 'df', 'swap'], ktb: () => ['krw'], swk: () => ['swap'], swo: () => ['swap'], crd: () => ['krw'], gsp: () => ['krw'], xsp: () => ['krw'], asc: () => ['krw', 'swap'], ask: () => ['krw', 'swap'], cry: () => (P().cryP === 'fwd' ? ['krw', 'swap', 'policy', 'fwd'] : ['krw', 'swap', 'policy']), bas: () => ['swap'], bfw: () => ['fwd'],
  gov: () => gDs(P().govG), xgv: () => gDs(P().xgvA, P().xgvB), xgm: () => ['krw', 'govt', 'govt_long'], aso: () => ['govt', 'govt_long', 'swap'], cro: () => (P().croP === 'fwd' ? ['govt', 'govt_long', 'swap', 'policy', 'fwd'] : ['govt', 'govt_long', 'swap', 'policy']), fxs: () => ['fx'], fxi: () => ['fx', 'swap'], crs: () => ['swap'],
  prm: () => ['krw', 'govt', 'fx', 'swap'], mpf: () => ['fwd'], frn: () => ['krw', 'swap', 'frn'], ffr: () => ['krw', 'frn', 'ffx', 'swap', 'fx'], ffc: () => ['krw', 'frn', 'ffx'], pol: () => ['policy'], eqw: () => ['eq'], eqk: () => ['eq'], eqj: () => ['eq'], equ: () => ['eq'],
};
const curve = (m, name, tens, val, rows) => ({m, name, unit: '%', dec: 3, tens, val, rows, sel: () => legs(m, name, tens, val)});
const pickT = (m, tens, d) => { const t = P()[m + 'T']; return tens.includes(t) ? t : tens.includes(d) ? d : tens[0]; };
const spreadM = (m, name, tens, val, rows, d = '1Y') => ({m, name, unit: 'bp', dec: 1, tens, val, rows, zero: true, sel: () => { const t = pickT(m, tens, d); return {key: t, title: `${name} ${t}`, unit: 'bp', dec: 1, v: t ? val(t) : null}; }});
const kv = (g, t) => S(`krw:${g}|${t}`);
const asw = (m, i) => {
  const g = P()[m + 'G'], cv = P().cvn === '1', one = (a) => (t) => sub(`asw|${i}|${a}|${t}|${cv}`, ['krw', 'swap'], kv(a, t), swap(i, t, cv && a === '국고' ? 2 : 0));
  const tens = inter(tensOf('krw', g), swT(i));
  return spreadM(m, `${ko(g)} − ${ko(i)}`, tens, one(g), {list: ['국고', ...SEC], tens: T3, val: (a, t) => one(a)(t), g, set: (a, t) => ({[m + 'G']: a, [m + 'T']: t})});
};
const gvv = (c, t) => (c === '미국' && t === '9M' ? keep('ust9', ['govt'], () => map2(S('govt:미국|6M'), S('govt:미국|1Y'), (a, b) => (a + b) / 2)) : S(gId(c, t))); // 미국 9M은 6M과 1Y의 평균 (FX Premium 시트와 같음)
const CNY = {한국: 'USDKRW', 독일: 'EURUSD', 프랑스: 'EURUSD', 이탈리아: 'EURUSD', 벨기에: 'EURUSD', 일본: 'USDJPY', 영국: 'GBPUSD', 호주: 'AUDUSD', 중국: 'USDCNH', 캐나다: 'USDCAD'};
const XKRW = {미국: 'USDKRW', 독일: 'EURKRW', 프랑스: 'EURKRW', 이탈리아: 'EURKRW', 벨기에: 'EURKRW', 일본: 'JPYKRW', 영국: 'GBPKRW', 호주: 'AUDKRW', 중국: 'CNHKRW', 캐나다: 'CADKRW'};
// 헤지 후 금리(%). who: 나라 또는 원화 크레딧, base: 'USD' | 'KRW', how: 'fxs' 동일만기 | 'roll' 3개월 롤링 | 'crs' 통화스왑
// 만기 일치 FX 스왑의 계산 방식. S = 금리 ± 스왑레이트(FX Premium 시트), E = 이자까지 헤지: (원금과 이자) × 선물환/현물. E는 원화로 재든 달러로 재든 순위가 거의 항상 같음
const prmE = (how) => how === 'fxs' && P().prmC === 'E';
// 아래 그래프의 종목. 기준 국채 자신과의 차이는 늘 0이라 상대 국채로 대신함
const prmW = () => { const p = P(), b = p.prmB === 'USD' ? '미국' : '한국'; return PRW.includes(p.prmG) && p.prmG !== b ? p.prmG : b === '한국' ? '미국' : '한국'; };
const cpnY = (who) => (who === '한국' || SEMI[who] || who === '호주' ? 2 : NAT.includes(who) ? 1 : 4);           // 금리 호가의 연 복리 횟수: 국고·미·영·일·이·호·캐 2, 독·프·벨 1, 원화 크레딧·통안 4
const grow = (y, k, T) => (T * k >= 1 ? (1 + y / 100 / k) ** (k * T) : 1 + y / 100 * T);
const hedgedE = (who, t, base) => keep(`hyE|${who}|${t}|${base}`, ['krw', 'govt', 'fx', 'swap'], () => {
  const kr = !NAT.includes(who) || who === '한국', y = NAT.includes(who) ? gvv(who, t) : kv(who, t), T = mon(t) / 12, k = cpnY(who); if (!y) return null;
  const own = base === 'USD' ? who === '미국' : kr, p = base === 'USD' ? CNY[kr ? '한국' : who] : XKRW[who], x = own ? null : S(`fx:${p}|${t}`); if (!own && !x) return null;
  const inv = base === 'USD' && !own && !p.endsWith('USD');   // USDXXX는 원화·엔을 달러로 바꾸는 방향이라 비율을 뒤집음
  return y.map((v, i) => { const g = grow(v, k, T); if (own) return (g - 1) / T * 100; const r = 1 + x[i] / 100 * T; return ((inv ? g / r : g * r) - 1) / T * 100; });
});
const hedged = (who, t, base, how) => {
  if (prmE(how)) return hedgedE(who, t, base);
  const kr = !NAT.includes(who) || who === '한국', y = NAT.includes(who) ? gvv(who, t) : kv(who, t), ht = how === 'roll' ? '3M' : t;
  return keep(`hy|${who}|${t}|${base}|${how}`, ['krw', 'govt', 'fx', 'swap'], () => {
    if (!y) return null;
    if (how === 'crs') {   // 원화 ↔ 달러는 CRS(국고 − CRS + SOFR). 유로·파운드·엔·호주달러 ↔ 달러는 베이시스 스왑 자료가 없어 FX 스왑포인트를 쓰므로 1Y 이하만
      if (base === 'USD' ? who === '미국' : kr) return y;
      const c = S('swap:CRS|' + t), s = S('swap:SOFR|' + t), k = base === 'USD' ? -1 : 1;
      if (kr || who === '미국') return c && s ? y.map((v, i) => v + k * (c[i] - s[i])) : null;
      const p = CNY[who], x = mon(t) <= 12 ? S(`fx:${p}|${t}`) : null, q = p.endsWith('USD') ? 1 : -1; if (!x) return null;
      return base === 'USD' ? y.map((v, i) => v + q * x[i]) : c && s ? y.map((v, i) => v + q * x[i] + c[i] - s[i]) : null;
    }
    if (base === 'USD') { if (who === '미국') return y; const p = CNY[kr ? '한국' : who], x = S(`fx:${p}|${ht}`); return x ? map2(y, x, p.endsWith('USD') ? (a, b) => a + b : (a, b) => a - b) : null; }
    if (kr) return y; const x = S(`fx:${XKRW[who]}|${ht}`); return x ? map2(y, x, (a, b) => a + b) : null;
  });
};
const prmV = (who, t) => { const p = P(), base = p.prmB, b = base === 'USD' ? '미국' : '한국', y = hedged(who, t, base, p.prmH), z = hedged(b, t, base, p.prmH); return y && z ? sub(`prm|${who}|${t}|${base}|${p.prmH}|${prmE(p.prmH)}`, ['krw', 'govt', 'fx', 'swap'], y, z) : null; };
const PRT = {fxs: ['3M', '6M', '9M', '1Y'], roll: ['3M', '6M', '9M', '1Y', '2Y', '3Y', '5Y', '7Y', '10Y', '20Y', '30Y'], crs: ['6M', '9M', '1Y', '2Y', '3Y', '5Y', '7Y', '10Y', '20Y', '30Y']};
const PRW = ['한국', '미국', '독일', '프랑스', '이탈리아', '벨기에', '영국', '일본', '호주', '중국', '캐나다', '통안', '산금', '시은AAA', '공사AAA', '여전AA+', '여전AA-', '회사채AA+', '회사채AA-'];
// 캐리 & 롤다운: 보유기간 h개월. 원시 배열 {carry, roll, gross, cdv, bep, dur} (bp). IRS and FRA 파일 carry and rolldown 시트 방식
const FUND = {CD: ['CD 91일', 'swap:CD|3M'], KOFR: ['KOFR', 'policy:KOFR'], BOK: ['기준금리', 'policy:한국'], REPO: ['Repo', 'policy:KOFR']};
const ONI = {미국: 'SOFR', 독일: 'ESTR', 프랑스: 'ESTR', 이탈리아: 'ESTR', 벨기에: 'ESTR', 영국: 'SONIA', 일본: 'TONA'};
const cryY = (g, t) => (g === 'CD' || g === 'KOFR' ? S(`swap:${g}|${t}`) : NAT.includes(g) ? gvv(g, t) : kv(g, t));
const cryT = (g) => (g === 'CD' || g === 'KOFR' ? swT(g) : NAT.includes(g) ? gTens(g) : tensOf('krw', g));
const cryF = (m, g) => { const p = P(); if (g === 'CD') return 'swap:CD|3M'; if (g === 'KOFR') return 'policy:KOFR'; if (m === 'cro') return p.croF === 'OIS3M' ? `swap:${ONI[g]}|3M` : `policy:${ONI[g]}`; return (FUND[p.cryF] || FUND.CD)[1]; };
// 원화 조달 기준 CD | KOFR | BOK | REPO. IRS는 자기 변동금리
const fundK = (g) => (g === 'CD' || g === 'KOFR' ? g : FUND[P().cryF] ? P().cryF : 'CD');
// Repo: 입력 금리와 최근 KOFR의 차이를 모든 날짜의 KOFR에 더함 (비우면 KOFR과 같음)
const repoSp = () => { const r = parseFloat(String(P().cryR || '').replace(/,/g, '')), k = S('policy:KOFR'), i = lastIdx(k); return r === r && i >= 0 ? r - k[i] : 0; };
// 해외 조달 가산 스프레드(bp), 나라별로 저장. croS = '미국:40;독일:10'
const croMap = () => Object.fromEntries(String(P().croS || '').split(';').filter(Boolean).map((x) => x.split(':')).filter((x) => x.length === 2 && isFinite(+x[1])).map(([k, v]) => [k, +v]));
const croSp = (g) => croMap()[g] || 0;
// IRS 내재 3개월 구간 선도금리의 보유기간 평균
const fwdAvg = (c, h) => keep(`fa|${c}|${h}`, ['fwd'], () => { const cs = d3.range(0, h, 3).map((k) => S(`fwd:${c}|${k}`)); if (!cs.length || cs.some((x) => !x)) return null; const v = new Float64Array(N).fill(NaN); for (let i = 0; i < N; i++) { let s = 0, ok = true; for (const x of cs) { if (x[i] !== x[i]) { ok = false; break; } s += x[i]; } if (ok) v[i] = s / cs.length; } return v; });
// 조달금리 시계열. 스왑시장 반영이면 보유기간 동안의 선도금리 평균
const fundV = (m, g) => {
  if (m === 'cro') {
    // 해외: 1일물 또는 3M OIS(현재 유지), 스왑시장 반영이면 OIS 내재 3개월 선도금리의 보유기간 평균. 여기에 나라별 스프레드를 더함
    // SOFR·ESTR은 Act/360 금리라 365/360을 곱해 채권 금리(365일 기준)와 맞춘 뒤 뺀다
    const p = P(), h = +p.croH, sp = croSp(g) / 100, fw = p.croP === 'fwd', base = fw ? fwdAvg(ONI[g], h) : S(cryF(m, g)), q = A360(ONI[g]);
    return base && (sp || q !== 1) ? keep(`cs|${ONI[g]}|${h}|${fw ? 'fwd' : cryF(m, g)}|${sp}`, ['policy', 'swap', 'fwd'], () => map1(base, (x) => (x + sp) * q)) : base;
  }
  if (m !== 'cry') return S(cryF(m, g));
  const p = P(), k = fundK(g), h = +p.cryH, sp = k === 'REPO' ? repoSp() : 0;
  if (p.cryP !== 'fwd') { const v = S(cryF(m, g)); return sp && v ? keep(`fr|${sp}`, ['policy'], () => map1(v, (x) => x + sp)) : v; }
  return keep(`fv|${k}|${h}|${sp}`, ['fwd', 'policy'], () => {
    if (k === 'CD') return fwdAvg('CD', h);
    const ko = fwdAvg('KOFR', h);
    if (k !== 'BOK') return map1(ko, (x) => x + sp);
    // 기준금리: 현재 기준금리 + 스왑시장이 반영한 1일물 변화(KOFR OIS 선도 평균 − 현재 KOFR). KOFR OIS가 없는 날은 CD IRS 선도 평균 − 현재 CD
    const b = S('policy:한국'), kn = S('policy:KOFR'), cd = fwdAvg('CD', h), c0 = S('fwd:CD|0'), v = new Float64Array(N).fill(NaN); let lb = NaN, lk = NaN;
    for (let i = 0; i < N; i++) {
      if (b && b[i] === b[i]) lb = b[i]; if (kn && kn[i] === kn[i]) lk = kn[i];
      if (ko && ko[i] === ko[i] && lk === lk) v[i] = lb + ko[i] - lk; else if (cd && c0 && cd[i] === cd[i] && c0[i] === c0[i]) v[i] = lb + cd[i] - c0[i];
    }
    return v;
  });
};
// 엑셀 DURATION(오늘, 만기, 금리, 금리, 이자 횟수): 액면 채권의 Macaulay 듀레이션(년). y는 %, 원화는 분기, 해외 국채는 자국 이자 주기
const macD = (y, T, k = 4) => { const r = y / 100 / k, n = Math.max(1, Math.round(T * k)); return Math.abs(r) > 1e-9 ? (1 + r) / (k * r) * (1 - (1 + r) ** -n) : T; };
const cpnK = (m, g) => (m === 'cro' ? (SEMI[g] ? 2 : 1) : 4);
const cr = (m, g, t) => {
  const p = P(), h = +p[m + 'H'], fk = m === 'cry' ? `${fundK(g)}|${p.cryP || ''}|${p.cryR || ''}` : `${cryF(m, g)}|${p.croP || ''}|${croSp(g)}`, ds = MODEL_DS[m]();
  return keep(`cr|${g}|${t}|${h}|${fk}`, ds, () => {
    const y = cryY(g, t), f = fundV(m, g), M = mon(t); if (!y || !f) return null;
    const last = lastIdx(y), ts = cryT(g).filter((k) => k === t || lastIdx(cryY(g, k)) >= last), r = M - h, H = h / 12, ck = cpnK(m, g), mk = () => new Float64Array(N).fill(NaN), z = {carry: mk(), roll: mk(), gross: mk(), cdv: mk(), bep: mk(), dur: mk()};
    // 롤다운 기준이 되는 앞 만기는 이 만기의 마지막 날짜에도 값이 있는 것만 씀(끊긴 만기를 쓰면 며칠 지난 값이 현재처럼 보임. 일본 15Y, 영국 20Y)
    let lo = null, hi = null; for (const k of ts) { const q = mon(k); if (q <= r) lo = k; if (q >= r && !hi) hi = k; }
    if (!lo) lo = ts[0]; if (!hi) hi = lo; const a = cryY(g, lo), b = cryY(g, hi), w = lo === hi ? 0 : (r - mon(lo)) / (mon(hi) - mon(lo));
    let lf = NaN;
    for (let i = 0; i < N; i++) {
      if (f[i] === f[i]) lf = f[i]; if (y[i] !== y[i] || lf !== lf) continue;
      // 롤다운 = 앞 만기와의 기울기 × 보유기간 × (현재 듀레이션 − 보유기간). Carry+Roll / DV01 = 합계 ÷ 현재 듀레이션, 손익분기 = 합계 ÷ 보유기간 뒤 듀레이션
      const yy = r <= 0 ? y[i] : a[i] + (b[i] - a[i]) * w, D = macD(y[i], M / 12, ck), Dh = r <= 0 ? 0 : Math.max(0, D - H);
      z.dur[i] = D; z.carry[i] = (y[i] - lf) * 100 * H; z.roll[i] = r <= 0 ? 0 : (y[i] - yy) * 100 * Dh; z.gross[i] = z.carry[i] + z.roll[i];
      z.cdv[i] = D > 0.05 ? z.gross[i] / D : NaN; z.bep[i] = Dh > 0.05 ? z.gross[i] / Dh : NaN;
    }
    return z;
  });
};
// 보유기간보다 짧은 만기는 그 전에 상환되므로 계산하지 않음. 최근 값이 끊긴 만기도 뺌. 히트맵·표·막대·그래프가 같은 만기 목록을 쓴다
const cryOk = (m, g, t) => mon(t) >= +P()[m + 'H'] - 0.01 && !stale(cryY(g, t), m);
// 히트맵과 아래 그래프에 보일 값(파라미터 cryV·croV): D = Carry+Roll / DV01, G = Carry+Roll(기준일 커브 유지 시 수익, 원금 대비 bp), Z = D가 최근 1년 평균에서 떨어진 정도(σ)
const CRV = {D: ['Carry+Roll / DV01', 'bp'], G: ['Carry+Roll', 'bp'], Z: ['Carry+Roll / DV01의 1년 평균 대비', 'σ']}, crV = (m) => (CRV[P()[m + 'V']] ? P()[m + 'V'] : 'D');
let YR0 = null; const yr0 = () => YR0 || (YR0 = Int32Array.from({length: N}, (_, i) => Math.max(0, ixD(+addMonths(DATE[i], -12)))));   // 날짜별 1년 전 위치. 화면의 백분위(stat)와 같은 기간
const rollZ = (v) => {   // 날짜마다 직전 1년(그날 포함) 평균과 표준편차로 잰 위치. 값이 120일 미만이거나 거의 안 움직인 기간은 뺌
  const s0 = yr0(), o = new Float64Array(N).fill(NaN); let n = 0, a = 0, b = 0, c = 0, k = 0, base = NaN;
  for (let i = 0; i < N; i++) {
    const x = v[i]; if (x !== x) continue; if (base !== base) base = x;
    for (; k < s0[i]; k++) { const y = v[k] - base; if (y === y) { n--; a -= y; b -= y * y; } }
    for (; c <= i; c++) { const y = v[c] - base; if (y === y && c >= k) { n++; a += y; b += y * y; } }
    if (n < 120) continue; const avg = a / n, sd = Math.sqrt(Math.max(0, (b - n * avg * avg) / (n - 1))); if (sd >= 0.05) o[i] = (x - base - avg) / sd;
  }
  return o;
};
const crVal = (m, g, t) => { const z = cr(m, g, t), V = crV(m); return !z ? null : V === 'G' ? z.gross : V === 'Z' ? (z.z ??= rollZ(z.cdv)) : z.cdv; };
const crHeld = (m, t) => Math.abs(mon(t) - +P()[m + 'H']) < 0.01;   // 보유기간 = 만기: 만기까지 들고 가는 경우
const cryM = (m, list) => {
  const g = P()[m + 'G'], [lb, unit] = CRV[crV(m)], tens = cryT(g).filter((t) => cryOk(m, g, t)), cell = (a, t) => (cryOk(m, a, t) ? crVal(m, a, t) : null);
  const B = spreadM(m, `${ko(g)} ${lb}`, tens, (t) => crVal(m, g, t), {list, tens: m === 'cry' ? ['3M', '6M', '9M', '1Y', '1.5Y', '2Y', '2.5Y', '3Y', '4Y', '5Y', '7Y', '10Y', '20Y', '30Y'] : ['2Y', '3Y', '5Y', '7Y', '10Y', '20Y', '30Y'], val: cell, held: (t) => crHeld(m, t), g, set: (a, t) => ({[m + 'G']: a, [m + 'T']: t})}, m === 'cry' ? '3Y' : '10Y');
  return {...B, unit, sel: () => ({...B.sel(), unit}), cr: true};
};
// 13. USDKRW 스왑시장 내재 금리 (FX 자금운용 Calculator의 'SP, SR 과거 데이터' 시트 방식)
// F/S = 1 + 스왑레이트 × n/365. 내재 원화금리 = (F/S × (1 + SOFR OIS × n/360) − 1) × 365/n, 내재 달러금리 = ((1 + KOFR OIS × n/365) ÷ (F/S) − 1) × 360/n
const FXI_T = ['1M', '2M', '3M', '6M', '9M', '1Y'], FXI_M = {'1M': 1, '2M': 2, '3M': 3, '6M': 6, '9M': 9, '1Y': 12};
const FXIV = {K: ['내재 원화금리 (SOFR 기준)', '%'], KB: ['원화 베이시스: 내재 원화금리 − KOFR OIS', 'bp'], U: ['내재 달러금리 (KOFR 기준)', '%'], UB: ['달러 베이시스: 내재 달러금리 − SOFR OIS', 'bp']};
// 현물일부터 만기일까지 일수: 스왑레이트를 계산할 때 쓴 결제일 기준 일수(export의 USDKRW|<만기>n, 한국·미국 휴일 반영).
// 그 값이 없는 날만 평일 2일 뒤부터 달력 기준으로 셈(휴일 조정 없음)
const fxDays = (i, m, t) => { const v = t ? S(`fx:USDKRW|${t}n`) : null; if (v && v[i] === v[i]) return v[i]; const s = DATE[Math.min(N - 1, i + 2)]; return Math.round((+addMonths(s, m) - +s) / DAY); };
const fxi = (v, t) => keep(`fxi|${v}|${t}`, ['fx', 'swap'], () => {
  const sr = S('fx:USDKRW|' + t), us = S('swap:SOFR|' + t), kr = S('swap:KOFR|' + t), m = FXI_M[t]; if (!sr) return null;
  const o = new Float64Array(N).fill(NaN);
  for (let i = 0; i < N; i++) {
    const x = sr[i]; if (x !== x) continue;
    const n = fxDays(i, m, t), q = 1 + x / 100 * n / 365, u = us ? us[i] : NaN, k = kr ? kr[i] : NaN;
    if (v === 'P') { o[i] = n; continue; }
    const ik = u === u ? (q * (1 + u / 100 * n / 360) - 1) * 365 / n * 100 : NaN, iu = k === k ? ((1 + k / 100 * n / 365) / q - 1) * 360 / n * 100 : NaN;
    o[i] = v === 'K' ? ik : v === 'U' ? iu : v === 'KB' ? (ik - k) * 100 : (iu - u) * 100;
  }
  return o;
});
// 제로커브: 일자별 스왑커브를 부트스트랩한 제로금리(연속복리, 365일)와 할인계수. 엑셀 Module11의 zcr, df와 같은 값
const ZCG = [['CD', '한국 CD IRS'], ['KOFR', '한국 KOFR'], ['SOFR', '미국 SOFR'], ['ESTR', '유로존 ESTR'], ['SONIA', '영국 SONIA'], ['TONA', '일본 TONA'], ['CORRA', '캐나다 CORRA']], ZCV = {Z: '제로금리', D: '할인계수'};
const ZCT = ['1M', '3M', '6M', '9M', '1Y', '2Y', '3Y', '5Y', '7Y', '10Y', '15Y', '20Y', '30Y'];
const zcN = (g) => (ZCG.find((x) => x[0] === g) || [0, g])[1], zcG = () => (ZCG.some((x) => x[0] === P().zcvG) ? P().zcvG : 'KOFR'), zcW = () => (ZCV[P().zcvV] ? P().zcvV : 'Z');
const zcV = (V, g, t) => S(`${V === 'D' ? 'df' : 'zero'}:${g}|${t}`), zcT = (g) => sortT(tensOf('zero', g));
const FWM = d3.range(0, 60, 3), FL = (k) => (k === 0 ? '0–3M' : `${k}M`);
const fwdV = (c, k) => (c === 'D' ? sub('fwd|D|' + k, ['fwd'], S('fwd:CD|' + k), S('fwd:KOFR|' + k)) : S(`fwd:${c}|${k}`));
const fwdM = (m, c, name) => { const pc = c !== 'D', tens = FWM.filter((k) => fwdV(c, k)).map(FL); return {m, name, unit: pc ? '%' : 'bp', dec: pc ? 3 : 1, tens, val: (t) => fwdV(c, parseInt(t) || 0), fwd: true, sel: () => { const t = pickT(m, tens, '12M'), k = parseInt(t) || 0; return {key: t, title: `${name}: ${k ? k + '개월 뒤' : '현재'} 3개월 금리`, unit: pc ? '%' : 'bp', dec: pc ? 3 : 1, v: fwdV(c, k)}; }}; };
// FRN (Trading Calculator 'FRN Valuation' 시트 방식). frn 자료: <종류><값>|<만기>
// 종류 C1 CD 1개월물(1개월 지급. 자료는 CD 91일 커브 기준이고 화면에서 1M − 91일 베이시스를 더함), C3 CD 91일물(3개월 지급), K3 KOFR 3개월 지급, K1 KOFR 1개월 지급. 값 R 평균 기대 참조금리, A·B·C 스프레드 0·100·300bp로 액면 발행했을 때의 YTM(분기 복리)
const FRS = ['산금', '중금', '시은AAA', '시은AA+', '여전AA+', '여전AA0', '여전AA-', '여전A+', '공사AAA', '공사AA+', '회사채AAA', '회사채AA+', '회사채AA0', '회사채AA-', '통안'];
const numP = (k) => { const v = parseFloat(String(P()[k] ?? '').replace(/,/g, '')); return v === v ? v : null; };
const frF = () => ({CD1M: P().frnF1, CD: P().frnF3}[P().frnI] || P().frnF), frK = () => ({CD1M: {1: 'C1', 3: 'B3'}, CD: {1: 'C9', 3: 'C3'}}[P().frnI] || {1: 'K1', 3: 'K3'})[frF() === '1' ? 1 : 3], frD = (k) => (k === 'B3' ? 'C3' : k), frZ = (k) => k === 'C1' || k === 'B3', frPay = () => ({C1: '', C3: '', K3: ''}[frK()] ?? `(${frF() === '1' ? 1 : 3}개월 지급)`), frC = (k) => k[0] !== 'K', frX = () => (P().frnI === 'KOFR' ? 'KOFR' : 'CD'), frI = () => ({CD1M: 'CD 1M', CD: 'CD 91일'}[P().frnI] || 'KOFR');
// CD 1개월물 − 91일물(%). Trading Calculator의 CD1M 방식: 그날 차이가 만기까지 그대로 간다고 봄. 직접 넣으면 모든 날짜에 같은 값
const frB0 = () => sub('cd1mB', ['swap'], S('swap:CD1M|1M'), S('swap:CD|3M'));
const frB = () => { const u = numP('frnB'), a = S('swap:CD1M|1M'), b = S('swap:CD|3M'); return !a || !b ? (u === null || !b ? null : keep(`cd1mu|${u}`, ['swap'], () => map1(b, (x) => (x === x ? u / 100 : NaN)))) : keep(`cd1mb|${u}`, ['swap'], () => (u === null ? map2(a, b, (x, y) => x - y) : map1(b, (x) => (x === x ? u / 100 : NaN)))); };
const frR = (k, t) => { const r = S(`frn:${frD(k)}R|${t}`); if (!frZ(k) || !r) return r; const b = frB(); return b ? keep(`frR|${k}|${t}|${numP('frnB')}`, ['frn', 'swap'], () => map2(r, b, (x, y) => x + y)) : null; };
const frSp = (k, g, t) => { const y = kv(g, t), r = frR(k, t); return y && r ? sub(`frS|${k}|${g}|${t}|${frZ(k) ? numP('frnB') : ''}`, ['krw', 'frn', 'swap'], y, r) : null; };   // 이론 스프레드(bp) = 이표채 YTM - 평균 기대 참조금리
const frAsw = (i, g, t) => { const y = kv(g, t), w = swap(i, t, 0); return y && w ? sub(`asw|${i}|${g}|${t}|false`, ['krw', 'swap'], y, w) : null; };
// 스프레드 s(bp)로 액면 발행한 FRN의 YTM. 0·100·300bp 세 점을 잇는 2차식(직접 계산과의 차이 0.01bp 미만)
const frYtm = (k, g, t, th) => {   // th: 입력한 발행 스프레드와 관계없이 이론 스프레드로 발행한 경우(이론 YTM)
  const u = th ? null : numP('frnS'), d = frD(k), sp = frSp(k, g, t), a = S(`frn:${d}A|${t}`), b = S(`frn:${d}B|${t}`), c = S(`frn:${d}C|${t}`), bs = frZ(k) ? frB() : null; if (!a || !b || !c || (u === null && !sp) || (frZ(k) && !bs)) return null;
  return keep(`frY|${k}|${u === null ? g : ''}|${t}|${u}|${bs ? numP('frnB') : ''}`, ['krw', 'frn', 'swap'], () => { const o = new Float64Array(N).fill(NaN); for (let i = 0; i < N; i++) { const x = (u === null ? sp[i] : u) / 100 + (bs ? bs[i] : 0); o[i] = a[i] * (x - 1) * (x - 3) / 3 - b[i] * x * (x - 3) / 2 + c[i] * x * (x - 1) / 6; } return o; });
};
// 기대수익률(시트 M6) = 만기까지 받을 기대 쿠폰(커브 선도금리 + 발행 스프레드)의 연금현가 가중 평균
const frEx = (k, t) => { const u = numP('frnS'), r = frR(k, t); return u === null || !r ? null : keep(`frX|${k}|${t}|${u}|${frZ(k) ? numP('frnB') : ''}`, ['frn', 'swap'], () => r.map((x) => x + u / 100)); };
const FRV = {S: ['이론 스프레드 (이론 YTM)', 'bp'], G: ['이론 스프레드 − 에셋스왑', 'bp'], X: ['기대수익률', '%'], D: ['발행 YTM − 이표채 YTM', 'bp'], E: ['리시브 기준 적정 스프레드', 'bp'], R: ['FRN + IRS 리시브 수익률', '%'], T: ['FRN + IRS 리시브 − 이표채 YTM', 'bp']};
// 비교할 에셋스왑. CD 1개월물 FRN은 CD 1M 기준 스프레드이므로 에셋스왑(CD 91일 기준)도 91일 − 1M만큼 더해 기준을 맞춤. frnC = N이면 91일 기준 그대로
const frCv = (k) => frZ(k) && P().frnC !== 'N', frSame = (k) => k === 'C3' || (k === 'B3' && frCv(k)),   // 3개월 지급 CD는 (기준을 맞춘) 에셋스왑과 정의상 같은 값이라 비교하지 않음
  frCmp = (k, g, t) => (frCv(k) ? frV('E', k, g, t) : frAsw(frC(k) ? 'CD' : 'KOFR', g, t)), frCn = (k) => (frZ(k) ? `CD 에셋스왑 (${frCv(k) ? '1M 기준으로 환산' : '91일 기준'})` : `${frC(k) ? 'CD' : 'KOFR'} 에셋스왑`);
// FRN 매수 + 같은 만기 IRS 고정 수취 (시트 M9) = IRS 고시금리 + 발행 스프레드 + (CD 1M − 91일. CD 1개월물만). 모든 날짜에 같은 발행 스프레드를 씀
const frRc = (k, t) => { const u = numP('frnS'), w = swap(frC(k) ? 'CD' : 'KOFR', t, 0), bs = frZ(k) ? frB() : null; if (u === null || !w || (frZ(k) && !bs)) return null; return keep(`frRc|${k}|${t}|${u}|${bs ? numP('frnB') : ''}`, ['swap'], () => w.map((x, i) => x + u / 100 + (bs ? bs[i] : 0))); };
const frV = (v, k, g, t) => {
  if (v === 'S') return frSp(k, g, t);
  if (v === 'G') { const a = frSp(k, g, t), b = frCmp(k, g, t); return a && b ? keep(`frG|${k}|${g}|${t}|${frZ(k) ? numP('frnB') + P().frnC : ''}`, ['krw', 'swap', 'frn'], () => map2(a, b, (x, y) => x - y)) : null; }
  if (v === 'E') { const a = frAsw(frC(k) ? 'CD' : 'KOFR', g, t), bs = frZ(k) ? frB() : null; return !a || (frZ(k) && !bs) ? null : bs ? keep(`frE|${g}|${t}|${numP('frnB')}`, ['krw', 'swap'], () => map2(a, bs, (x, y) => x - y * 100)) : a; }   // = 에셋스왑 + (91일 − 1M)
  if (v === 'R' || v === 'T') { const r = frRc(k, t); return v === 'R' || !r ? r : sub(`frT|${k}|${g}|${t}|${numP('frnS')}|${frZ(k) ? numP('frnB') : ''}`, ['krw', 'swap'], r, kv(g, t)); }
  if (v === 'X') return frEx(k, t);
  const y = frYtm(k, g, t); return !y ? y : sub(`frD|${k}|${g}|${t}|${numP('frnS')}|${frZ(k) ? numP('frnB') : ''}`, ['krw', 'frn', 'swap'], y, kv(g, t));
};
// 정의상 늘 0이 되는 보기는 쓰지 않음: CD 91일물(3개월 지급) FRN의 이론 스프레드는 에셋스왑과 같은 식, 이론 스프레드로 발행한 FRN의 YTM은 이표채 YTM과 같음
const frW = () => { const v = P().frnV; return !FRV[v] || (v === 'G' && frSame(frK())) || ('XDRT'.includes(v) && numP('frnS') === null) ? 'S' : v; };
const frName = (v) => { const u = numP('frnS'); return 'XDRT'.includes(v) && u !== null ? `${sg(u, 1).replace(/\.0$/, '')}bp 발행 ${{X: '기대수익률', D: 'YTM − 이표채 YTM', R: '+ IRS 리시브 수익률', T: '+ IRS 리시브 − 이표채 YTM'}[v]}` : FRV[v][0]; };
// 외화 FRN 시나리오(해외 묶음). ffx 자료: <지표><기준><값>|<만기>. 기준 c CRS(SOFR), f FX 스왑포인트
// 값 B 통화 베이시스 b(bp), K 외화 연금현가 ÷ 원화 연금현가, C 분기 지급으로 바꾼 CRS 금리(%), X 원화 할인계수. <지표>P·Q·S = 스프레드 0·100·300bp 외화 FRN의 자국 통화 YTM
const FFI = ['SOFR', 'ESTR', 'SONIA', 'TONA'], FFB = {SOFR: 360, ESTR: 360, SONIA: 365, TONA: 365}, FFC = {SOFR: '달러', ESTR: '유로', SONIA: '파운드', TONA: '엔'}, FFP = {SOFR: 'USDKRW', ESTR: 'EURKRW', SONIA: 'GBPKRW', TONA: 'JPYKRW'}, FFU = {SOFR: 'USD', ESTR: 'EURUSD', SONIA: 'GBPUSD', TONA: 'USDJPY'};
const FFV = {X: '적정 스프레드', G: '적정 스프레드 − 이론 KOFR 스프레드', B: '통화 베이시스 b', D: '호가 유불리 (KOFR 환산)'};
const ffMap = () => Object.fromEntries(String(P().ffrS || '').split(';').filter(Boolean).map((x) => x.split(':')).filter((x) => x.length === 2 && isFinite(+x[1])).map(([k, v]) => [k, +v]));
const ffIn = (i) => { const v = ffMap()[i]; return v === undefined ? null : v; };
const ffI = () => (FFI.includes(P().ffrC) ? P().ffrC : 'SOFR'), ffH = () => (P().ffrB === 'f' ? 'f' : 'c'), ffHn = (i) => (ffH() === 'f' ? 'FX 스왑포인트' : i === 'SOFR' ? 'CRS(SOFR)' : `CRS(SOFR) + ${FFU[i]} FX 스왑`);
const ffW = () => { const v = P().ffrV; return !FFV[v] || (v === 'D' && ffIn(ffI()) === null) ? 'X' : v; };   // 호가가 없으면 적정 스프레드
const ffS = (x, i, t) => S(`ffx:${i}${ffH()}${x}|${t}`);
const quad = (a, b, c, x) => a * (x - 1) * (x - 3) / 3 - b * x * (x - 3) / 2 + c * x * (x - 1) / 6;             // 0·1·3(×100bp) 세 점을 잇는 2차식
const ffV = (v, g, i, t) => {
  const b = ffS('B', i, t), k = ffS('K', i, t); if (!b || !k) return null; if (v === 'B') return b;
  const s0 = frSp('K3', g, t), u = ffIn(i); if (!s0 || (v === 'D' && u === null)) return null;
  // 적정 외화 스프레드 @ = (이론 KOFR 스프레드 − b) ÷ (외화 연금현가 ÷ 원화 연금현가). 이 값이면 KOFR로 바꿨을 때 이론 KOFR FRN과 같아짐
  return keep(`ff|${v}|${g}|${i}|${t}|${ffH()}|${v === 'D' ? u : ''}`, ['krw', 'frn', 'ffx'], () => { const o = new Float64Array(N).fill(NaN); for (let j = 0; j < N; j++) { const x = (s0[j] - b[j]) / k[j]; o[j] = v === 'X' ? x : v === 'G' ? x - s0[j] : b[j] + u * k[j] - s0[j]; } return o; });
};
const ffQ = (i) => `${i}${sg(ffIn(i), 1).replace(/\.0$/, '')}bp`;
const ffTitle = (v, g, i) => (v === 'B' ? `${i} FRN ${FFV.B} (${ffHn(i)} − KOFR)` : v === 'D' ? `${ko(g)} ${ffQ(i)} 호가 유불리, KOFR 환산` : `${ko(g)} ${i} FRN ${FFV[v]}`);
// 스왑 커브: 고시금리 그대로. 주 단위와 7M·8M 같은 만기는 빼고, 실제 호가가 있는 만기만(2.5Y 보간값은 쓰지 않음)
const SWCT = ['1M', '2M', '3M', '6M', '9M', '1Y', '1.5Y', '2Y', '2.5Y', '3Y', '4Y', '5Y', '6Y', '7Y', '8Y', '9Y', '10Y', '12Y', '15Y', '20Y', '25Y', '30Y', '40Y', '50Y'];
const swC = (m, list, nm, tens) => { const p = P(), g = list.includes(p[m + 'G']) ? p[m + 'G'] : list[0], val = (a, t) => (tensOf('swap', a).includes(t) ? S(`swap:${a}|${t}`) : null), T = SWCT.filter((t) => { const v = val(g, t); return v && lastIdx(v) >= 0 && !stale(v, m); });
  return curve(m, nm(g), T, (t) => val(g, t), {list, nm, tens, val, g, unit: '%', w: 80, set: (a, t) => ({[m + 'G']: a, [m + 'A']: '', [m + 'B']: t})}); };
const MODEL = {
  frn: () => {
    const p = P(), g = p.frnG, k = frK(), V = frW(), u = FRV[V][1], val = (a, t) => frV(V, k, a, t), tens = T3.filter((t) => { const v = val(g, t); return v && lastIdx(v) >= 0; }), nm = `${ko(g)} ${frI()} FRN${frPay()} ${frName(V)}`, ay = V === 'S' ? (a, t) => frYtm(k, a, t, true) : null;
    return {m: 'frn', name: nm, unit: u, dec: u === '%' ? 3 : 1, tens, val: (t) => val(g, t), zero: u === 'bp', flat: true, rows: {list: 'GXR'.includes(V) ? [g] : FRS, tens: T3, val, aux: ay, g, unit: u, set: (a, t) => ({frnG: a, frnT: t})},
      sel: () => { const t = pickT('frn', tens, '1Y'), c = V === 'S' ? (frSame(k) ? null : {name: frCn(k), v: frCmp(k, g, t)}) : V === 'R' || V === 'X' ? {name: '이표채 YTM', v: kv(g, t)} : V === 'E' && k !== 'C3' && k !== 'B3' ? {name: '이론 스프레드', v: frSp(k, g, t)} : null; return {key: t, title: `${nm} ${t}`, unit: u, dec: u === '%' ? 3 : 1, v: val(g, t), short: V === 'S' ? '이론 스프레드' : frName(V), cmp: c && c.v ? c : null, aux: ay && ay(g, t), auxN: '이론 YTM'}; }};
  },
  ffr: () => {
    const g = P().ffrG, i = ffI(), V = ffW(), tens = T3.filter((t) => { const v = ffV(V, g, i, t); return v && lastIdx(v) >= 0; }), nm = ffTitle(V, g, i);
    return {m: 'ffr', name: nm, unit: 'bp', dec: 1, tens, val: (t) => ffV(V, g, i, t), zero: true, flat: true, rows: {list: FFI, tens: T3, val: (a, t) => ffV(V, g, a, t), g: i, set: (a, t) => ({ffrC: a, ffrT: t})},
      sel: () => { const t = pickT('ffr', tens, '1Y'); return {key: t, title: `${nm} ${t}`, unit: 'bp', dec: 1, v: ffV(V, g, i, t), short: V === 'X' ? `적정 ${i} 스프레드` : FFV[V], cmp: V === 'X' ? {name: '이론 KOFR 스프레드', v: frSp('K3', g, t)} : null}; }};
  },
  ffc: () => { const g = P().ffrG, i = ffI(), V = ffW(), M = MODEL.ffr(); return {m: 'ffc', unit: 'bp', dec: 1, tens: [], val: () => null, rows: {list: V === 'B' ? [g] : FRS, tens: T3, val: (a, t) => ffV(V, a, i, t), g, t: M.sel().key, set: (a, t) => ({ffrG: a, ffrT: t})}}; },
  zcv: () => {
    const g = zcG(), V = zcW(), u = V === 'D' ? 'DF' : '%', tens = zcT(g).filter((t) => !stale(zcV(V, g, t), 'zcv'));
    return {m: 'zcv', name: `${zcN(g)} ${ZCV[V]}`, unit: u, dec: decU(u), tens, val: (t) => zcV(V, g, t), flat: true, rows: {list: ZCG.map((x) => x[0]), nm: zcN, w: 80, tens: ZCT, val: (a, t) => zcV(V, a, t), g, unit: u, set: (a, t) => ({zcvG: a, zcvT: t})},
      sel: () => { const t = pickT('zcv', tens, tens.includes('3Y') ? '3Y' : '1Y'); return {key: t, title: `${zcN(g)} ${t} ${ZCV[V]}`, unit: u, dec: decU(u), v: t ? zcV(V, g, t) : null}; }};
  },
  ktb: () => { const g = P().ktbG; return curve('ktb', ko(g), tensOf('krw', g), (t) => kv(g, t)); },
  swk: () => swC('swk', ['CD', 'KOFR'], ko, ['3M', '6M', '9M', '1Y', '1.5Y', '2Y', '3Y', '4Y', '5Y', '7Y', '10Y', '20Y', '30Y']),
  crd: () => { const g = P().crdG; return curve('crd', ko(g), tensOf('krw', g), (t) => kv(g, t), {list: SEC, tens: T3, val: kv, g, unit: '%', set: (a, t) => ({crdG: a, crdA: '', crdB: t})}); },
  gsp: () => { const g = P().gspG, one = (a) => (t) => sub(`gsp|${a}|${t}`, ['krw'], kv(a, t), kv('국고', t)); return spreadM('gsp', `${ko(g)} − 국고`, tensOf('krw', g), one(g), {list: SEC, tens: T3, val: (a, t) => one(a)(t), g, set: (a, t) => ({gspG: a, gspT: t})}); },
  asc: () => asw('asc', 'CD'), ask: () => asw('ask', 'KOFR'),
  xsp: () => { const a = P().xspA, b = P().xspB; return spreadM('xsp', `${ko(a)} − ${ko(b)}`, inter(tensOf('krw', a), tensOf('krw', b)), (t) => sub(`gsp|${a}|${b}|${t}`, ['krw'], kv(a, t), kv(b, t)), {list: ['국고', ...SEC].filter((x) => x !== b), tens: T3, val: (x, t) => sub(`gsp|${x}|${b}|${t}`, ['krw'], kv(x, t), kv(b, t)), g: a, set: (x, t) => ({xspA: x, xspT: t})}); },
  cry: () => cryM('cry', ['국고', '통안', '공사AAA', '공사AA+', '산금', '시은AAA', '여전AA+', '여전AA0', '여전AA-', '회사채AAA', '회사채AA+', '회사채AA-', 'CD', 'KOFR']),
  bas: () => { const k = P().basK; return spreadM('bas', `CD IRS − ${ko(k)}`, inter(swT('CD'), swT(k)), (t) => sub(`bas|${k}|${t}`, ['swap'], S(`swap:CD|${t}`), S(`swap:${k}|${t}`))); },
  bfw: () => fwdM('bfw', P().bfwG, P().bfwG === 'D' ? 'CD − KOFR 선도금리 차' : `${ko(P().bfwG)} 선도금리`),
  gov: () => { const g = P().govG; return curve('gov', g + (g === '한국' ? ' 국고' : ''), gTens(g), (t) => gvv(g, t), null); },
  swo: () => swC('swo', ['SOFR', 'ESTR', 'SONIA', 'TONA', 'CORRA'], zcN, ['1M', '3M', '6M', '1Y', '2Y', '3Y', '5Y', '7Y', '10Y', '15Y', '20Y', '30Y']),
  xgv: () => { const a = P().xgvA, b = P().xgvB; return spreadM('xgv', `${a} − ${b}`, inter(gTens(a), gTens(b)), (t) => sub(`xgv|${a}|${b}|${t}`, gDs(a, b), gvv(a, t), gvv(b, t)), null, '10Y'); },
  xgm: () => { const b = P().xgvB; return {m: 'xgm', unit: 'bp', dec: 1, tens: [], val: () => null, rows: {list: NAT.filter((x) => x !== b), tens: ['1Y', '2Y', '3Y', '5Y', '7Y', '10Y', '20Y', '30Y'], val: (a, t) => { const x = gvv(a, t), y = gvv(b, t); return x && y ? sub(`xgv|${a}|${b}|${t}`, ['krw', 'govt', 'govt_long'], x, y) : null; }, g: P().xgvA, t: P().xgvT, set: (a, t) => ({xgvA: a, xgvT: t})}}; },
  aso: () => { const g = P().asoG, cv = P().cvo === '1', one = (a) => (t) => { const y = gvv(a, t), s = swap(OIS[a], t, cv ? (SEMI[a] ? 2 : 1) : 0); return y && s ? sub(`aso|${a}|${t}|${cv}`, ['govt', 'govt_long', 'swap'], y, s) : null; };
    return spreadM('aso', `${g} 국채 − ${OIS[g]}`, inter(gTens(g), swT(OIS[g])), one(g), {list: Object.keys(OIS).filter((x) => x !== '캐나다'), tens: ['1Y', '2Y', '3Y', '5Y', '7Y', '10Y', '15Y', '20Y', '30Y'], val: (a, t) => one(a)(t), g, set: (a, t) => ({asoG: a, asoT: t})}, '10Y'); },
  cro: () => cryM('cro', Object.keys(ONI)),
  fxs: () => { const g = P().fxsG, T = ['1M', '2M', '3M', '6M', '9M', '1Y']; return {m: 'fxs', name: `${g} 스왑레이트`, unit: '%', dec: 3, tens: T, val: (t) => S(`fx:${g}|${t}`), sel: () => { const t = pickT('fxs', T, '3M'); return {key: t, title: `${g} ${t} 스왑레이트, 연율`, unit: '%', dec: 3, v: S(`fx:${g}|${t}`)}; },
    rows: {list: ['USDKRW', 'EURKRW', 'JPYKRW', 'GBPKRW', 'AUDKRW', 'CNHKRW', 'CADKRW', 'EURUSD', 'USDJPY', 'GBPUSD', 'AUDUSD', 'USDCNH', 'USDCAD'], tens: T, val: (a, t) => S(`fx:${a}|${t}`), g, unit: '%', set: (a, t) => ({fxsG: a, fxsT: t})}}; },
  crs: () => { const b = P().crsG; return spreadM('crs', `CRS(SOFR) − ${ko(b)}`, inter(swT('CRS'), swT(b)), (t) => sub(`crs|${b}|${t}`, ['swap'], S(`swap:CRS|${t}`), S(`swap:${b}|${t}`)), null); },
  prm: () => { const p = P(), w = prmW(), T = PRT[p.prmH], b = p.prmB === 'USD' ? '미국 국채' : '국고'; return {...spreadM('prm', `${w === '한국' ? '한국 국고' : NAT.includes(w) ? w + ' 국채' : ko(w)} 헤지 후 − ${b}`, T.filter((t) => prmV(w, t)), (t) => prmV(w, t), null), T}; },
  mpf: () => fwdM('mpf', P().mpfG, `${ko(P().mpfG)} 선도금리`),
  fxi: () => { const v = FXIV[P().fxiV] ? P().fxiV : 'K', [name, unit] = FXIV[v], dec = unit === '%' ? 3 : 1, tens = FXI_T.filter((t) => lastIdx(fxi(v, t)) >= 0); return {m: 'fxi', name, unit, dec, tens, val: (t) => fxi(v, t), zero: unit === 'bp', sel: () => { const t = pickT('fxi', tens, '3M'); return {key: t, title: `${name} ${t}`, unit, dec, v: t ? fxi(v, t) : null}; }}; },
  pol: () => { const g = P().polG; return {m: 'pol', name: g, unit: '%', dec: 2, tens: [], val: () => null, sel: () => ({key: g, title: `${g} ${/KOFR|SOFR|ESTR|SONIA|TONA|EFFR/.test(g) ? '1일물 금리' : '정책금리'}`, unit: '%', dec: /KOFR|SOFR|ESTR|SONIA|TONA|EFFR/.test(g) ? 3 : 2, v: S('policy:' + g)})}; },
  eqw: () => eqModel('eqw'), eqk: () => eqModel('eqk'), eqj: () => eqModel('eqj'), equ: () => eqModel('equ'),
  cmp: () => { const s = cmpSel(); return {m: 'cmp', name: s.title, unit: s.unit, dec: s.dec, tens: [], val: () => null, sel: () => s}; },
};
const mOf = (e) => e.closest('[data-m]').dataset.m;
const dsOf = (m) => (m === 'cmp' ? cmpDs() : MODEL_DS[m]());
const ready = (box, ids) => {
  const st = ids.map((i) => dash.data(i).status);
  if (st.every((s) => s === 'ok')) return true;
  if (box) box.replaceChildren(el('p', 'sub', st.includes('error') || st.includes('missing') ? '데이터 불러오기 실패' : '불러오는 중'));
  return false;
};
// 같은 자료·설정·폭이면 다시 그리지 않는다(다른 자료가 도착할 때마다 전체를 다시 그리던 부분)
const SIG = new WeakMap(), LIVE = new Set(['sw-out']);
const draw = (n, fn) => dash.draw(n, (e) => {
  const m = mOf(e), ids = dsOf(m); if (!ready(e, ids)) { SIG.delete(e); return; }
  const k = LIVE.has(n) ? null : ids.map((d) => verOf(dash.data(d).data)).join(',') + '|' + e.clientWidth + '|' + zoomTag(e) + '|' + JSON.stringify(P());
  if (k && SIG.get(e) === k) return;
  fn(e, MODEL[m](), m); if (k) SIG.set(e, k);
});
// 첫 화면이 다 그려진 뒤 나머지 자료를 미리 받아 탭 전환을 빠르게 한다
const ALLDS = ['policy', 'mpc', 'krw', 'swap', 'zero', 'df', 'govt', 'govt_long', 'fwd', 'fx', 'frn', 'ffx'];
let preT = null; const prefetch = () => { if (preT === false) return; clearTimeout(preT); preT = setTimeout(() => { preT = false; const go = (q) => { if (!q.length) return; dash.data(q[0]); setTimeout(() => go(q.slice(1)), 400); }; go(ALLDS.filter((d) => dash.data(d).status !== 'ok')); }, 2500); };

// ---------------------------------------------------------------- 화면 전환과 선택
const root = document.querySelector('.mm'); 
// 밝은 화면과 어두운 화면의 차트 색을 나눈다. 글자색의 밝기로 판단
const theme = () => { const c = getComputedStyle(root).color.match(/[\d.]+/g)?.map(Number) || [0, 0, 0], k = getComputedStyle(root).color.startsWith('rgb') ? 255 : 1; root.classList.toggle('dk', (c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1) / k > 0.5); };
theme(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => setTimeout(theme, 60)); new MutationObserver(theme).observe(document.documentElement, {attributes: true});
const TABS = [...root.querySelectorAll('[data-tab]')].map((b) => b.dataset.tab);
const open = (id, link) => {
  const on = TABS.includes(id) ? id : TABS[0];
  root.querySelectorAll('section').forEach((s) => { s.hidden = s.id !== on; });
  root.querySelectorAll('[data-tab]').forEach((b) => { const x = b.dataset.tab === on; b.setAttribute('aria-selected', x); b.tabIndex = x ? 0 : -1; if (x && link === undefined) b.scrollIntoView({block: 'nearest', inline: 'center'}); });
  if (link) dash.setLink(on);
};
open(location.hash.slice(1));
root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => open(b.dataset.tab, true)));
root.querySelectorAll('.nav').forEach((n) => n.addEventListener('keydown', (e) => {
  const k = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!k) return; e.preventDefault();
  const bs = [...n.querySelectorAll('[data-tab]')], b = bs[(bs.indexOf(document.activeElement) + k + bs.length) % bs.length]; b.focus(); open(b.dataset.tab, true);
}));
root.querySelectorAll('[data-p] button').forEach((b) => b.addEventListener('click', () => dash.setParams({[b.parentElement.dataset.p]: b.dataset.v})));
root.querySelectorAll('[data-set] button').forEach((b) => b.addEventListener('click', () => dash.setParams(Object.fromEntries(b.dataset.v.split('&').map((x) => x.split('='))))));
root.querySelectorAll('select[data-sel]').forEach((s) => s.addEventListener('change', () => dash.setParams({[s.dataset.sel]: s.value})));
root.querySelectorAll('input[data-par]').forEach((x) => x.addEventListener('change', () => dash.setParams({[x.dataset.par]: x.value.trim()})));
root.querySelectorAll('input[data-zcd]').forEach((x) => x.addEventListener('change', () => { if (!x.value || x.validity.valid) dash.setParams({zcvD: x.value}); }));
root.querySelectorAll('[data-spr] input').forEach((x) => x.addEventListener('change', () => { const g = P().croG, mp = croMap(), v = parseFloat(x.value.replace(/,/g, '')); if (v === v && v !== 0) mp[g] = v; else delete mp[g]; dash.setParams({croS: Object.entries(mp).map(([a, b]) => `${a}:${b}`).join(';')}); }));
root.querySelectorAll('[data-fsp] input').forEach((x) => x.addEventListener('change', () => { const g = FFI.includes(P().ffrC) ? P().ffrC : 'SOFR', mp = ffMap(), v = parseFloat(x.value.replace(/,/g, '')); if (v === v) mp[g] = v; else delete mp[g]; dash.setParams({ffrS: Object.entries(mp).map(([a, b]) => `${a}:${b}`).join(';')}); }));
root.querySelectorAll('[data-multi] button').forEach((b) => b.addEventListener('click', () => {
  const k = b.parentElement.dataset.multi, all = [...b.parentElement.querySelectorAll('button')].map((x) => x.dataset.v), on = P()[k].split(','), v = b.dataset.v, nx = on.includes(v) ? on.filter((x) => x !== v) : [...on, v];
  if (nx.length) dash.setParams({[k]: all.filter((t) => nx.includes(t)).join(',')});
}));
dash.onData(() => {
  const p = P(); root.classList.toggle('big1', p.lay === '1'); prefetch();
  root.querySelectorAll('[data-p] button').forEach((b) => b.setAttribute('aria-pressed', String(p[b.parentElement.dataset.p]) === b.dataset.v));
  root.querySelectorAll('[data-set] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v.split('&').every((x) => { const [k, v] = x.split('='); return String(p[k] ?? '') === v; })));
  root.querySelectorAll('select[data-sel]').forEach((s) => { if (document.activeElement !== s) s.value = p[s.dataset.sel]; });
  root.querySelectorAll('input[data-par]').forEach((x) => { if (document.activeElement !== x) x.value = p[x.dataset.par] ?? ''; });
  root.querySelectorAll('[data-multi] button').forEach((b) => b.setAttribute('aria-pressed', p[b.parentElement.dataset.multi].split(',').includes(b.dataset.v)));
  root.querySelectorAll('[data-when]').forEach((e) => { const [k, v] = e.dataset.when.split('='); e.hidden = !v.split(',').includes(String(p[k])); });
});
let hid = [];
window.addEventListener('beforeprint', () => { hid = [...root.querySelectorAll('section[hidden]')]; hid.forEach((s) => { s.hidden = false; }); });
window.addEventListener('afterprint', () => { hid.forEach((s) => { s.hidden = true; }); hid = []; });
const ymd = (i) => `${YEAR[i]}. ${+ISO[i].slice(5, 7)}. ${+ISO[i].slice(8)}.`, mdd = (i) => `${+ISO[i].slice(5, 7)}/${+ISO[i].slice(8)}`;
dash.draw('asof', (e) => { const v = dash.data('policy').status === 'ok' ? S('policy:한국') : null, i = lastIdx(v); e.textContent = i < 0 ? '—' : ymd(i); });

// ---------------------------------------------------------------- 공통 카드
// 현재와 과거 시점은 각자 색, 올해 첫날은 회색 점선
const SC = (k) => (k === 5 ? 'var(--c7)' : k === 6 ? color(5) : color(k)), PN = PAST.map((j) => SNAP[j]);
const SN = ['현재', '1주', '1개월', '3개월', '6개월', '연초', '1일'], HT = () => (P().lay === '1' ? 420 : 320);
const asofM = (M) => Math.max(-1, ...M.tens.map((t) => lastIdx(M.val(t))));
const lastOf = (m) => Math.max(-1, ...dsOf(m).filter((d) => d !== 'govt_long').map(dsLast));       // 이 화면 자료의 기준일. 값이 끊긴 만기는 표에서 뺀다
// 최근 값이 끊긴 시리즈인지(기준일보다 8영업일 넘게 앞에서 끝남). 날짜는 끊긴 경우 연도까지 적는다
const stale = (v, m) => lastIdx(v) < lastOf(m) - 8;
const dOf = (i, m) => (i < lastOf(m) - 8 ? `${ISO[i]}에서 끊김` : mdd(i));
const KEYT = ['3M', '1Y', '3Y', '5Y', '10Y', '30Y', '2Y', '20Y', '6M', '7Y', '50Y', '15Y', '9M', '4Y', '0–3M', '12M', '24M', '36M', '48M', '6M', '18M', '30M', '42M', '54M'];
const snapHid = () => String(P().so || '').split(',').filter(Boolean);
// 자리가 모자라면 많이 쓰는 만기부터 적는다
const curveTicks = (tens, iw) => { const st = iw / Math.max(1, tens.length - 1), pr = (i) => { const k = KEYT.indexOf(tens[i]); return k < 0 ? 99 : k; }, o = [], w = (t) => t.length * 7.2 + 9; for (const i of d3.range(tens.length).sort((a, b) => pr(a) - pr(b))) if (o.every((k) => Math.abs(k - i) * st >= (w(tens[k]) + w(tens[i])) / 2)) o.push(i); return o.sort((a, b) => a - b); };
draw('snapchart', (e, M, m) => {
  const tens = M.tens, i = asofM(M); if (i < 0) { e.replaceChildren(el('p', 'sub', '값 없음')); return; }
  const vs = tens.map((t) => snap(M.val(t), i)), hid = snapHid(), on = (k) => (k === 6 ? hid.includes('6') : !hid.includes(String(k)));   // 1일 전은 현재 선과 거의 겹쳐 처음에는 꺼 둠(누르면 켜짐)
  const ser = [0, ...PAST].map((k) => ({k, name: SNAP[k], color: SC(k), halo: k === 0, w: k === 0 ? 3 : 1.8, dash: k === 5 ? '5 4' : null, marks: k === 0, tag: SN[k], tagColor: k === 5 ? 'var(--color-fg-muted)' : null, pts: vs.map((v, j) => [j, v[k]]).filter((p) => !bad(p[1]))})).filter((q) => on(q.k)).reverse();
  const box = el('div'), n = tens.length; e.replaceChildren(); e.append(chips([0, ...PAST].map((k) => [k, SNAP[k]]).map(([k, x]) => [k ? x : `${x} (${dOf(i, m)})`, SC(k), on(k), k === 5, () => { const c = String(k); if (k) dash.setParams({so: (hid.includes(c) ? hid.filter((z) => z !== c) : [...hid, c]).join(',')}); }, () => box._hl?.(x), () => box._hl?.(null)]))); e.append(box);
  line(box, {h: Math.max(270, Math.min(400, n * 30 - 108)), x: 'num', zero: !!M.zero, dec: M.dec, series: ser, xd: [0, Math.max(1, n - 1)], label: `${M.name} 만기별 현재와 과거`, xt: (iw) => curveTicks(tens, iw), xf: (j) => tens[j] ?? '', tt: (j) => (M.fwd ? (j ? `${parseInt(tens[j])}개월 뒤 3개월 금리` : '현재 3개월 금리') : tens[j])});
  // 커브 아래: 고른 시점 대비 만기별 변동
  const c = +P().cp, k = kU(M.unit), g = box.querySelector('svg g line'), bx = el('div', 'bars'), hd = el('div', 'bar between bh'), sg1 = el('div', 'sg');
  sg1.append(...PAST.map((q) => { const b = el('button', '', SN[q]); b.setAttribute('aria-pressed', c === q); b.onclick = () => dash.setParams({cp: String(q)}); return b; })); hd.append(el('span', 'sub', `${SNAP[c]} 대비 변동 (${M.unit === 'DF' ? '0.0001' : 'bp'})`), sg1); e.append(hd, bx);
  dbars(bx, tens, tens.map((t, q) => (vs[q][0] - vs[q][c]) * k), {l: g ? +g.getAttribute('x1') : 44, r: g ? Math.max(12, bx.clientWidth - +g.getAttribute('x2')) : 50, h: 112, label: `${M.name} ${SNAP[c]} 대비 변동`});
});
// 켜고 끄는 이름표. [이름, 색, 켜짐, 점선, 누름, 올림, 내림]
const chips = (items) => { const r = el('div', 'lgs'); for (const [n, c, on, ds, go, ov, ou] of items) { const b = el('button', on ? '' : 'off'), i = el('i', ds ? 'ds' : ''); i.style.color = c; b.append(i, n); b.type = 'button'; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', on); b.onclick = go; if (ov) { b.onpointerenter = ov; b.onpointerleave = ou; } r.append(b); } return r; };
const thead = (cols) => { const h = el('thead'), r = el('tr'); cols.forEach((c) => r.append(el('th', '', c))); h.append(r); return h; };
const clickable = (r, go, on) => { r.tabIndex = 0; r.className = 'pick'; r.setAttribute('aria-selected', on); r.onclick = go; r.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }; return r; };
// 시점 비교 행: 현재 값 + 각 시점 대비 변동(bp) 또는 그때의 수준
const snapCells = (tr, s, unit, dec) => {
  const lv = P().tv === 'L'; tr.append(el('td', 'num b', f1(s[0], dec)));
  for (const j of PAST) tr.append(lv ? el('td', 'num', f1(s[j], dec)) : el('td', 'num ' + chgC(s[0] - s[j], unit), chg(s[0] - s[j], unit)));
};
// 1년 최저~최고 사이의 위치
const posCell = (q) => { const d = el('td', 'pos'); if (q.pct === null) { d.textContent = '—'; return d; } const b = el('i'), k = el('b'); k.style.left = q.pct + '%'; b.append(k); d.append(b, el('span', 'num', q.pct + '%')); return d; };
draw('snaptable', (e, M) => {
  const i = asofM(M), t = el('table', 'tight'), b = el('tbody'), sel = M.sel().key, cur = M.unit === '%' && !M.fwd && !M.flat && M.m !== 'fxs' && M.m !== 'fxi';
  t.append(thead([M.fwd ? '시작' : '만기', `현재 (${M.unit})`, ...PN]), b);
  for (const x of M.tens) { const s = snap(M.val(x), i); if (bad(s[0])) continue; const tr = clickable(el('tr'), () => dash.setParams(cur ? {[M.m + 'A']: '', [M.m + 'B']: x} : {[M.m + 'T']: x}), x === sel); tr.append(el('td', '', x)); snapCells(tr, s, M.unit, M.dec); b.append(tr); }
  e.replaceChildren(t);
});
// 만기 조합 표
const PAIRS = ['3M*6M', '3M*1Y', '6M*9M', '6M*1Y', '6M*2Y', '6M*3Y', '9M*1Y', '9M*2Y', '9M*3Y', '1Y*2Y', '1Y*3Y', '2Y*3Y', '2Y*5Y', '2Y*10Y', '3Y*5Y', '3Y*10Y', '3Y*30Y', '5Y*10Y', '5Y*30Y', '10Y*20Y', '10Y*30Y', '20Y*30Y', '9M*1Y*2Y', '1Y*3Y*5Y', '2Y*3Y*5Y', '2Y*5Y*10Y', '3Y*5Y*10Y', '5Y*10Y*30Y', '10Y*20Y*30Y'];
draw('pairs', (e, M, m) => {
  const p = P(), T = [['스프레드', 2], ['버터플라이', 3]].map(([n, k]) => {
    const t = el('table', 'tight'), b = el('tbody'); t.append(thead([`${n} (bp)`, '현재', ...PN, '1년 위치']), b);
    for (const x of PAIRS) {
      const l = x.split('*'); if (l.length !== k || !l.every((q) => M.tens.includes(q))) continue;
      const [A, B, C] = k === 3 ? [l[0], l[2], l[1]] : [l[0], l[1], ''], a = M.val(A), z = M.val(B), c = C ? M.val(C) : null;
      const v = C ? keep(`fly|${M.name}|${A}|${C}|${B}`, dsOf(m), () => c.map((q, i) => (2 * q - a[i] - z[i]) * 100)) : sub(`leg|${M.name}|${A}|${B}`, dsOf(m), z, a), i = lastIdx(v); if (i < 0) continue;
      const tr = clickable(el('tr'), () => dash.setParams({[m + 'A']: A, [m + 'B']: B, [m + 'C']: C}), p[m + 'A'] === A && p[m + 'B'] === B && (p[m + 'C'] || '') === C);
      tr.append(el('td', '', x.replace(/\*/g, '–'))); snapCells(tr, snap(v, i), 'bp', 1); tr.append(posCell(stat(v, i))); b.append(tr);
    }
    const w = el('div', 'scroll'); w.append(t); return b.children.length ? w : null;
  }).filter(Boolean);
  e.replaceChildren(...T);
});
draw('legs', (e, M, m) => {
  const mk = (k, lab, none) => { const l = el('label', 'seg'), s = el('select', 'dash-select'); s.setAttribute('aria-label', lab); if (none) s.append(new Option(none, '')); s.append(...M.tens.map((t) => new Option(t, t))); s.value = M.tens.includes(P()[m + k]) ? P()[m + k] : none ? '' : '10Y'; s.onchange = () => dash.setParams({[m + k]: s.value}); l.append(el('span', '', lab), s); return l; };
  e.replaceChildren(mk('A', '짧은 만기', '없음 (금리 수준)'), mk('C', '가운데', '없음'), mk('B', '긴 만기'));
});
// 히트맵 표
draw('matrix', (e, M, m) => {
  const R = M.rows, i0 = lastOf(m); if (!R) { e.replaceChildren(); return; }
  const unit = R.unit || M.unit, dec = unit === 'DF' ? 4 : decU(unit), nm = R.nm || ko, cp = +P().cp, t = el('table', R.aux ? 'mx axt' : 'mx'), b = el('tbody'), selT = R.t ?? M.sel?.().key;
  const tens = R.tens.filter((x) => R.list.some((a) => R.val(a, x))); t.style.minWidth = (R.aux ? 96 : 112) + tens.length * (R.w ? R.w : R.aux ? 97 : unit === '%' || unit === 'DF' ? 92 : 82) + 'px'; t.append(thead(['', ...tens]), b);
  for (const a of R.list) {
    const tr = el('tr'); tr.append(el('td', '', nm(a))); let any = false;
    for (const x of tens) {
      const v = R.val(a, x), i = lastIdx(v), td = el('td'); if (i < i0 - 8) { td.append(el('div', 'c fl', '—')); tr.append(td); continue; } any = true;
      const s = snap(v, i), d = s[0] - s[cp], sx = stat(v, i), q = sx.max - sx.min < (unit === '%' ? 0.0005 : unit === 'DF' ? 0.000005 : 0.05) ? null : unit === 'σ' ? Math.max(0, Math.min(100, 50 + 25 * s[0])) : sx.pct, held = R.held?.(x), c = el('div', 'c num'); c.append(el('span', '', f1(s[0], dec)), el('small', cls(d * kU(unit), unit === 'DF' ? 0 : 1), sg(d * kU(unit), unit === 'DF' ? 0 : 1))); if (R.aux) { const y = R.aux(a, x)?.[i]; c.classList.add('ax'); if (y === y && y !== undefined) c.firstChild.append(el('em', '', ` (${f1(y, 3)}%)`)); }
      if (held) c.style.background = 'color-mix(in srgb,var(--color-fg) 9%,transparent)'; else if (q !== null) c.style.background = `color-mix(in srgb,${q >= 50 ? '#dc2138' : '#1f62e0'} ${Math.round(Math.abs(q - 50) * 0.85)}%,transparent)`;
      const go = () => dash.setParams(R.set(a, x)); td.tabIndex = 0; td.setAttribute('aria-selected', a === R.g && x === selT); td.setAttribute('aria-label', `${nm(a)} ${x} ${f1(s[0], dec)}${unit === 'σ' ? 'σ' : `, 1년 백분위 ${q ?? '없음'}`}${held ? ', 만기 보유' : ''}`);
      td.onclick = go; td.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }; td.append(c); tr.append(td);
    }
    if (any) b.append(tr);
  }
  e.replaceChildren(t);
});
// ---------------------------------------------------------------- FRN, 외화 FRN
const tdN = (v, d = 1, c = '') => el('td', 'num ' + c, f1(v, d)), tdS = (v, c = '') => el('td', 'num ' + c + ' ' + cls(v), sg(v));
draw('frn-mt', (e, M) => {
  const V = frW(), sec = e.closest('section'), K = frK(), off = {G: frSame(K) ? (K === 'C3' ? 'CD 91일물 3개월 지급은 이론 스프레드와 에셋스왑이 같은 값' : 'CD 1개월물 3개월 지급은 이론 스프레드와 1M 기준으로 환산한 에셋스왑이 같은 값') : ''}; if (numP('frnS') === null) for (const x of 'XDRT') off[x] = '발행 스프레드를 넣으면 볼 수 있음';
  const hint = sec.querySelector('[data-frhint]'); if (hint) hint.hidden = numP('frnS') !== null;
  sec.querySelectorAll('[data-p=frnV] button').forEach((b) => { b.disabled = !!off[b.dataset.v]; b.title = off[b.dataset.v] || ''; b.setAttribute('aria-pressed', b.dataset.v === V); });
  const nt = {G: frZ(K) ? (frCv(K) ? '기준을 CD 1M로 맞춘 뒤 남는 차이(복리 계산 차이), 섹터와 무관' : '91일 − 1M 금리 차이 + 복리 계산 차이, 섹터와 무관') : K === 'C9' ? '매월 그때의 91일 금리를 받는 효과, 섹터와 무관' : '룩백과 이자 지급 주기에서 나는 차이, 섹터와 무관', X: '커브 선도금리 평균 + 발행 스프레드, 섹터와 무관', R: '발행 스프레드가 같으면 섹터와 무관', E: 'FRN + IRS 리시브가 이표채 YTM과 같아지는 스프레드' + (frZ(K) ? '' : K === 'C3' ? '. 에셋스왑, 이론 스프레드와 같은 값' : '. 에셋스왑과 같은 값'), S: K === 'C3' ? 'CD 에셋스왑과 같은 값' : K === 'B3' ? 'CD 에셋스왑에 91일 − 1M을 더한 값과 같음' : ''}[V];
  e.textContent = `${M.rows.list.length === 1 ? '' : '섹터·'}만기별 ${frI()} FRN${frPay()} ${frName(V)} (${M.unit})${nt ? ' · ' + nt : ''}`;
});
draw('frn-tt', (e) => { const p = P(); e.textContent = `${ko(p.frnG)} ${frI()} FRN 만기별 계산 (${frF() === '1' ? 1 : 3}개월 지급)`; });
draw('frn-bs', (e) => {   // CD 1M − 91일 베이시스
  const v = frB0(), j = lastIdx(v), u = numP('frnB'); if (P().frnI !== 'CD1M') { e.replaceChildren(); return; }
  if (j < 0) { e.replaceChildren(el('p', 'sub', 'CD 1개월물 자료 없음. 베이시스를 직접 넣으면 계산')); return; }
  const x = snap(v, j), q = stat(v, j), bx = (n, a, d) => { const w = el('div'); w.append(el('span', '', n), el('b', 'num', a)); if (d !== undefined) w.append(el('span', 'num ' + cls(d), sg(d) + 'bp')); return w; };
  e.replaceChildren(bx(`CD 1M − 91일 (${mdd(j)})`, sg(x[0]) + 'bp'), bx('CD 1M / 91일', `${f1(S('swap:CD1M|1M')[j], 2)} / ${f1(S('swap:CD|3M')[j], 2)}`), ...PAST.map((j) => bx(SNAP[j], bad(x[j]) ? '—' : sg(x[j]) + 'bp', bad(x[j]) ? undefined : x[0] - x[j])), bx('1년 최저~최고', `${sg(q.min)} ~ ${sg(q.max)}`), ...(u === null ? [] : [bx('계산에 쓰는 값', sg(u) + 'bp')]));
});
draw('frn-table', (e, M) => {
  const p = P(), g = p.frnG, k = frK(), i = frI(), sx = frX(), u = numP('frnS'), t = el('table', 'tight'), b = el('tbody'), sel = M.sel().key, c1 = frZ(k), c3 = k === 'C3', un = `${i}${u === null ? '' : sg(u, 1).replace(/\.0$/, '')}bp`, bs = c1 ? frB() : null;
  t.append(thead(['만기', '이표채 YTM', `${sx} IRS`, ...(c1 ? [k === 'C1' ? '평균 기대 CD 91일 (월 지급 환산)' : '평균 기대 CD 91일', '1M − 91일 (bp)'] : []), `평균 기대 ${i}`, ...(c3 ? ['이론 스프레드 = 에셋스왑', '이론 YTM'] : ['이론 스프레드', '이론 YTM', ...(c1 ? ['에셋스왑 (91일 기준)', '에셋스왑 (1M 환산)'] : ['에셋스왑']), ...(frSame(k) ? [] : ['차이'])])]), b);
  const t2 = el('table', 'tight'), b2 = el('tbody'); t2.append(thead(['만기', '이론 스프레드', '입력 − 이론 (bp)', '기대수익률', '발행 YTM', '이표채 YTM', '이표채 대비 (bp)', 'FRN + IRS 리시브', '이표채 대비 (bp)', ...(c1 ? ['손익분기 1M − 91일 (bp)'] : [])]), b2);
  for (const x of T3) {
    const s = frSp(k, g, x), j = lastIdx(s); if (j < 0 || stale(s, 'frn')) continue;
    const at0 = (v) => (v ? v[j] : NaN), y = at0(kv(g, x)), w = at0(swap(sx, x, 0)), tr = clickable(el('tr'), () => dash.setParams({frnT: x}), x === sel);
    tr.append(el('td', '', x), tdN(y, 3), tdN(w, 3), ...(c1 ? [tdN(at0(S(`frn:${frD(k)}R|${x}`)), 3), tdS(at0(bs) * 100)] : []), tdN(at0(frR(k, x)), 3), tdN(s[j], 1, 'b'), tdN(at0(frYtm(k, g, x, true)), 3, 'b'), ...(c3 ? [] : [tdN(at0(frAsw(sx, g, x))), ...(c1 ? [tdN(at0(frV('E', k, g, x)))] : []), ...(frSame(k) ? [] : [tdS(at0(frV('G', k, g, x)))])]));
    b.append(tr); if (u === null) continue;
    const r2 = clickable(el('tr'), () => dash.setParams({frnT: x}), x === sel), rc = at0(frRc(k, x));
    r2.append(el('td', '', x), tdN(s[j]), tdS(u - s[j]), tdN(at0(frEx(k, x)), 3, 'b'), tdN(at0(frYtm(k, g, x)), 3, 'b'), tdN(y, 3), tdS(at0(frV('D', k, g, x)), 'b'), tdN(rc, 3, 'b'), tdS((rc - y) * 100, 'b'), ...(c1 ? [tdS(at0(bs) * 100 - (u - s[j]))] : [])); b2.append(r2);
  }
  e.replaceChildren(t); if (u !== null) { const h = el('h3', '', `${un}로 발행된 물건을 산 경우`); h.style.margin = '18px 0 6px'; e.append(h, t2); }
});
draw('ffr-mt', (e) => { const V = ffW(), g = P().ffrG; e.textContent = `${V === 'B' ? '' : ko(g) + ' '}외화별 ${FFV[V]} (bp)${V === 'D' ? ` · 호가를 넣은 외화만 표시` : ''}`; });
draw('ffc-mt', (e) => {
  const V = ffW(), i = ffI(), sec = e.closest('section'), ip = sec.querySelector('[data-fsp] input'), lb = sec.querySelector('[data-fsp] span'), bt = sec.querySelector('[data-p=ffrV] [data-v=D]');
  if (lb) lb.textContent = `실제 호가 ${i} + (bp)`; if (ip && (document.activeElement !== ip || ip.dataset.g !== i)) { ip.value = ffIn(i) ?? ''; ip.dataset.g = i; }
  if (bt) { bt.disabled = ffIn(i) === null; bt.title = bt.disabled ? '실제 호가를 넣으면 볼 수 있음' : ''; }
  sec.querySelectorAll('[data-p=ffrV] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === V));
  e.textContent = V === 'X' ? `섹터·만기별 적정 ${i} 스프레드 (bp) · 이론 KOFR FRN과 같아지는 @` : V === 'G' ? `섹터·만기별 적정 ${i} 스프레드 − 이론 KOFR 스프레드 (bp)` : V === 'B' ? `만기별 통화 베이시스 b (bp) · ${ffHn(i)} − KOFR, 섹터와 무관` : `섹터·만기별 ${ffQ(i)} 호가의 유불리, KOFR 환산 (bp)`;
});
// 고른 만기의 값 묶음. a = 쓰는 외화 스프레드(호가가 있으면 호가, 없으면 적정)
const ffAt = (g, i, t) => {
  const x = ffV('X', g, i, t), j = lastIdx(x); if (j < 0 || stale(x, 'ffr')) return null; const q = (v) => (v ? v[j] : NaN), u = ffIn(i);
  const y = [0, 1, 2].map((n) => q(S(`frn:K3${'ABC'[n]}|${t}`))), z = [0, 1, 2].map((n) => q(S(`ffx:${i}${'PQS'[n]}|${t}`))), s0 = q(frSp('K3', g, t)), a = u === null ? x[j] : u;
  return {j, x: x[j], u, a, s0, b: q(ffS('B', i, t)), k: q(ffS('K', i, t)), c: q(ffS('C', i, t)), df: q(ffS('X', i, t)), crs: i === 'SOFR' && ffH() === 'c' ? q(swap('CRS', t, 0)) : NaN, irs: q(swap('KOFR', t, 0)), kr: q(frR('K3', t)), yb: q(kv(g, t)), yk: quad(...y, s0 / 100), yf: quad(...z, a / 100)};
};
const ffCarry = (g, i, t, h) => {   // 방식 3. h 동안 보유하고 FX 스왑으로 헤지(원금과 이자 모두), 가격 변동 0 가정
  const r = ffAt(g, i, t); if (!r) return null; const at0 = (id) => { const v = S(id); return v ? v[r.j] : NaN; }, pr = FFP[i], n = at0(`fx:USDKRW|${h}n`), o = at0(`swap:${i}|${h}`), kq = at0(`swap:KOFR|${h}`), sr = at0(`fx:${pr}|${h}`), sp = at0(`fx:${pr}|S`), B = FFB[i];
  const R = (o + r.a / 100) / 100 * n / B, q = 1 + sr / 100 * n / 365, tg = kq + r.s0 / 100, m = 1 + tg / 100 * n / 365;
  return {r, n, o, R, f: R * 365 / n * 100, p: sp * (q - 1), y: ((1 + R) * q - 1) * 365 / n * 100, y1: (R + q - 1) * 365 / n * 100, tg, pb: sp * (m / (1 + R) - 1), x: ((m / q - 1) * B / n * 100 - o) * 100};
};
const ffAl = (r, i) => (r.u === null ? `@ = 적정 ${f1(r.x)}bp` : `@ = 호가 ${f1(r.u)}bp`);
draw('ffr-legs-t', (e, M) => { e.textContent = `${ko(P().ffrG)} ${ffI()} FRN ${M.sel().key}: 거래를 다 묶으면 남는 것`; });
draw('ffr-legs', (e, M) => {
  const g = P().ffrG, i = ffI(), t = M.sel().key, r = ffAt(g, i, t); if (!r) { e.replaceChildren(el('p', 'sub', '값 없음')); return; }
  const u = FFC[i], fx = isNaN(r.crs) ? `원화 고정 ${f1(r.c, 3)}% (${ffHn(i)})` : `원화 고정 CRS ${f1(r.crs, 3)}%`, mk = (hd, rows) => { const tb = el('table', 'tight lg7'), b = el('tbody'); tb.append(thead(hd), b); for (const [c, ...x] of rows) { const tr = el('tr', c); x.forEach((y, n) => tr.append(el('td', n ? 'num' : '', y))); b.append(tr); } return tb; };
  e.replaceChildren(mk(['거래', '받음', '줌'], [
    ['', '1. 원화 조달 (RP 또는 CD)', '원화 원금', 'KOFR (또는 CD)'], ['', `2. 통화스왑 (원화 지급, ${u} 수취)`, fx, i], ['', `3. ${i} FRN 매수`, `${i} + @`, `${u} 원금`], ['', '4. KOFR IRS 고정 지급', 'KOFR', `KOFR IRS ${f1(r.irs, 3)}%`],
    ['sum', '남는 것', `@(${u}) + ${isNaN(r.crs) ? '원화 고정' : 'CRS'}`, 'KOFR IRS'], ['sum', 'KOFR FRN을 같은 조달로 샀을 때 남는 것', `이론 스프레드 ${f1(r.s0)}bp`, '']]),
  mk(['@를 원화로 바꿔 비교', 'bp'], [
    ['', isNaN(r.crs) ? '원화 고정금리 − 평균 기대 KOFR = b' : `CRS − KOFR IRS (고시금리 단순 차이 ${sg((r.crs - r.irs) * 100)}bp) → 정밀 계산 b`, sg(r.b)], ['', `${u} 스프레드 1bp의 원화 가치 (선물환으로 고정, 연금현가 비율)`, '×' + f1(r.k, 4)], ['sum', `적정 @ = (${f1(r.s0)} − (${f1(r.b)})) ÷ ${f1(r.k, 4)}`, f1(r.x)], ...(r.u === null ? [] : [['', `호가 ${ffQ(i)} → KOFR 환산`, f1(r.b + r.u * r.k)], ['sum', '이론 KOFR FRN 대비 (+ 외화 FRN 매수 유리)', sg(r.b + r.u * r.k - r.s0)]])]));
});
draw('ffr-sum-t', (e, M) => { e.textContent = `방식별 적정 ${ffI()} 스프레드: ${ko(P().ffrG)} ${M.sel().key} (bp)`; });
draw('ffr-sum', (e, M) => {
  const g = P().ffrG, i = ffI(), t = M.sel().key, r = ffAt(g, i, t), tb = el('table', 'tight'), b = el('tbody'); if (!r) { e.replaceChildren(el('p', 'sub', '값 없음')); return; }
  tb.append(thead(['방식', '비교하는 값', '만기까지 고정', `적정 ${i} 스프레드`]), b);
  const row = (a, c, d, v) => { const tr = el('tr'); tr.append(el('td', '', a), el('td', 'num', c), el('td', 'num', d), el('td', 'num b', f1(v))); b.append(tr); };
  row('방식 1. KOFR + bp 환산', '변동 스프레드', '예', r.x); row('방식 2. 원화 환산 YTM', 'KOFR FRN YTM', '예', (r.yk - r.c) * 100 / r.k);
  for (const h of ['1M', '3M']) { const c = ffCarry(g, i, t, h); if (c && c.x === c.x) row(`방식 3. ${h === '1M' ? '1' : '3'}개월 캐리 + FX 스왑 롤`, `${h === '1M' ? '1' : '3'}개월 캐리`, '아니오 (롤 위험)', c.x); }
  if (!isNaN(r.crs)) row('간편 계산: 이론 KOFR − (CRS − KOFR IRS)', '고시금리 단순 차이', '—', r.s0 - (r.crs - r.irs) * 100);
  e.replaceChildren(tb);
});
const ffRows = (e, M, hd, cells) => { const g = P().ffrG, i = ffI(), tb = el('table', 'tight'), b = el('tbody'), sel = M.sel().key; tb.append(thead(hd), b); for (const x of T3) { const r = ffAt(g, i, x); if (!r) continue; const tr = clickable(el('tr'), () => dash.setParams({ffrT: x}), x === sel); tr.append(el('td', '', x), ...cells(r)); b.append(tr); } e.replaceChildren(tb); };
draw('ffr-m1', (e, M) => {
  const i = ffI(), u = ffIn(i), c = i === 'SOFR' && ffH() === 'c';
  ffRows(e, M, ['만기', '① 이론 KOFR 스프레드', ...(c ? ['CRS(SOFR) 고시', '분기 환산'] : ['원화 고정금리 (분기)']), '평균 기대 KOFR', '② 베이시스 b', '③ 환산 비율', `적정 ${i} 스프레드 (①−②)÷③`, ...(u === null ? [] : [`${ffQ(i)} → KOFR 환산`, '유불리'])],
    (r) => [tdN(r.s0), ...(c ? [tdN(r.crs, 3)] : []), tdN(r.c, 3), tdN(r.c - r.b / 100, 3), tdS(r.b), tdN(r.k, 4), tdN(r.x, 1, 'b'), ...(u === null ? [] : [tdN(r.b + u * r.k), tdS(r.b + u * r.k - r.s0, 'b')])]);
});
draw('ffr-m2', (e, M) => { const i = ffI(); ffRows(e, M, ['만기', '@ (bp)', `${i} FRN YTM (${FFC[i]})`, '통화스왑 효과 (bp, − 비용)', '원화 환산 YTM', 'KOFR FRN YTM', '이표채 YTM', '차이 (bp)'], (r) => { const y = r.c + r.a * r.k / 100; return [tdN(r.a), tdN(r.yf, 3), tdS((y - r.yf) * 100), tdN(y, 3, 'b'), tdN(r.yk, 3, 'b'), tdN(r.yb, 3), tdS((y - r.yk) * 100, 'b')]; }); });
draw('ffr-m3', (e, M) => {
  const g = P().ffrG, i = ffI(), t = M.sel().key, tb = el('table', 'tight'), b = el('tbody'), un = i === 'TONA' ? '원/100엔' : '원';
  tb.append(thead(['보유기간', '일수', '@ (bp)', `${FFC[i]} 캐리 (연 %)`, `스왑포인트 (${un})`, '원화 환산 캐리 (연 %)', 'KOFR FRN 캐리 (연 %)', '차이 (bp)', `손익분기 포인트 (${un})`, `캐리 기준 적정 ${i} 스프레드`]), b);
  for (const h of ['1M', '3M']) { const c = ffCarry(g, i, t, h); if (!c || c.y !== c.y || c.tg !== c.tg) continue; const tr = el('tr'); tr.append(el('td', '', h === '1M' ? '1개월' : '3개월'), tdN(c.n, 0), tdN(c.r.a), tdN(c.f, 3), tdN(c.p, 2), tdN(c.y, 3, 'b'), tdN(c.tg, 3, 'b'), tdS((c.y - c.tg) * 100, 'b'), tdN(c.pb, 2), tdN(c.x, 1, 'b')); b.append(tr); }
  const no = ['1M', '3M'].filter((h) => { const c = ffCarry(g, i, t, h); return !c || c.y !== c.y || c.tg !== c.tg; }).map((h) => { const r = ffAt(g, i, t), v = r ? [[`${i} OIS`, `swap:${i}|${h}`], ['KOFR OIS', `swap:KOFR|${h}`], ['스왑포인트', `fx:${FFP[i]}|${h}`]].filter(([, id]) => { const x = S(id); return !x || x[r.j] !== x[r.j]; }).map(([n]) => n) : []; return `${h === '1M' ? '1' : '3'}개월은 이날 ${v.join(', ') || '자료'} 값이 없어 생략`; });
  e.replaceChildren(...(b.children.length ? [tb] : []), ...(no.length ? [el('p', 'sub', no.join('. '))] : []));
});
for (const k of ['ffr-m1-t', 'ffr-m2-t', 'ffr-m3-t']) draw(k, (e, M) => { const g = ko(P().ffrG), i = ffI(); e.textContent = {'ffr-m1-t': `방식 1. KOFR + bp로 환산 (${g}, ${ffHn(i)} 기준)`, 'ffr-m2-t': `방식 2. 원화 환산 YTM으로 비교 (${g}, ${ffIn(i) === null ? '적정 스프레드로 산 경우' : ffQ(i) + ' 호가로 산 경우'})`, 'ffr-m3-t': `방식 3. 단기 캐리 + FX 스왑 롤 (${g} ${M.sel().key}, ${ffIn(i) === null ? '적정 스프레드로 산 경우' : ffQ(i) + ' 호가로 산 경우'})`}[k]; });
const ffT = (M) => { const t = M.sel().key; return ['3M', '6M', '9M', '1Y'].includes(t) ? t : '1Y'; };
draw('ffr-lt', (e, M) => { const V = ffW(); e.textContent = `${V === 'B' ? '' : ko(P().ffrG) + ' '}외화별 ${FFV[V]} ${ffT(M)} (bp)`; });
draw('ffr-lines', (e, M) => {
  const g = P().ffrG, V = ffW(), t = ffT(M), vs = FFI.map((i, k) => ({name: i, v: ffV(V, g, i, t), color: color(k)})).filter((x) => x.v && lastIdx(x.v) >= 0); if (!vs.length) { e.replaceChildren(el('p', 'sub', '값 없음')); return; }
  const [a, b] = rangeI(vs[0].v), box = el('div'), sk = V === 'X' ? frSp('K3', g, t) : null, lg = legend([...vs.map((x) => [x.name, x.color]), ...(sk ? [['이론 KOFR 스프레드 (비교)', 'var(--c7)']] : [])]);
  if (sk) lg.lastChild.firstChild.style.cssText = 'background:none;height:0;border-top:2px dashed var(--c7)'; e.replaceChildren(lg, box);
  line(box, {h: HT(), zero: true, dec: 1, label: `${ko(g)} 외화별 ${FFV[V]} ${t}`, series: [...vs.map((x) => { const pts = ptsR(x.v, a, b); return {name: x.name, color: x.color, w: 2, dot: true, pill: true, tag: pts.length ? f1(pts.at(-1)[1], 1) : null, pts}; }), ...(sk ? [{name: '이론 KOFR', color: 'var(--c7)', w: 1.6, dash: '5 4', tag: null, pts: ptsR(sk, a, b)}] : [])], tt: ttD});
});
draw('zcv-mt', (e) => { e.textContent = `국가·만기별 ${ZCV[zcW()]}${zcW() === 'D' ? '' : ' (%)'}`; });
draw('zcv-lt', (e, M) => { const V = zcW(); e.textContent = (P().zcvL === 'T' ? `${zcN(zcG())} 만기별 ${ZCV[V]} 추이` : `국가별 ${M.sel().key} ${ZCV[V]} 추이`) + (V === 'D' ? '' : ' (%)'); });
draw('zcv-lines', (e, M) => {
  const V = zcW(), g = zcG(), t = M.sel().key, vs = (P().zcvL === 'T' ? ['3M', '1Y', '2Y', '3Y', '5Y', '10Y', '20Y', '30Y'].map((x) => ({name: x, v: zcV(V, g, x)})) : ZCG.map(([a, n]) => ({name: n, v: zcV(V, a, t)}))).map((x, i) => ({...x, color: color(i)})).filter((x) => x.v && !stale(x.v, 'zcv'));
  if (!vs.length) { e.replaceChildren(el('p', 'sub', '값 없음')); return; }
  const r = vs.map((x) => rangeI(x.v)), a = d3.min(r, (x) => x[0]), b = d3.max(r, (x) => x[1]), box = el('div');
  e.replaceChildren(chips(vs.map((x) => [x.name, x.color, true, false, null, () => box._hl?.(x.name), () => box._hl?.(null)])), box);
  line(box, {h: HT(), dec: M.dec, label: '제로커브 비교 추이', sortTip: true, series: vs.map((x) => { const pts = ptsR(x.v, a, b); return {name: x.name, color: x.color, w: 2, dot: true, pill: true, tag: pts.length ? f1(pts.at(-1)[1], V === 'D' ? 4 : 3) : null, pts}; }), tt: ttD});
});
// 고른 날짜의 커브 표. 그날 값이 없으면 직전 값 있는 날
draw('zcv-table', (e) => {
  const g = zcG(), ts = zcT(g), last = Math.max(-1, ...ts.map((t) => lastIdx(zcV('Z', g, t)))), h = e.closest('.card').querySelector('[data-zct]'), inp = e.closest('.card').querySelector('input[type=date]'); if (last < 0) { e.replaceChildren(el('p', 'sub', '값 없음')); return; }
  const has = (i) => ts.some((t) => { const v = zcV('Z', g, t); return v[i] === v[i]; }), first = Math.min(...ts.map((t) => zcV('Z', g, t).findIndex((x) => x === x)).filter((x) => x >= 0)), want = P().zcvD && P().zcvD <= ISO[last] ? ix(P().zcvD) : last;
  if (inp) { inp.min = ISO[first]; inp.max = ISO[last]; if (document.activeElement !== inp) inp.value = P().zcvD || ISO[last]; }
  let i = Math.min(want, last); while (i > first && !has(i)) i--; if (i < first) i = first; const w0 = P().zcvD || '';
  if (h) h.textContent = `${zcN(g)} 커브 (${ISO[i]}${w0 && w0 !== ISO[i] ? ', 고른 날의 값이 없어 가장 가까운 날' : ''})`;
  const t = el('table', 'tight'), b = el('tbody'), at0 = (v) => (v ? v[i] : NaN), sel = P().zcvT; t.append(thead(['만기', '만기일', '일수', '스왑 고시금리 (%)', '제로금리 (%)', '할인계수', '제로 − 스왑 (bp)']), b);
  for (const x of ts) {
    const z = at0(zcV('Z', g, x)); if (z !== z) continue; const n = at0(S(`df:${g}|${x}n`)), y = at0(S(`swap:${g}|${x}`)), tr = clickable(el('tr'), () => dash.setParams({zcvT: x}), x === sel);
    tr.append(el('td', '', x), el('td', 'num', new Date(+DATE[i] + n * DAY).toISOString().slice(0, 10)), tdN(n, 0), tdN(y, 4), tdN(z, 4, 'b'), tdN(at0(zcV('D', g, x)), 6, 'b'), tdS((z - y) * 100)); b.append(tr);
  }
  e.replaceChildren(t);
});
dash.draw('cpn', (e) => { e.textContent = SNAP[+P().cp]; });

// ---------------------------------------------------------------- 선택한 시리즈: 시점 비교, 시계열, 연도별
draw('dt-title', (e, M) => { const s = M.sel(); e.textContent = s.title + (s.unit ? ` (${s.unit})` : ''); });
const rng = (q, now, dec) => { const w = el('div', 'rngb'); if (q.pct === null) return w; const t = el('div', 'trk'), k = el('i'); k.style.left = 100 * (now - q.min) / (q.max - q.min || 1) + '%'; t.append(k); const r = el('div', 'ends'); r.append(el('span', 'num', f1(q.min, dec)), el('span', 'num', f1(q.max, dec))); w.append(el('span', '', `1년 최저~최고, 백분위 ${q.pct}%${q.z === null ? '' : `, 평균 대비 ${sg(q.z, 1)}σ`}`), t, r); return w; };
draw('dt-stats', (e, M, m) => {
  const s = M.sel(), i = lastIdx(s.v); if (i < 0) { e.replaceChildren(el('p', 'sub', '해당 조합 값 없음')); return; }
  const x = snap(s.v, i), ax = s.aux ? snap(s.aux, i) : null, raw = s.unit === '' || s.unit === 'DF', k = s.unit === '%' ? 100 : 1, u = raw ? '' : s.unit === 'σ' ? 'σ' : 'bp', q = s.unit === 'σ' ? {...stat(s.v, i), z: null} : stat(s.v, i), ch = (a, b) => (s.pct ? (a / b - 1) * 100 : a - b);
  const box = (n, v, d, a) => { const w = el('div'); w.append(el('span', '', n), el('b', 'num', v)); if (ax && !bad(ax[a])) w.lastChild.append(el('em', '', ` (${f1(ax[a], 3)}%)`)); if (d !== undefined) { const c = s.pct ? sg(d, 2) + '%' : raw ? sg(d, s.dec) : sg(d * k) + u; w.append(el('span', 'num ' + (s.pct ? cls(d, 2) : raw ? cls(d, s.dec) : cls(d * k)), bad(d) ? '—' : c)); } return w; };
  e.replaceChildren(box(i < lastOf(m) - 8 ? `마지막 (${ISO[i]})` : `현재 (${mdd(i)})`, f1(x[0], s.dec), undefined, 0), ...PAST.map((j) => box(SNAP[j], f1(x[j], s.dec), ch(x[0], x[j]), j)), rng(q, x[0], s.dec));
});
const rangeI = (v) => { const p = P(), i = lastIdx(v); if (i < 0) return [0, 0]; if (p.rg === 'YTD') return [ix(YEAR[i] + '-01-01'), i]; if (p.rg === 'C' && p.rf && p.rt) return [Math.max(0, ix(p.rf)), Math.min(N - 1, ix(p.rt))]; return [+p.rg ? Math.max(0, ixD(+addMonths(DATE[i], -12 * p.rg))) : 0, i]; };
const ptsR = (v, a, b) => { const o = []; if (v) for (let i = a; i <= b; i++) if (v[i] === v[i]) o.push([DATE[i], v[i]]); return o; };
const ttD = (k) => d3.utcFormat('%Y-%m-%d')(new Date(k));
draw('dt-ts', (e, M) => {
  const s = M.sel(), vs = s.multi || [{name: s.short || s.title, v: s.v}], [a, b] = rangeI(s.v), one = vs.length === 1, cm = one ? s.cmp : null, pol = M.m === 'pol', box = el('div');
  e.replaceChildren(); if (cm) { const lg = legend([[vs[0].name, color(0)], [cm.name + ' (비교)', color(1)]]); lg.lastChild.firstChild.style.cssText = `background:none;height:0;border-top:2px dashed ${color(1)}`; e.append(lg); } if (!one) e.append(chips(vs.map((x, i) => [x.name, color(i), true, false, null, () => box._hl?.(x.name), () => box._hl?.(null)]))); e.append(box);
  line(box, {h: one && !cm ? HT() : HT() - 30, zero: s.unit === 'bp' || s.unit === 'σ', dec: s.dec, label: s.title + ' 시계열', step: pol, hilo: one && !pol, avg: one && !pol, fill: one, band: one && !pol && s.unit !== 'σ' && P().sd === '1', series: vs.map((x, i) => { const pts = ptsR(x.v, a, b); return {name: x.name, color: color(one ? 0 : i), w: one ? 2.2 : 2, dot: true, pill: true, tag: pts.length ? f1(pts.at(-1)[1], s.dec) : null, pts}; }).concat(cm ? [{name: cm.name, color: color(1), w: 1.6, dash: '5 4', tag: null, pts: ptsR(cm.v, a, b)}] : []), tt: ttD, tipx: s.aux ? (t) => { const y = s.aux[ixD(t)]; return y === y && y !== undefined ? [s.auxN, f1(y, 3) + '%'] : null; } : null});
  if (cm) {   // 두 선의 차이를 아래에 영역으로
    const kk = s.unit === '%' ? 100 : 1, d = keep(`gap|${s.title}|${cm.name}|${JSON.stringify(P())}`, dsOf(M.m), () => map2(s.v, cm.v, (x, y) => (x - y) * kk)), pts = ptsR(d, a, b); if (pts.length < 2) return;
    const zp = zoomCut(e, pts), mn = d3.min(zp, (p) => p[1]), mx = d3.max(zp, (p) => p[1]), hd = el('div', 'gaph'), t = el('b', '', `갭 = ${vs[0].name} − ${cm.name} (bp)`), r = el('span', 'sub num', `현재 ${sg(pts.at(-1)[1])}, 평균 ${sg(d3.mean(zp, (p) => p[1]))}, 최저~최고 ${sg(mn)} ~ ${sg(mx)}${zp === pts ? '' : ' (평균·최저·최고는 확대 구간)'}`), g = el('div', 'gap'); hd.append(t, r); e.append(hd, g);
    line(g, {h: 132, split: [color(0), color(1)], dec: 1, label: `${s.title} 갭`, mg: box._mg, xd: box._mg?.d, series: [{name: '갭', color: color(0), w: 1.4, dot: true, pill: true, tag: sg(pts.at(-1)[1]), pts}], tt: ttD});
  }
});
const rawOff = () => P().off.split(',').filter(Boolean), offY = () => { const s = +P().ys || 0; return [...rawOff(), ...(s ? d3.range(s - 40, s).map(String) : [])]; };
draw('dt-ov', (e, M) => { const s = M.sel(); if (lastIdx(s.v) < 0) { e.replaceChildren(); return; } overlay(e, s.ovv || s.v, offY(), HT(), (s.ovt || s.title) + ' 연도별 비교', s.ovv ? 1 : s.dec, P().ov); });
draw('years', (e, M) => {
  const Y = yearsOf(M.sel().v); if (!Y.length) { e.replaceChildren(); return; }
  const cur = Y[Y.length - 1], o = rawOff(), s0 = Math.max(+P().ys || 0, Y[0]), s = el('select', 'dash-select'), ch = () => e.closest('.card').querySelector('[data-draw=dt-ov]'); s.setAttribute('aria-label', '시작 연도');
  s.append(...Y.map((y) => new Option(y + '년부터', y))); s.value = String(s0); s.onchange = () => dash.setParams({ys: +s.value === Y[0] ? '' : s.value});
  e.replaceChildren(s, chips(Y.filter((y) => y >= s0).slice(-12).map((y) => { const k = String(y); return [k, yearColor(y, cur), !o.includes(k), false, () => { const z = rawOff(); dash.setParams({off: (z.includes(k) ? z.filter((x) => x !== k) : [...z, k]).join(',')}); }, () => ch()?._hl?.(k), () => ch()?._hl?.(null)]; })), el('span', 'sub', `자료 시작 ${ymd(M.sel().v.findIndex((x) => x === x))}`));
});
dash.draw('range', {mount: (e) => {
  const mk = (n) => { const x = el('input'); x.type = 'date'; x.setAttribute('aria-label', n); return x; }, a = mk('시작일'), b = mk('종료일');
  const go = () => { if (a.value && b.value && a.validity.valid && b.validity.valid && a.value < b.value) dash.setParams({rg: 'C', rf: a.value, rt: b.value}); };
  a.addEventListener('change', go); b.addEventListener('change', go); e.append(a, el('span', '', '~'), b); return {a, b};
}, update: (e, q) => {
  const m = mOf(e); if (!q || !ready(null, dsOf(m))) return; const v = MODEL[m]().sel().v, l = lastIdx(v); if (l < 0) return; const [s, t] = rangeI(v), f = v.findIndex((x) => x === x);
  for (const [x, i] of [[q.a, Math.max(s, f)], [q.b, t]]) { x.min = ISO[f]; x.max = ISO[l]; if (document.activeElement !== x) x.value = ISO[i]; }
}});
draw('multi', (e, M) => {
  if (P().mm !== '1') { e.replaceChildren(); return; }
  const o = offY(), cs = M.tens.map((t) => {
    const v = M.val(t), i = lastIdx(v), c = el('div', 'card'), h = el('h3', '', `${t} `), s = el('span', 'sub'), x = el('div', 'ch'); if (i < 0) return null;
    const q = snap(v, i); s.append(`${f1(q[0], M.dec)}${M.unit === 'DF' ? '' : M.unit}, ${SN[+P().cp]} `, el('span', chgC(q[0] - q[+P().cp], M.unit), chg(q[0] - q[+P().cp], M.unit)), `, 1년 백분위 ${stat(v, i).pct ?? '—'}%`); c.append(h, s, x); return [c, x, v, t]; }).filter(Boolean);
  e.replaceChildren(...cs.map((c) => c[0])); for (const [, x, v, t] of cs) overlay(x, v, o, 190, `${M.name} ${t} 연도별 비교`, M.dec, P().ov, true);
});

// ---------------------------------------------------------------- 0. 기준금리
const POLR = [['한국', '한국', 'KOFR', 'KOFR', '한국은행'], ['미국', '미국 상단', 'SOFR', 'SOFR', '연준'], ['유로존', '유로존 예금', 'ESTR', 'ESTR', 'ECB'], ['영국', '영국', 'SONIA', 'SONIA', '영란은행'], ['일본', '일본', 'TONA', 'TONA', '일본은행'], ['캐나다', '캐나다', null, 'CORRA', '캐나다은행'], ['중국 LPR 1년', '중국 LPR 1Y'], ['중국 LPR 5년', '중국 LPR 5Y'], ['홍콩', '홍콩'], ['대만', '대만']];
const mpcRows = (d, c) => dash.data('mpc').data.filter((r) => r.date === d && r.curve === c);
dash.draw('pol-table', (e) => {
  if (!ready(e, ['policy', 'mpc'])) return; const t = el('table'), b = el('tbody'), p = P();
  t.append(thead(['국가', '정책금리 (%)', '최근 변경', ...PN.map((x) => x + ' 대비'), '1일물 (%)', '정책금리와 차 (bp)', '다음 회의', '내재 변화 (bp)']), b);
  for (const [n, k, on, cv] of POLR) {
    const v = S('policy:' + k), i = lastIdx(v); if (i < 0) continue; const s = snap(v, i); let j = i, pv = v[i]; while (j > 0 && (v[j] !== v[j] || v[j] === v[i])) { if (v[j] === v[i]) pv = j; j--; } const ch = v[j] === v[j] ? v[i] - v[j] : NaN;
    const tr = clickable(el('tr'), () => dash.setParams({polG: k}), p.polG === k); tr.append(el('td', '', n), el('td', 'num b', f1(v[i], 2)), el('td', 'num', bad(ch) ? '—' : `${ISO[pv].slice(2, 10).replace(/-/g, '.')} `));
    if (!bad(ch)) tr.lastChild.append(el('span', cls(ch * 100, 0), sg(ch * 100, 0)));
    for (const q of PAST) tr.append(el('td', 'num ' + cls((s[0] - s[q]) * 100, 0), bad(s[q]) ? '—' : Math.abs(s[0] - s[q]) < 1e-9 ? '0' : sg((s[0] - s[q]) * 100, 0)));
    const o = on ? S('policy:' + on) : null, oi = lastIdx(o); tr.append(el('td', 'num', oi < 0 ? '—' : `${on} ${f1(o[oi], 3)}`), el('td', 'num', oi < 0 ? '—' : sg((o[oi] - v[i]) * 100)));
    const last = dash.data('mpc').data.filter((r) => r.curve === cv).at(-1)?.date, r = cv && last ? mpcRows(last, cv).find((x) => x.done !== '1') : null;   // 결정만 되고 적용 전인 회의는 건너뜀
    const dn = cv && last ? mpcRows(last, cv).find((x) => x.done === '1') : null;   // 결정했지만 아직 적용 전: 최근 변경 칸에 표시
    if (dn) { const c = tr.children[2]; c.replaceChildren(`${dn.meeting.slice(2).replace(/-/g, '.')} 결정, ${+dn.effective.slice(5, 7)}/${+dn.effective.slice(8)} 적용 (커브 반영 `, el('span', cls(+dn.move_bp, 0), sg(+dn.move_bp, 0) + 'bp'), ')'); }
    tr.append(el('td', 'num', r ? r.meeting.slice(2).replace(/-/g, '.') : '—'), el('td', 'num ' + (r ? cls(+r.move_bp) : ''), r ? sg(+r.move_bp) : '—')); b.append(tr);
  }
  e.replaceChildren(t);
});
dash.draw('pol-lines', (e) => {
  if (!ready(e, ['policy'])) return; const all = [...e.closest('section').querySelectorAll('[data-multi=polL] button')].map((b) => b.dataset.v), on = P().polL.split(','), [a, b] = rangeI(S('policy:한국'));
  const ser = on.map((k) => ({name: k.replace(' 상단', '').replace(' 예금', ''), color: color(all.indexOf(k)), w: 2, pts: ptsR(S('policy:' + k), a, b)}));
  line(e, {h: 340, dec: 2, step: true, sortTip: true, series: ser.map((q) => ({...q, tag: q.name})), label: '주요국 정책금리', tt: ttD});
});

// ---------------------------------------------------------------- 7, 12. 캐리 & 롤다운
draw('cr-bars', (e, M, m) => {
  const g = P()[m + 'G'], tens = cryT(g).filter((t) => cryOk(m, g, t) && cr(m, g, t)), i = Math.max(...tens.map((t) => lastIdx(cr(m, g, t).carry))), get = (k) => tens.map((t) => at(cr(m, g, t)[k], i));
  bars(e, {h: 330, cats: tens, label: `${ko(g)} 캐리와 롤다운`, series: [{name: '캐리', color: color(0), v: get('carry')}, {name: '롤다운', color: color(1), v: get('roll')}], dot: {name: '합계', v: get('gross')}, click: (t) => dash.setParams({[m + 'T']: t})});
  e.prepend(legend([['캐리', color(0)], ['롤다운', color(1)], ['합계', 'var(--color-fg)', true]]));
});
draw('cr-table', (e, M, m) => {
  const g = P()[m + 'G'], sel = M.sel().key, t = el('table'), b = el('tbody'); t.append(thead(['만기', '금리 (%)', '듀레이션', '캐리 (bp)', '롤다운 (bp)', '합계 (bp)', 'Carry+Roll / DV01 (bp)', '1일 전', '1주 전', '1개월 전', '올해 첫날', `손익분기 (${P()[m + 'H']}개월 뒤, bp)`]), b);
  for (const x of cryT(g)) { if (!cryOk(m, g, x)) continue; const z = cr(m, g, x); if (!z) continue; const i = lastIdx(z.carry); if (i < 0) continue; const s = snap(z.cdv, i), tr = clickable(el('tr'), () => dash.setParams({[m + 'T']: x}), x === sel);
    tr.append(el('td', '', crHeld(m, x) ? `${x} (만기 보유)` : x), el('td', 'num', f1(cryY(g, x)[i], 3)), el('td', 'num', f1(z.dur[i], 2)), el('td', 'num', f1(z.carry[i])), el('td', 'num', f1(z.roll[i])), el('td', 'num b', f1(z.gross[i])), el('td', 'num b', f1(s[0])), el('td', 'num', f1(s[6])), el('td', 'num', f1(s[1])), el('td', 'num', f1(s[2])), el('td', 'num', f1(s[5])), el('td', 'num', f1(z.bep[i]))); b.append(tr); }
  e.replaceChildren(t);
});
draw('cr-fund', (e, M, m) => {
  const p = P(), g = p[m + 'G'], sec = e.closest('section'), rb = sec.querySelector('[data-repo]'), k = m === 'cry' ? fundK(g) : ''; if (rb) rb.hidden = k !== 'REPO';
  const id = cryF(m, g), v = S(id), i = lastIdx(v); if (i < 0) { e.textContent = '—'; return; }
  if (m === 'cro') {
    const o = ONI[g], sp = croSp(g), lb = sec.querySelector('[data-spr] span'), ip = sec.querySelector('[data-spr] input'); if (lb) lb.textContent = `${o} + 스프레드 (bp)`; if (ip && (document.activeElement !== ip || ip.dataset.g !== g)) { ip.value = sp ? String(sp) : ''; ip.dataset.g = g; }
    const f = fundV(m, g), j = lastIdx(f), base = p.croP === 'fwd' ? `${o} OIS 보유 ${p.croH}개월 선도 평균` : id.startsWith('swap:') ? `${o} OIS 3M` : `${o} 1일물`, b0 = j < 0 ? NaN : f[j] / A360(o) - sp / 100;
    e.textContent = j < 0 ? `${base} 값 없음` : `${base} ${f1(b0, 3)}%` + (sp ? ` ${sg(sp, 0)}bp = ${f1(b0 + sp / 100, 3)}%` : '') + (A360(o) !== 1 ? ` (360일) → 365일 기준 ${f1(f[j], 3)}%` : ''); return;
  }
  const sp = k === 'REPO' ? repoSp() : 0, nm = k ? FUND[k][0] : id.startsWith('swap:') ? id.slice(5).replace('|', ' OIS ') : id.slice(7);
  let t = `${nm} ${f1(v[i] + sp, 3)}%` + (k === 'REPO' ? ` (KOFR ${sg(sp * 100)}bp)` : '');
  if (k && p.cryP === 'fwd') { const f = fundV(m, g), j = lastIdx(f); t += j < 0 ? ', 스왑시장 반영 값 없음' : ` → 보유 ${p.cryH}개월 스왑시장 반영 평균 ${f1(f[j], 3)}%`; }
  e.textContent = t;
});

// 보유기간보다 짧아 히트맵에서 빠진 만기 안내
draw('cr-hid', (e, M, m) => { const h = P()[m + 'H'], q = M.rows.tens.filter((t) => mon(t) < +h - 0.01); e.className = q.length ? 'warn' : ''; e.textContent = q.length ? `제외된 만기: ${q.join(', ')} (보유기간 ${h === '12' ? '1년' : h + '개월'}보다 먼저 만기). 보유기간을 3개월로 바꾸면 표시` : ''; });
// 히트맵 제목, 단위, 색 설명, 보기 설명
draw('cr-mt', (e, M, m) => { const [a, u] = CRV[crV(m)]; e.textContent = crV(m) === 'G' ? `${a} 비교 (기준일 커브 유지 시, ${u})` : `${a}${u === 'σ' ? '' : ' 비교'} (${u})`; });
draw('cr-u', (e, M) => { e.textContent = M.unit; });
draw('cr-key', (e, M, m) => { const [a, b] = crV(m) === 'Z' ? ['평균 −2σ', '+2σ'] : ['1년 최저', '최고'], r = el('span', 'ramp'); r.setAttribute('aria-hidden', 'true'); e.replaceChildren(el('span', '', a), r, el('span', '', b)); });
draw('cr-vn', (e, M, m) => {
  const V = crV(m), h = M.rows.tens.find((t) => crHeld(m, t)), o = [];
  if (V === 'D') o.push('같은 위험(DV01)당 보상. 만기가 짧을수록 듀레이션이 작아 원래 크게 나오므로, 만기끼리는 숫자보다 색이나 다른 두 보기로 비교');
  if (V === 'G') o.push(`기준일 커브가 보유기간 ${P()[m + 'H'] === '12' ? '1년' : P()[m + 'H'] + '개월'} 동안 그대로일 때의 수익(캐리 + 롤다운, 조달비용 뺀 값). 원금 대비 bp(1bp = 원금의 0.01%)라 같은 금액을 투자했을 때의 비교. 만기가 길수록 금리 위험도 큼`);
  if (V === 'Z') o.push('Carry+Roll / DV01이 그 칸의 최근 1년 평균보다 얼마나 높은지를 표준편차로 나눈 값. 만기마다 원래 크고 작은 차이를 없앤 비교. 최근 1년 값이 120일 이상일 때만 표시');
  if (h) o.push(`회색 ${h} = 보유기간과 만기가 같은 만기 보유. 도중에 금리가 올라도 만기에는 손실이 남지 않아 쿠션으로 비교할 대상이 아님`);
  e.replaceChildren(...o.map((x) => el('p', 'sub', x)));
});

// Carry+Roll / DV01 읽는 법: 고른 종목·보유기간·조달금리의 현재 값으로 문장을 만듦. 숫자는 히트맵과 같은 값, 차이는 표시된 소수 첫째 자리 값끼리 뺌
draw('cr-read', (e, M, m) => {
  const p = P(), g = p[m + 'G'], cry = m === 'cry', irs = g === 'CD' || g === 'KOFR', i0 = lastOf(m), nm = ko(g);
  const val = (a, t) => { const v = cryOk(m, a, t) ? cr(m, a, t)?.cdv : null, i = lastIdx(v); return i < 0 || i < i0 - 8 ? NaN : Math.round(v[i] * 10) / 10; };
  const all = cryT(g).filter((t) => !bad(val(g, t))), free = all.filter((t) => !crHeld(m, t)), tens = free.length ? free : all, it = [], add = (k, ...v) => it.push([k, v.filter(Boolean)]); if (!tens.length) { e.replaceChildren(); return; }
  const pick = (t, alt) => (tens.includes(t) ? t : alt), a = pick(cry ? '1Y' : '2Y', tens[0]), b = pick(cry ? '3Y' : '10Y', tens[tens.length - 1]), va = val(g, a), vb = val(g, b);
  const say = (t, v) => `${t} ${f1(v)}bp: ` + (v > 0 ? `금리가 지금 ${f1(v)}bp 오르는 평가손실까지 메울 수 있음` : v < 0 ? '금리가 그대로면 손실. 금리 하락을 예상할 때만 보유할 이유' : '금리가 그대로면 본전');
  add('의미', '금리가 지금 바로 몇 bp 올라도 보유기간의 캐리와 롤다운으로 메울 수 있는지 나타낸 값. 위험 한 단위당 쿠션의 두께');
  add('현재 값', say(a, va), a !== b && say(b, vb));
  const tot = tens.map((t) => { const v = cr(m, g, t).gross; return [t, v[lastIdx(v)]]; }).sort((x, y) => y[1] - x[1])[0];
  const o = tens.map((t) => [t, val(g, t)]).sort((x, y) => y[1] - x[1]), hi = o[0], lo = o[o.length - 1];
  add('만기 비교', '금리만 보면 긴 만기가 좋아 보여도 위험으로 나누면 순서가 달라짐. 듀레이션이 작은 단기물은 원래 크게 나옴', hi !== lo && `최대 ${hi[0]} ${f1(hi[1])}bp, 최소 ${lo[0]} ${f1(lo[1])}bp`, hi !== lo && `같은 금액을 투자할 때 수익(캐리 + 롤다운)은 ${tot[0]} ${f1(tot[1])}bp가 최대`);
  const [x, y, t] = cry ? ['산금', '여전AA-', crHeld(m, '1Y') ? '2Y' : '1Y'] : ['미국', '독일', '10Y'], vx = val(x, t), vy = val(y, t), pr = !bad(vx) && !bad(vy) && `${t} ${ko(x)} ${f1(vx)}bp, ${ko(y)} ${f1(vy)}bp, 차이 ${f1(Math.abs(vy - vx))}bp`;
  if (cry) add('종목 비교', '같은 만기의 종목 간 차이 = 신용 위험을 더 지고 받는 쿠션', pr); else add('국가 비교', '각자 자국 금리로 조달했을 때의 차이. 환율과 헤지 비용은 제외', pr);
  if (a !== b) {
    const d = va - vb, [L, H] = irs ? ['리시브', '페이'] : ['매수', '매도'], w = Math.abs(d) < 0.05 ? '두 만기의 값이 같아 스프레드가 움직이는 대로 손익' : d > 0 ? `${a} ${L}·${b} ${H} = ${b}−${a} 스프레드가 ${f1(d)}bp 좁혀져도 메울 수 있음` : `${a} ${H}·${b} ${L} = ${b}−${a} 스프레드가 ${f1(-d)}bp 벌어져도 메울 수 있음`;
    add('커브 거래', 'DV01을 맞춘 거래의 손익분기 = 두 값의 차이', w);
  }
  add('진입 시점', '히트맵의 칸을 누르면 나오는 그래프에서 현재 쿠션이 과거보다 두꺼운지 확인. 얇을수록 금리 방향을 맞혀야 하는 거래');
  add('계산 가정', irs ? '캐리는 고정금리 − 변동금리' : '캐리는 만기수익률(YTM) 기준이라 쿠폰 크기와 무관', '롤다운은 커브가 그대로일 때 짧아진 만기와의 금리 차이를 모두 평가손익에 반영. 짧은 만기 금리가 더 높은 구간은 손실');
  const dl = el('dl', 'rdl'); for (const [k, v] of it) { const w = el('div'), dd = el('dd'); for (const q of v) dd.append(el('p', '', q)); w.append(el('dt', '', k), dd); dl.append(w); }
  e.replaceChildren(el('p', 'sub', `${nm}, 보유 ${p[m + 'H']}개월, ${mdd(i0)} 기준. 위에서 고른 종목·보유기간·조달금리에 따라 바뀜`), dl);
});

// ---------------------------------------------------------------- 13. FX 부가 정보, 14. 프리미엄
dash.draw('fx-info', (e) => {
  if (!ready(e, ['fx'])) return; const g = P().fxsG, sp = S(`fx:${g}|S`), i = lastIdx(sp), w = []; if (i < 0) { e.replaceChildren(); return; }
  const a = (n, v) => { const d = el('div'); d.append(el('span', '', n), el('b', 'num', v)); w.push(d); }, dg = g === 'JPYKRW' || g.startsWith('USD') && g !== 'USDKRW' ? 3 : g.endsWith('KRW') ? 2 : 4; a((g === 'JPYKRW' ? '현물 (100엔)' : '현물') + (i < dsLast('fx') - 8 ? `, 마지막 ${ISO[i]}` : ''), f1(sp[i], dg));
  for (const t of ['1M', '3M', '6M', '1Y']) { const v = S(`fx:${g}|${t}p`); if (v && lastIdx(v) >= 0) a(`${t} 스왑포인트 (원)`, f1(at(v, i), 3)); }
  e.replaceChildren(...w);
});
// 만기별 내재 금리와 시장 금리 표
draw('fxi-table', (e, M) => {
  const t0 = el('table', 'tight'), b = el('tbody'), sel = M.sel().key, sp = S('fx:USDKRW|S');
  t0.append(thead(['만기', '일수', '스왑포인트 (원)', '스왑레이트 (%)', 'SOFR OIS (%)', '내재 원화금리 (%)', 'KOFR OIS (%)', '원화 베이시스 (bp)', '1일 전 대비', '1주 전 대비', '1개월 전 대비', '내재 달러금리 (%)', '달러 베이시스 (bp)']), b);
  for (const t of FXI_T) {
    const sr = S('fx:USDKRW|' + t), i = lastIdx(sr); if (i < 0) continue;
    const n = fxDays(i, FXI_M[t], t), pt = S(`fx:USDKRW|${t}p`), us = S('swap:SOFR|' + t), kr = S('swap:KOFR|' + t), kb = fxi('KB', t), q = snap(kb, i), tr = clickable(el('tr'), () => dash.setParams({fxiT: t}), t === sel);
    tr.append(el('td', '', t), el('td', 'num', String(n)), el('td', 'num', f1(pt && pt[i] === pt[i] ? pt[i] : at(sp, i) * sr[i] / 100 * n / 365, 2)), el('td', 'num', f1(sr[i], 3)), el('td', 'num', f1(us ? at(us, i) : NaN, 3)), el('td', 'num b', f1(at(fxi('K', t), i), 3)), el('td', 'num', f1(kr ? at(kr, i) : NaN, 3)), el('td', 'num b', sg(q[0])), el('td', 'num ' + cls(q[0] - q[6]), sg(q[0] - q[6])), el('td', 'num ' + cls(q[0] - q[1]), sg(q[0] - q[1])), el('td', 'num ' + cls(q[0] - q[2]), sg(q[0] - q[2])), el('td', 'num b', f1(at(fxi('U', t), i), 3)), el('td', 'num', sg(at(fxi('UB', t), i))));
    b.append(tr);
  }
  e.replaceChildren(t0);
});
const prmT = () => { const p = P(), T = PRT[p.prmH]; return T.includes(p.prmT) ? p.prmT : '1Y'; };
dash.draw('prm-tens', (e) => { const on = prmT(); const g = el('div', 'sg'); g.append(...PRT[P().prmH].map((t) => { const b = el('button', '', t); b.setAttribute('aria-pressed', t === on); b.onclick = () => dash.setParams({prmT: t}); return b; })); e.replaceChildren(el('span', '', '만기'), g); });
// 국채끼리: 같은 만기, 고른 헤지 방식으로 헤지한 금리의 순위와 서로 간의 차이
const HWN = {fxs: '만기 일치 FX 스왑', crs: 'CRS', roll: '3개월 롤링'};
const GBN = {한국: '국고', 미국: 'UST', 독일: '분트', 프랑스: '프랑스', 이탈리아: '이탈리아', 벨기에: '벨기에', 영국: '길트', 일본: 'JGB', 호주: '호주', 캐나다: '캐나다'}, GBK = Object.keys(GBN);
const gbC = (w) => (GBK.indexOf(w) < 7 ? color(GBK.indexOf(w)) : ['#7a5c3e', '#5b6b2f', '#8a94a6'][GBK.indexOf(w) - 7]);
const gbL = () => { const t = prmT(), b = P().prmB; return GBK.map((w) => ({w, v: hedged(w, t, b, P().prmH)})).filter((x) => x.v && lastIdx(x.v) >= 0 && !stale(x.v, 'prm')).map((x) => ({...x, i: lastIdx(x.v)})); };
const gbS = () => { const L = gbL(); return L.map((x) => ({...x, s: snap(x.v, x.i)})).sort((a, b) => b.s[0] - a.s[0]); };
// 두 국채의 차이(bp). 한쪽의 마지막 값이 더 이르면 둘 다 값이 있는 마지막 날로 비교(아래 추이 그래프의 끝값과 같음)
const gbD = (r, c) => { for (let k = Math.min(r.i, c.i); k >= 0; k--) if (!bad(r.v[k]) && !bad(c.v[k])) return (r.v[k] - c.v[k]) * 100; return NaN; };
const gbPair = () => { const L = gbS().map((x) => x.w), a = P().prmX, b = P().prmY; return a !== b && L.includes(a) && L.includes(b) ? [a, b] : L.length > 1 ? [L.find((x) => x !== '한국'), '한국'].map((x, i, q) => (L.includes(x) ? x : L.find((z) => z !== q[1 - i]))) : null; };
draw('gb-t', (e) => { e.textContent = `국채끼리 비교: ${prmT()} 헤지 후 금리 순위 (${P().prmB === 'USD' ? '달러' : '원화'} 기준, ${HWN[P().prmH]}, %)`; });
draw('gb-line', (e) => {
  const L = gbS(); if (L.length < 2) { e.textContent = '비교할 국채가 없음'; return; } e.replaceChildren();
  L.forEach((x, i) => { if (i) e.append(el('span', 'gt', ' > ')); const b = el('b', '', GBN[x.w]); e.append(b, el('span', 'num sub', ` ${f1(x.s[0], 3)}`)); });
});
draw('gb-rank', (e) => {
  const L = gbS(), t = el('table', 'tight'), b = el('tbody'); if (L.length < 2) { e.replaceChildren(); return; }
  t.append(thead(['시점', ...L.map((_, i) => `${i + 1}위`)]), b);
  [0, ...PAST].forEach((j) => { const n = SNAP[j], o = L.filter((x) => !bad(x.s[j])).sort((a, z) => z.s[j] - a.s[j]), tr = el('tr'); if (!o.length) return; tr.append(el('td', j ? '' : 'b', n)); L.forEach((_, i) => { const x = o[i], td = el('td', 'gbc'); if (x) { const d = el('i'); d.style.background = gbC(x.w); td.append(d, el('span', j ? '' : 'b', GBN[x.w]), ' ', el('small', 'num', f1(x.s[j], 3))); } tr.append(td); }); b.append(tr); });
  const mi = Math.max(...L.map((x) => x.i)), late = L.filter((x) => x.i < mi), off = GBK.filter((w) => !L.some((x) => x.w === w));
  e.replaceChildren(t); if (late.length) e.append(el('p', 'sub', `기준일 값이 없어 마지막 값을 쓴 국채: ${late.map((x) => `${GBN[x.w]}(${DATE[x.i].getUTCMonth() + 1}/${DATE[x.i].getUTCDate()})`).join(', ')}`));
  if (off.length) e.append(el('p', 'sub', P().prmH === 'crs' && mon(prmT()) > 12 ? '1Y를 넘는 만기는 국고와 UST만 비교. 유로·파운드·엔·호주달러·캐나다달러와 달러 사이의 베이시스 스왑 자료가 없음' : `${prmT()} 금리나 스왑레이트가 없어 빠진 국채: ${off.map((w) => GBN[w]).join(', ')}`));
});
draw('gb-mat', (e) => {
  const L = gbS(), pr = gbPair(), t = el('table', 'mx'), b = el('tbody'); if (L.length < 2) { e.replaceChildren(); return; }
  t.className = 'mx gbm'; t.style.minWidth = 64 + L.length * 47 + 'px'; t.append(thead(['매수 \\ 비교', ...L.map((x) => GBN[x.w])]), b); const mx = Math.max(1, L[0].s[0] - L.at(-1).s[0]) * 100;
  for (const r of L) { const tr = el('tr'); tr.append(el('td', 'b', GBN[r.w])); for (const c of L) { const td = el('td'); if (c.w === r.w) { td.append(el('div', 'c fl', '')); tr.append(td); continue; } const d = gbD(r, c), k = el('div', 'c num'); k.append(el('span', '', sg(d))); k.style.background = `color-mix(in srgb,${d >= 0 ? '#dc2138' : '#1f62e0'} ${Math.round(Math.min(1, Math.abs(d) / mx) * 42)}%,transparent)`; td.append(k); td.tabIndex = 0; td.setAttribute('aria-selected', !!pr && pr[0] === r.w && pr[1] === c.w); td.setAttribute('aria-label', `${GBN[r.w]} − ${GBN[c.w]} ${sg(d)}bp`); const go = () => dash.setParams({prmX: r.w, prmY: c.w, prmL: 'P'}); td.onclick = go; td.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }; tr.append(td); } b.append(tr); }
  e.replaceChildren(t);
});
draw('gb-lt', (e) => { const q = gbPair(); e.textContent = P().prmL === 'P' && q ? `${GBN[q[0]]} − ${GBN[q[1]]} ${prmT()} 헤지 후 금리 차 (bp)` : `${prmT()} 헤지 후 금리 추이 (%)`; });
draw('gb-ts', (e) => {
  const L = gbS(), q = gbPair(); if (!L.length) { e.replaceChildren(el('p', 'sub', '값 없음')); return; }
  if (P().prmL === 'P' && q) {
    const [x, y] = q.map((w) => L.find((z) => z.w === w).v), v = keep(`gbp|${q}|${prmT()}|${P().prmB}|${P().prmC}|${P().prmH}`, dsOf('prm'), () => map2(x, y, (a, b) => (a - b) * 100)), [a, b] = rangeI(v), pts = ptsR(v, a, b);
    line(e, {h: HT(), dec: 1, zero: true, hilo: true, avg: true, band: P().sd === '1', label: '헤지 후 금리 차 추이', series: [{name: `${GBN[q[0]]} − ${GBN[q[1]]}`, color: color(0), w: 2.2, dot: true, pill: true, tag: pts.length ? f1(pts.at(-1)[1], 1) : null, pts}], tt: ttD}); return;
  }
  const r = L.map((x) => rangeI(x.v)), a = d3.min(r, (x) => x[0]), b = d3.max(r, (x) => x[1]), box = el('div');
  e.replaceChildren(chips(L.map((x) => [GBN[x.w], gbC(x.w), true, false, null, () => box._hl?.(GBN[x.w]), () => box._hl?.(null)])), box);
  line(box, {h: HT(), dec: 3, sortTip: true, label: '국채별 헤지 후 금리 추이', series: L.map((x) => ({name: GBN[x.w], color: gbC(x.w), w: x.w === '한국' ? 2.8 : 1.8, dot: true, tag: GBN[x.w], pts: ptsR(x.v, a, b)})), tt: ttD});
});
draw('prm-rank', (e) => {
  const p = P(), t = prmT(), base = p.prmB === 'USD' ? '미국' : '한국', ht = p.prmH === 'roll' ? '3M' : t;
  const R = PRW.map((w) => { const y = NAT.includes(w) ? gvv(w, t) : kv(w, t), h = hedged(w, t, p.prmB, p.prmH), v = prmV(w, t), i = lastIdx(v); return i < 0 || stale(v, 'prm') ? null : {w, y: at(y, i), h: h[i], s: snap(v, i), i}; }).filter(Boolean).sort((a, b) => b.s[0] - a.s[0]);
  const none = PRW.filter((w) => !R.some((r) => r.w === w)), mx = Math.max(1, ...R.map((r) => Math.abs(r.s[0]))), T = el('table', 'rank'), b = el('tbody');
  T.append(thead(['종목', `${base === '미국' ? '미국 국채' : '국고'} 대비 (bp)`, '', '현지 금리 (%)', prmE(p.prmH) ? '헤지·복리 효과 (bp)' : '헤지 효과 (bp)', '헤지 후 (%)', ...PN]), b);
  for (const r of R) {
    const tr = r.w === base ? el('tr') : clickable(el('tr'), () => dash.setParams({prmG: r.w, prmT: t}), r.w === prmW()), c = el('td', 'barc'), x = el('i'); x.style.width = Math.abs(r.s[0]) / mx * 50 + '%'; x.style[r.s[0] >= 0 ? 'left' : 'right'] = '50%'; x.style.background = r.w === base ? 'var(--color-fg-muted)' : color(0); c.append(x);
    tr.append(el('td', '', NAT.includes(r.w) ? (r.w === '한국' ? '한국 국고' : r.w + ' 국채') : ko(r.w)), el('td', 'num b', sg(r.s[0])), c, el('td', 'num', f1(r.y, 3)), el('td', 'num', sg((r.h - r.y) * 100)), el('td', 'num', f1(r.h, 3)));
    for (const j of PAST) tr.append(P().tv === 'L' ? el('td', 'num', f1(r.s[j])) : el('td', 'num ' + cls(r.s[0] - r.s[j]), sg(r.s[0] - r.s[j]))); b.append(tr);
  }
  e.replaceChildren(T); if (none.length) e.append(el('p', 'sub', `이 만기의 최근 값이 없어 빠진 종목: ${none.map(ko).join(', ')}`));
});

// ---------------------------------------------------------------- 15. 회의별 내재금리
const MPN = {KOFR: ['한국은행', '한국'], SOFR: ['연준', '미국 상단'], ESTR: ['ECB', '유로존 예금'], SONIA: ['영란은행', '영국'], TONA: ['일본은행', '일본'], CORRA: ['캐나다은행', '캐나다']};
const mpcBy = () => { const c = P().mpcG, rows = dash.data('mpc').data; return keep('mpc|' + c, ['mpc'], () => { const m = new Map(); for (const r of rows) if (r.curve === c) { const i = ix(r.date); if (!m.has(i)) m.set(i, []); m.get(i).push({mt: r.meeting, eff: r.effective, move: +r.move_bp, base: +r.base, after: +r.after, fit: +r.fit_bp, done: r.done === '1'}); } return m; }); };
const mpcAt = (i) => { const m = mpcBy(); for (let k = i; k > i - 8; k--) if (m.has(k)) return m.get(k); return null; };
const mpcLast = () => Math.max(...mpcBy().keys());
const cumTo = (L, mt) => { if (!L) return NaN; let s = 0, hit = false; for (const r of L) { s += r.move; if (r.mt === mt) { hit = true; break; } } return hit ? s : NaN; };
const lvlAt = (L, mt) => { const r = L?.find((x) => x.mt === mt); return r ? r.after : NaN; };
const mpDraw = (n, fn) => dash.draw(n, (e) => { if (ready(e, ['mpc', 'policy'])) fn(e); });
// 회의일은 지났지만 적용일 전인 회의(예: ECB 결정 후 다음 주 수요일 적용)는 '결정됨'. 확률이 아니라 이미 정해진 변화
const mdl = (r) => `${+r.mt.slice(5, 7)}월 ${+r.mt.slice(8)}일`;
mpDraw('mpc-lead', (e) => { const L = mpcAt(mpcLast()), D = L.filter((x) => x.done), r = L.find((x) => !x.done) || L[0], k = r.move / 25, z = L.at(-1), c = L.reduce((a, x) => a + x.move, 0), pr = Math.abs(k) < 0.05 ? '사실상 동결' : `25bp ${k > 0 ? '인상' : '인하'} 확률 ${f1(Math.min(100, Math.abs(k) * 100), 0)}%`;
  e.textContent = (D.length ? D.map((x) => `${mdl(x)} 회의 결정분(${+x.eff.slice(5, 7)}/${+x.eff.slice(8)} 적용 예정)은 커브에 ${sg(x.move, 0)}bp 반영. `).join('') : '') + `${MPN[P().mpcG][0]} ${mdl(r)} 회의 ${sg(r.move)}bp 반영, ${pr}. ${+z.mt.slice(0, 4)}년 ${+z.mt.slice(5, 7)}월 회의까지 누적 ${sg(c)}bp`; });
mpDraw('mpc-table', (e) => {
  const i = mpcLast(), L = mpcAt(i), pol = at(S('policy:' + MPN[P().mpcG][1]), i), t = el('table'), b = el('tbody'), ref = snapIdx(i); let cum = 0;
  t.append(thead(['회의일', '적용일', '변화 (bp)', '25bp 확률', '누적 (bp)', '누적 횟수', '내재 정책금리 (%)', '1일 전에는', '1주 전', '1개월 전', '3개월 전', '6개월 전']), b); const sel = mpcSel();
  L.forEach((r, j) => { cum += r.move; const k = r.move / 25, tr = clickable(el('tr'), () => dash.setParams({mpcT: r.mt}), sel === r.mt);
    tr.append(el('td', '', r.mt.slice(2).replace(/-/g, '.')), el('td', 'num', r.eff.slice(5).replace('-', '/')), el('td', 'num b ' + cls(r.move), sg(r.move)), el('td', 'num', r.done ? '결정됨(적용 전)' : Math.abs(k) < 0.02 ? '동결' : `${k > 0 ? '인상' : '인하'} ${f1(Math.min(100, Math.abs(k) * 100), 0)}%`), el('td', 'num b', sg(cum)), el('td', 'num', sg(cum / 25, 2)), el('td', 'num', f1(pol + cum / 100, 3)));
    for (const q of [6, 1, 2, 3, 4]) { const x = mpcAt(ref[q]), a = lvlAt(x, r.mt); tr.append(el('td', 'num', bad(a) ? '—' : sg((a - L[0].base) * 100))); } b.append(tr); });
  e.replaceChildren(t);
});
mpDraw('mpc-fit', (e) => { const r = mpcAt(mpcLast())[0]; e.textContent = `${f1(r.fit)}bp`; });
mpDraw('mpc-path', (e) => {
  const i = mpcLast(), L = mpcAt(i), ref = snapIdx(i), eff = [ISO[i], ...L.map((r) => r.eff)], end = new Date(+new Date(L.at(-1).eff + 'T00:00:00Z') + 42 * DAY);
  const ser = [0, 1, 2, 3, 4].map((q) => { const X = mpcAt(ref[q]); if (!X) return null; const pts = []; let first = true; L.forEach((r, j) => { const a = lvlAt(X, r.mt); if (bad(a)) return; const d = new Date(r.eff + 'T00:00:00Z'); if (first) { const b0 = q === 0 ? L[0].base : a; pts.push([q === 0 ? DATE[i] : d, b0]); first = false; } pts.push([d, pts.length ? pts.at(-1)[1] : a]); pts.push([d, a]); }); if (pts.length) pts.push([end, pts.at(-1)[1]]); return {name: SNAP[q], color: SC(q), halo: !q, w: q ? 1.8 : 3, tag: SN[q], pts}; }).filter(Boolean).reverse();
  const lab = new Map(L.map((r, j) => [+new Date(r.eff + 'T00:00:00Z'), `${j === 0 || r.mt.slice(0, 4) !== L[j - 1].mt.slice(0, 4) ? r.mt.slice(0, 4) + '.' : ''}${+r.mt.slice(5, 7)}/${+r.mt.slice(8)}`]));
  line(e, {h: 330, dec: 3, series: ser, label: '회의별 내재 1일물 금리 경로', xgrid: true, xt: () => [...lab.keys()].map((x) => new Date(x)), xf: (d) => lab.get(+d) || '', tt: (k) => { const d = ttD(k), r = L.filter((x) => x.eff <= d).at(-1); return r ? `${+r.mt.slice(5, 7)}/${+r.mt.slice(8)} 회의 이후 (${r.eff} 적용)` : `현재 (${d})`; }});
});
const mpcSel = () => { const L = mpcAt(mpcLast()), t = P().mpcT; return L.some((r) => r.mt === t) ? t : L[Math.min(3, L.length - 1)].mt; };
mpDraw('mpc-hist-t', (e) => { const t = mpcSel(); e.textContent = `스왑시장에 반영된 1일물 금리: ${+t.slice(0, 4)}년 ${+t.slice(5, 7)}월 ${+t.slice(8)}일 회의 이후 (%)`; });
mpDraw('mpc-hist', (e) => { const t = mpcSel(), c = P().mpcG, fx = c === 'CORRA' ? null : S('policy:' + c), pts = [], base = [], D = new Map(); for (const [i, L] of mpcBy()) { const a = lvlAt(L, t); if (bad(a)) continue; const b = fx ? fx[i] : L[0].base; pts.push([DATE[i], a]); if (b === b) { base.push([DATE[i], b]); D.set(+DATE[i], (a - b) * 100); } }
  const n1 = fx ? `당일 ${c} (고시)` : '당일 1일물 (커브 추정)'; line(e, {h: 330, dec: 3, label: '스왑시장에 반영된 회의 이후 1일물 금리 추이', series: [{name: `회의 이후 ${c} (스왑시장 반영)`, color: ACC, w: 2.4, dot: true, tag: '시장 반영', pts}, {name: n1, color: 'var(--c7)', w: 1.8, step: true, tag: '당일', tagColor: 'var(--color-fg-muted)', pts: base}], tt: ttD, tipx: (k) => (D.has(+k) ? ['차이 = 반영된 변화', sg(D.get(+k)) + 'bp'] : null)}); });
// 3개월 구간 방식 (KMG MPC 시나리오 시트와 같은 정의)
const WIN = [['3M~6M', 3, 3, 0, 0], ['6M~9M', 6, 6, 3, 3], ['9M~1Y', 9, 9, 6, 6], ['1Y~1.5Y', 12, 15, 9, 9], ['1.5Y~2Y', 18, 21, 12, 15], ['2Y~3Y', 24, 33, 18, 21]];
dash.draw('win', (e) => {
  if (!ready(e, ['fwd'])) return; const t = el('table'), b = el('tbody'), C = ['CD', 'KOFR', 'SOFR', 'ESTR', 'SONIA', 'TONA', 'CORRA'], cp = +P().cp;
  const seg = (c, a, z) => keep(`seg|${c}|${a}|${z}`, ['fwd'], () => { const k = d3.range(a, z + 1, 3).map((x) => S(`fwd:${c}|${x}`)); if (k.some((x) => !x)) return null; return k.length === 1 ? k[0] : k[0].map((_, i) => { let g = 1; for (const x of k) g *= 1 + x[i] / 400; return (g - 1) * 400 / k.length; }); });
  t.append(thead(['커브', '현재 3M (%)', ...WIN.map((w) => w[0]), '2년 누적', `누적, ${SNAP[cp]}`]), b);
  for (const c of C) { const z = S(`fwd:${c}|0`), i = lastIdx(z); if (i < 0) continue; const tr = clickable(el('tr'), () => dash.setParams({mpfG: c}), P().mpfG === c); tr.append(el('td', '', ko(c)), el('td', 'num', f1(z[i], 3))); let sum = 0;
    for (const [n, a, d, p, q] of WIN) { const x = seg(c, a, d), y = seg(c, p, q), k = x && y ? (at(x, i) - at(y, i)) / 0.25 : NaN; if (a < 24 && !bad(k)) sum += k; tr.append(el('td', 'num ' + cls(k, 2), sg(k, 2))); }
    const X = seg(c, 18, 21) || seg(c, 9, 9), j = cp === 5 ? null : snapIdx(i)[cp], o = cp === 5 ? (snap(X, i)[5] - snap(z, i)[5]) : at(X, j) - at(z, j); tr.append(el('td', 'num b', sg(sum, 2)), el('td', 'num', sg(o / 0.25, 2))); b.append(tr); }
  e.replaceChildren(t);
});

// ---------------------------------------------------------------- 16~19. 주식 지수 수익률
// eq.csv 열: '시트|지수 이름'. W 국가별, KR 코스피, JP 니케이·TOPIX, US S&P
const EQP = [['1W', '1주'], ['1M', '1개월'], ['3M', '3개월'], ['6M', '6개월'], ['YTD', '연초 이후']];
const EQC = {YTD: 'var(--c0)', '6M': 'var(--c1)', '3M': 'var(--c2)', '1M': 'var(--c3)', '1W': 'var(--c4)'};
const eqPi = (p) => Math.max(0, EQP.findIndex((x) => x[0] === p));
const eqP = () => EQP[eqPi(P().eqP)][0];
const eqKeys = () => { const d = dash.data('eq'); return d.status === 'ok' && d.data.length ? Object.keys(d.data[0]).filter((k) => k !== 'date') : []; };
const USEC = {E: '에너지', M: '소재', I: '산업재', D: '경기소비재', S: '필수소비재', H: '헬스케어', F: '금융', T: '정보기술', C: '커뮤니케이션', U: '유틸리티', R: '부동산'};
// S&P 500 지수 이름(인포맥스 제목, 40자에서 잘림) -> [한글, 섹터]. 섹터 지수는 섹터 칸이 'SEC', 스타일은 'STY'
const USN = {
  'ENERGY(SECTOR)': ['에너지', 'SEC'], 'MATERIALS(SECTOR)': ['소재', 'SEC'], 'INDUSTRIALS(SECTOR)': ['산업재', 'SEC'], 'CONSUMER DISCRETIONARY(SECTOR)': ['경기소비재', 'SEC'], 'CONSUMER STAPLES(SECTOR)': ['필수소비재', 'SEC'],
  'HEALTH CARE(SECTOR)': ['헬스케어', 'SEC'], 'FINANCIALS(SECTOR)': ['금융', 'SEC'], 'INFORMATION TECHNOLOGY(SECTOR)': ['정보기술', 'SEC'], 'COMMUNICATION SERVICES(SECTOR)': ['커뮤니케이션', 'SEC'], 'UTILITIES(SECTOR)': ['유틸리티', 'SEC'], 'REAL ESTATE (SECTOR)': ['부동산', 'SEC'],
  'GROWTH': ['성장', 'STY'], 'VALUE': ['가치', 'STY'], 'PURE GROWTH': ['순수 성장', 'STY'], 'PURE VALUE': ['순수 가치', 'STY'],
  'OIL & GAS EQUIPMENT & SERVICES(': ['석유·가스 장비·서비스', 'E'], 'INTEGRATED OIL & GAS(SUBIND)': ['종합 석유·가스', 'E'], 'OIL & GAS EXPLORATION & PRODUCT': ['석유·가스 탐사·생산', 'E'], 'OIL & GAS REFINING & MARKETING(': ['석유 정제·판매', 'E'], 'OIL & GAS STORAGE & TRANSPORTAT': ['석유·가스 저장·운송', 'E'],
  'COMMODITY CHEMICALS(SUBIND)': ['범용 화학', 'M'], 'FERTILIZERS & AGRICULTURAL CHEM': ['비료·농화학', 'M'], 'INDUSTRIAL GASES(SUBIND)': ['산업용 가스', 'M'], 'SPECIALTY CHEMICALS(SUBIND)': ['특수 화학', 'M'], 'CONSTRUCTION MATERIALS(SUBIND)': ['건축 자재', 'M'], 'METAL & GLASS CONTAINERS(SUBIND': ['금속·유리 용기', 'M'], 'PAPER PACKAGING(SUBIND)': ['종이 포장', 'M'], 'GOLD(SUBIND)': ['금', 'M'], 'STEEL(SUBIND)': ['철강', 'M'],
  'AEROSPACE & DEFENSE(SUBIND)': ['항공우주·방산', 'I'], 'BUILDING PRODUCTS(SUBIND)': ['건축 제품', 'I'], 'CONSTRUCTION & ENGINEERING(SUBI': ['건설·엔지니어링', 'I'], 'ELECTRICAL COMPONENTS & EQUIPME': ['전기 부품·장비', 'I'], 'INDUSTRIAL CONGLOMERATES(SUBIND': ['산업 복합기업', 'I'], 'CONSTRUCTION & FARM MACHINERY &': ['건설·농업 기계, 중장비', 'I'], 'INDUSTRIAL MACHINERY(SUBIND)': ['산업 기계', 'I'], 'TRADING COMPANIES & DISTRIBUTOR': ['무역·유통', 'I'], 'ENVIRONMENTAL & FACILITIES SERV': ['환경·시설 서비스', 'I'], 'DIVERSIFIED SUPPORT SERVICES(SU': ['종합 지원 서비스', 'I'], 'HUMANRESOURCE & EMPLOYMENT SERV': ['인사·고용 서비스', 'I'], 'RESEARCH & CONSULTING SERVICES(': ['리서치·컨설팅', 'I'], 'AIR FREIGHT & LOGISTICS(SUBIND)': ['항공 화물·물류', 'I'], 'AIRLINES(SUBIND)': ['항공사', 'I'], 'RAILROADS(SUBIND)': ['철도', 'I'],
  'AUTO PARTS & EQUIPMENT(SUBIND)': ['자동차 부품', 'D'], 'AUTOMOBILE MANUFACTURERS(SUBIND': ['자동차 제조', 'D'], 'CONSUMER ELECTRONICS(SUBIND)': ['소비자 전자제품', 'D'], 'HOME FURNISHINGS(SUBIND)': ['가구', 'D'], 'HOMEBUILDING(SUBIND)': ['주택 건설', 'D'], 'HOUSEHOLD APPLIANCES(SUBIND)': ['가전', 'D'], 'HOUSEWARES & SPECIALTIES(SUBIND': ['생활용품', 'D'], 'LEISURE PRODUCTS(SUBIND)': ['레저 용품', 'D'], 'APPAREL': ['의류·잡화·명품', 'D'], 'FOOTWEAR(SUBIND)': ['신발', 'D'], 'CASINOS & GAMING(SUBIND)': ['카지노·게임', 'D'], 'HOTELS': ['호텔·리조트·크루즈', 'D'], 'RESTAURANTS(SUBIND)': ['외식', 'D'], 'DISTRIBUTORS(SUBIND)': ['유통업체', 'D'], 'APPAREL RETAIL(SUBIND)': ['의류 소매', 'D'], 'COMPUTER & ELECTRONICS RETAIL(S': ['전자제품 소매', 'D'], 'HOMEIMPROVEMENT RETAIL(SUBIND)': ['주택용품 소매', 'D'], 'SPECIALTY STORES(SUBIND)': ['전문 소매점', 'D'], 'AUTOMOTIVE RETAIL(SUBIND)': ['자동차 소매', 'D'],
  'DRUG RETAIL(SUBIND)': ['약국 체인', 'S'], 'FOOD DISTRIBUTORS(SUBIND)': ['식품 유통', 'S'], 'FOOD RETAIL(SUBIND)': ['식품 소매', 'S'], 'HYPER MARKETS & SUPER CENTERS(S': ['대형 할인점', 'S'], 'BREWERS(SUBIND)': ['맥주', 'S'], 'DISTILLERS & VINTNERS(SUBIND)': ['증류주·와인', 'S'], 'SOFT DRINKS(SUBIND)': ['음료', 'S'], 'AGRICULTURAL PRODUCTS(SUBIND)': ['농산물', 'S'], 'PACKAGED FOODS & MEATS(SUBIND)': ['가공식품·육류', 'S'], 'TOBACCO(SUBIND)': ['담배', 'S'], 'HOUSEHOLD PRODUCTS(SUBIND)': ['가정용품', 'S'], 'PERSONAL PRODUCTS(SUBIND)': ['개인용품', 'S'],
  'HEALTH CARE EQUIPMENT(SUBIND)': ['의료 장비', 'H'], 'HEALTH CARE SUPPLIES(SUBIND)': ['의료 소모품', 'H'], 'HEALTH CARE DISTRIBUTORS(SUBIND': ['의약품 유통', 'H'], 'HEALTH CARE SERVICES(SUBIND)': ['의료 서비스', 'H'], 'HEALTH CARE FACILITIES(SUBIND)': ['의료 시설', 'H'], 'MANAGED HEALTH CARE(SUBIND)': ['관리의료(건강보험)', 'H'], 'BIOTECHNOLOGY(SUBIND)': ['바이오', 'H'], 'PHARMACEUTICALS(SUBIND)': ['제약', 'H'], 'LIFE SCIENCES TOOLS & SERVICES(': ['생명과학 도구·서비스', 'H'],
  'DIVERSIFIED BANKS(SUBIND)': ['대형 은행', 'F'], 'REGIONAL BANKS(SUBIND)': ['지역 은행', 'F'], 'MULTI-SECTOR HOLDINGS(SUBIND)': ['복합 지주', 'F'], 'CONSUMER FINANCE(SUBIND)': ['소비자 금융', 'F'], 'ASSET MANAGEMENT & CUSTODY BANK': ['자산운용·수탁', 'F'], 'INVESTMENT BANKING & BROKERAGE(': ['투자은행·증권', 'F'], 'INSURANCE BROKERS(SUBIND)': ['보험 중개', 'F'], 'LIFE & HEALTH INSURANCE(SUBIND)': ['생명·건강보험', 'F'], 'MULTI-LINE INSURANCE(SUBIND)': ['복합 보험', 'F'], 'PROPERTY & CASUALTY INSURANCE(S': ['손해보험', 'F'],
  'IT CONSULTING & OTHER SERVICES(': ['IT 컨설팅·서비스', 'T'], 'APPLICATION SOFTWARE(SUBIND)': ['응용 소프트웨어', 'T'], 'SYSTEMS SOFTWARE(SUBIND)': ['시스템 소프트웨어', 'T'], 'COMMUNICATIONS EQUIPMENT(SUBIND': ['통신 장비', 'T'], 'ELECTRONIC EQUIPMENT & INSTRUME': ['전자 장비·계측기', 'T'], 'ELECTRONIC COMPONENTS(SUBIND)': ['전자 부품', 'T'], 'ELECTRONIC MANUFACTURING SERVIC': ['전자제품 위탁생산', 'T'], 'SEMICONDUCTOR EQUIPMENT(SUBIND)': ['반도체 장비', 'T'], 'SEMICONDUCTORS(SUBIND)': ['반도체', 'T'],
  'INTEGRATED TELECOMMUNICATION SE': ['종합 통신 서비스', 'C'], 'ELECTRIC UTILITIES(SUBIND)': ['전력', 'U'], 'GAS UTILITIES(SUBIND)': ['가스', 'U'], 'MULTI-UTILITIES(SUBIND)': ['복합 유틸리티', 'U'], 'INDEPENDENT POWER PRODUCERS & E': ['독립 발전·에너지 트레이딩', 'U'],
};
const USX = new Set(['HEALTH CARE(SECTOR)(TR)', 'DIVIDEND POINTS INDEX']);   // 수익률 비교에 맞지 않아 뺌(총수익 중복, 배당 포인트)
const usKey = (k) => k.replace(/^US\|S&P 500 /, '');
const usInfo = (k) => USN[usKey(k)] || [usKey(k).replace(/\((SUBIND|SECTOR|SUB?I?N?D?|S|SU|SUBI)\)?$/i, '').replace(/\($/, '').toLowerCase().replace(/(^|\s|&)\w/g, (x) => x.toUpperCase()), 'X'];
const REG = {KOSPI: '한국', KOSPI200: '한국', KOSDAQ: '한국', '코스닥150': '한국', '항셍': '중화권', '항셍 H': '중화권', '상해종합': '중화권', '심천 종합': '중화권', '대만 가권': '중화권', 'TIGER 차이나항셍테크': '중화권', TOPIX: '일본', '니케이 225': '일본', '나스닥 종합': '미국', '나스닥 100': '미국', 'S&P 500': '미국', '독일 DAX30': '유럽', '프랑스 CAC40': '유럽'};
// 짧은 이름(막대·표), 긴 이름(제목)
const eqShort = (k) => { const [g, n] = [k.slice(0, k.indexOf('|')), k.slice(k.indexOf('|') + 1)]; if (g === 'US' && n.startsWith('S&P 500 ')) return usInfo(k)[0]; if (g === 'JP') return n.replace(/^TOPIX17 /, '').replace(/^TSE /, ''); return n; };
const eqTitle = (k) => { const [g, n] = [k.slice(0, k.indexOf('|')), k.slice(k.indexOf('|') + 1)]; if (g === 'US' && n.startsWith('S&P 500 ')) { const [a, s] = usInfo(k); return s === 'SEC' || s === 'STY' ? `S&P 500 ${a}` : `S&P 500 ${a} (${USEC[s] || '세부 업종'})`; } if (g === 'JP') return n.replace(/^TOPIX17 /, 'TOPIX-17 ').replace(/^TSE /, 'TSE 33업종 '); return n; };
const eqLast = () => keep('eqlast', ['eq'], () => Math.max(-1, ...eqKeys().map((k) => lastIdx(S('eq:' + k)))));
// 값이 20일 넘게 그대로이거나 기준일보다 8영업일 넘게 끊긴 지수는 뺌(인포맥스 코드 중단 등)
const eqStale = (k) => keep('eqst|' + k, ['eq'], () => { const v = S('eq:' + k), i = lastIdx(v); if (i < 0 || i < eqLast() - 8) return true; let n = 0; for (let j = i; j >= 0 && n < 20; j--) if (v[j] === v[j]) { if (v[j] !== v[i]) return false; n++; } return n >= 20; });
// 기간 수익률(%) [1W, 1M, 3M, 6M, YTD]. YTD는 전년 마지막 종가 대비
const eqR = (k) => keep('eqr|' + k, ['eq'], () => { const v = S('eq:' + k), i = lastIdx(v); if (i < 0) return null; const t = snapIdx(i), b = [at(v, t[1]), at(v, t[2]), at(v, t[3]), at(v, t[4]), at(v, yEnd(i), 12)]; return {i, now: v[i], r: b.map((x) => (bad(x) || !x ? NaN : (v[i] / x - 1) * 100))}; });
// 연초 대비 수익률 시계열 (연도별 비교용)
const eqYtd = (k) => keep('eqy|' + k, ['eq'], () => { const v = S('eq:' + k), o = new Float64Array(N).fill(NaN); let base = NaN, y = -1, last = NaN; for (let i = 0; i < N; i++) { if (YEAR[i] !== y) { y = YEAR[i]; base = last; } if (v[i] !== v[i]) continue; if (base !== base) base = v[i]; o[i] = (v[i] / base - 1) * 100; last = v[i]; } return o; });
// 화면별 목록: [키, 묶음] (묶음 순서대로 표시)
const EQV = {
  eqw: {bench: 'W|KOSPI', list: () => eqKeys().filter((k) => k.startsWith('W|')).map((k) => [k, REG[k.slice(2)] || '기타'])},
  eqk: {bench: 'KR|KOSPI', list: () => { const g = P().eqkG; return eqKeys().filter((k) => k.startsWith('KR|')).map((k) => { const n = k.slice(3); return [k, /^KOSPI/.test(n) ? '지수' : n.startsWith('코스피') ? '코스피 업종' : n.startsWith('KRX') ? 'KRX 테마' : 'ETF']; }).filter(([, a]) => a === '지수' || g === 'A' || (g === 'S' ? a === '코스피 업종' : a !== '코스피 업종')); }},
  eqj: {bench: 'W|TOPIX', list: () => { const g = P().eqjG; return [['JP|니케이 225', '지수'], ['W|TOPIX', '지수'], ...eqKeys().filter((k) => g === 'T33' ? k.startsWith('JP|TSE ') : k.startsWith('JP|TOPIX17 ')).map((k) => [k, g === 'T33' ? 'TSE 33업종' : 'TOPIX-17 업종'])].filter(([k]) => eqKeys().includes(k)); }},
  equ: {bench: 'W|S&P 500', list: () => { const p = P(), idx = ['W|S&P 500', 'W|나스닥 종합', 'W|나스닥 100', 'US|필라델피아 반도체'].filter((k) => eqKeys().includes(k)).map((k) => [k, '지수']), us = eqKeys().filter((k) => k.startsWith('US|S&P 500 ') && !USX.has(usKey(k)));
    if (p.equG === 'I') return [...idx, ...us.filter((k) => !['SEC', 'STY'].includes(usInfo(k)[1]) && (!p.equS || usInfo(k)[1] === p.equS)).map((k) => [k, USEC[usInfo(k)[1]] || '기타'])];
    return [...idx, ...us.filter((k) => usInfo(k)[1] === 'STY').map((k) => [k, '스타일']), ...us.filter((k) => usInfo(k)[1] === 'SEC').map((k) => [k, '섹터'])]; }},
};
const eqList = (m) => EQV[m].list().filter(([k]) => !eqStale(k));
const EQ31 = new Set(['W|S&P 500', 'W|나스닥 종합', 'W|나스닥 100', 'W|항셍', 'W|항셍 H', 'W|상해종합', 'W|심천 종합', 'W|대만 가권', 'W|프랑스 CAC40']);   // 12/31에도 거래하는 시장
const eqSel = (m) => { const t = P()[m + 'T'], L = eqList(m); return L.some(([k]) => k === t) ? t : EQV[m].bench; };
const eqModel = (m) => ({m, name: '', unit: '', dec: 2, tens: [], val: () => null, eq: true, sel: () => { const k = eqSel(m); return {key: k, title: `${eqTitle(k)} 지수`, unit: '', dec: 2, pct: true, v: S('eq:' + k), ovv: eqYtd(k), ovt: `${eqTitle(k)} 연초 대비 수익률`}; }});
const eqSortI = () => eqPi(eqP());
const yEnd = (i) => { const j = ix(YEAR[i] + '-01-01'); return YEAR[j] === YEAR[i] ? j - 1 : j; };   // 전년 마지막 날 위치
// 묶음 안에서 고른 기간 수익률 높은 순
const eqRows = (m) => { const L = eqList(m), gi = [...new Set(L.map((x) => x[1]))], pi = eqSortI(); const val = (x) => (bad(x.r.r[pi]) ? -1e9 : x.r.r[pi]); return L.map(([k, g]) => ({k, g, r: eqR(k)})).filter((x) => x.r).sort((a, b) => gi.indexOf(a.g) - gi.indexOf(b.g) || val(b) - val(a)); };
const eqHeat = (v, mx) => (bad(v) ? '' : `color-mix(in srgb,${v >= 0 ? '#dc2138' : '#1f62e0'} ${Math.round(Math.min(1, Math.abs(v) / (mx || 1)) * 38)}%,transparent)`);
draw('eq-key', (e, M, m) => { const all = P()[m + 'B'] !== 'S'; e.replaceChildren(all ? legend(EQP.slice().reverse().map(([p, n]) => [n, EQC[p]])) : legend([['상승', 'var(--up)'], ['하락', 'var(--dn)']])); });
// 가로 막대: 기간 모두(5개 묶음) 또는 고른 기간만. 줄을 누르면 아래 그래프 변경
draw('eq-bars', (e, M, m) => {
  const all = P()[m + 'B'] !== 'S', pi = eqSortI(), sel = eqSel(m), bench = EQV[m].bench, W = e.clientWidth; if (!W) return;
  const rows = eqRows(m).sort((a, b) => (bad(b.r.r[pi]) ? -1e9 : b.r.r[pi]) - (bad(a.r.r[pi]) ? -1e9 : a.r.r[pi]));   // 고른 기간 수익률 높은 순
  e.replaceChildren(); if (!rows.length) { e.append(el('p', 'sub', '값 없음')); return; }
  const per = all ? [4, 3, 2, 1, 0] : [pi], rh = all ? 40 : 23, bh = all ? 6 : 14, H = rows.length * rh + 26, svg = d3.select(e).append('svg').attr('height', H).attr('role', 'img').attr('aria-label', '기간별 수익률');
  const tw = (t, c) => { const q = svg.append('text').attr('class', c || null).text(t), w = q.node().getComputedTextLength(); q.remove(); return w; };
  const lw = Math.min(W * 0.42, Math.max(...rows.map((x) => tw(eqShort(x.k)))) + 14), vals = rows.flatMap((x) => per.map((p) => x.r.r[p])).filter((v) => !bad(v));
  const lo = Math.min(0, d3.min(vals) ?? 0), hi = Math.max(0, d3.max(vals) ?? 0), x = d3.scaleLinear([lo, hi], [lw, W - 58]).nice(6), x0 = x(0), y = (j) => j * rh + 4;
  svg.append('g').selectAll('line').data(x.ticks(6)).join('line').attr('x1', x).attr('x2', x).attr('y1', 0).attr('y2', H - 22).style('stroke', (d) => (d === 0 ? 'var(--cds-chart-reference)' : 'var(--cds-chart-grid)'));
  svg.append('g').selectAll('text').data(x.ticks(6)).join('text').attr('x', x).attr('y', H - 6).attr('text-anchor', 'middle').attr('class', 'sm').text((d) => sg(d, 0) + '%');
  const G = svg.append('g').selectAll('g').data(rows).join('g').attr('transform', (d, j) => `translate(0,${y(j)})`).style('cursor', 'pointer').on('click', (ev, d) => dash.setParams({[m + 'T']: d.k}));
  G.append('rect').attr('x', 0).attr('width', W).attr('y', -2).attr('height', rh - 4).attr('rx', 5).style('fill', (d) => (d.k === sel ? 'color-mix(in srgb,var(--c0) 10%,transparent)' : 'transparent'));
  G.append('text').attr('x', lw - 10).attr('y', (rh - 4) / 2 + 2).attr('text-anchor', 'end').attr('dominant-baseline', 'middle').style('font-weight', (d) => (d.k === bench || d.k === sel ? 600 : null)).style('fill', (d) => (d.k === bench ? 'var(--color-fg)' : null)).text((d) => eqShort(d.k));
  per.forEach((p, q) => G.append('rect').attr('y', (rh - 4 - per.length * (bh + 1)) / 2 + q * (bh + 1)).attr('height', bh).attr('rx', 2).attr('x', (d) => Math.min(x0, x(d.r.r[p] || 0))).attr('width', (d) => (bad(d.r.r[p]) ? 0 : Math.max(1, Math.abs(x(d.r.r[p]) - x0)))).style('fill', (d) => (all ? EQC[EQP[p][0]] : d.k === bench ? 'var(--c7)' : d.r.r[p] >= 0 ? 'var(--up)' : 'var(--dn)')));
  G.append('text').attr('class', 'sm num').attr('dominant-baseline', 'middle').attr('y', (d) => (all ? (rh - 4 - per.length * (bh + 1)) / 2 + per.indexOf(pi) * (bh + 1) + bh / 2 : (rh - 4) / 2 + 1)).attr('x', (d) => { const v = d.r.r[pi]; return bad(v) ? x0 + 4 : v >= 0 ? x(v) + 4 : x(v) - 4; }).attr('text-anchor', (d) => (d.r.r[pi] < 0 ? 'end' : 'start')).text((d) => (bad(d.r.r[pi]) ? '—' : sg(d.r.r[pi], 1)));
  const tip = el('div', 'tip'); tip.hidden = true; e.append(tip);
  G.on('pointermove', (ev, d) => { tip.replaceChildren(el('b', '', eqTitle(d.k))); for (const [p, n] of EQP.slice().reverse()) { const r = el('div'), s = el('span'), sw = el('i'); sw.style.background = EQC[p]; s.append(sw, n); r.append(s, el('b', 'num', bad(d.r.r[eqPi(p)]) ? '—' : sg(d.r.r[eqPi(p)], 2) + '%')); tip.append(r); } tip.hidden = false; const [px, py] = d3.pointer(ev, e); tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, px + 14)) + 'px'; tip.style.top = Math.max(0, py - 20) + 'px'; }).on('pointerleave', () => { tip.hidden = true; });
});
// 수익률 표: 묶음별, 칸 색은 열마다 가장 큰 폭 대비
draw('eq-table', (e, M, m) => {
  const R0 = eqRows(m), sel = eqSel(m), t0 = el('table', 'tight'), b = el('tbody'), mx = EQP.map((_, p) => d3.max(R0, (x) => Math.abs(x.r.r[p]) || 0));
  t0.append(thead(['종목', '현재', ...EQP.map((x) => x[1])]), b); let g0 = null;
  for (const x of R0) {
    if (x.g !== g0 && new Set(R0.map((z) => z.g)).size > 1) { const h = el('tr'), c = el('td', 'sub', x.g); c.colSpan = 7; c.style.fontWeight = 600; h.append(c); b.append(h); g0 = x.g; }
    const tr = clickable(el('tr'), () => dash.setParams({[m + 'T']: x.k}), x.k === sel); const nm = el('td', '', eqShort(x.k)); nm.title = `${eqTitle(x.k)}, ${ymd(x.r.i)} 종가`; tr.append(nm, el('td', 'num', f1(x.r.now, 2)));
    EQP.forEach((_, p) => { const v = x.r.r[p], c = el('td', 'num' + (p === eqPi(eqP()) ? ' b' : ''), bad(v) ? '—' : sg(v, 1)); c.style.background = eqHeat(v, mx[p]); tr.append(c); }); b.append(tr);
  }
  const st = EQV[m].list().filter(([k]) => eqStale(k)).map(([k]) => eqShort(k));
  e.replaceChildren(t0); if (st.length) e.append(el('p', 'sub', `값이 멈추거나 끊겨 뺀 지수: ${st.join(', ')}`));
  // 국가별 시트의 해외 지수는 한국 거래일에만 값이 있어, 한국이 쉬는 12/31 종가가 없음. 12/31에 거래하는 시장은 연초 이후 기준이 하루 앞 종가
  const ye = R0.filter((x) => EQ31.has(x.k)).map((x) => { const v = S('eq:' + x.k); let j = yEnd(x.r.i); while (j > 0 && v[j] !== v[j]) j--; return [x.k, j]; }).filter(([, j]) => !ISO[j].endsWith('-12-31'));
  if (ye.length) e.append(el('p', 'warn', `연초 이후: ${ye.map(([k]) => eqShort(k)).join(', ')}는 국가별 시트에 한국 휴장일(12/31) 값이 없어 ${ISO[ye[0][1]]} 종가 대비로 계산. 12/31에도 거래한 시장이라 실제 연말 종가 대비 수익률과 다를 수 있음(지수별 날짜 열을 받으면 해결)`));
  if (R0.some((x) => x.k === 'W|항셍' || x.k === 'W|항셍 H')) e.append(el('p', 'sub', '항셍·항셍 H는 2018년 9월 이전 값이 하루 앞 날짜에 붙어 있음(예: 2018-01-26 종가가 01-25에 표시). 기간 수익률에는 영향이 없고 연도별 비교·과거 그래프에만 해당'));
});
// 고른 기간의 누적 수익률: 고른 지수와 기준 지수
const eqStart = (v, i, p) => (p === 4 ? yEnd(i) : snapIdx(i)[p + 1]);
draw('eq-rel-t', (e, M, m) => { const k = eqSel(m), bk = EQV[m].bench; e.textContent = `누적 수익률, ${EQP[eqPi(eqP())][1]} (%) · ${eqShort(k)}${k === bk ? '' : ' vs ' + eqShort(bk)}`; });
draw('eq-rel', (e, M, m) => {
  const k = eqSel(m), bk = EQV[m].bench, p = eqPi(eqP()), ser = [...new Set([k, bk])].map((q, c) => { const v = S('eq:' + q), i = lastIdx(v); if (i < 0) return null; let s = eqStart(v, i, p); while (s > 0 && v[s] !== v[s]) s--; const b0 = v[s], pts = []; for (let j = s; j <= i; j++) if (v[j] === v[j]) pts.push([DATE[j], (v[j] / b0 - 1) * 100]); return {name: eqShort(q), color: c ? 'var(--c7)' : 'var(--c0)', w: c ? 1.8 : 2.6, halo: !c, dot: true, pill: !c, tag: pts.length ? sg(pts.at(-1)[1], 1) : null, pts}; }).filter(Boolean);
  line(e, {h: 300, zero: true, dec: 2, series: ser.reverse(), label: '누적 수익률', tt: ttD});
});

// ---------------------------------------------------------------- 자유 비교
const CAT = [['krw', '원화 채권'], ['swap', '스왑·OIS'], ['zero', '제로금리'], ['df', '할인계수'], ['govt', '해외 국채'], ['policy', '정책금리·1일물'], ['fx', 'FX 스왑레이트·현물'], ['fwd', '3개월 선도금리']];
const cmpIds = () => P().cmpS.split(';').filter(Boolean).slice(0, 6);
const cmpDs = () => { const s = new Set(cmpIds().map((x) => x.split(':')[0])); if (s.has('govt')) s.add('govt_long'); return [...s]; };
const nameOf = (id) => { const [d, c] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)], [g, t] = c.split('|'); return d === 'fwd' ? `${ko(g)} ${+t ? t + 'M 뒤 ' : ''}3M 금리` : d === 'fx' ? (t === 'S' ? g + ' 현물' : `${g} ${t}${t.endsWith('p') ? ' 포인트' : ''}`.replace('p 포', ' 포')) : d === 'policy' ? c : d === 'zero' || d === 'df' ? `${zcN(g)} ${t} ${d === 'df' ? 'DF' : '제로'}` : d === 'swap' ? `${g === 'CD' && t === '3M' ? 'CD 91일' : ko(g) + ' ' + t}` : `${ko(g)} ${t}`; };
const isRate = (id) => !/^(fx:.*\|(S|\dM?p|\dYp|\d+Mp)|df:.*)$/.test(id), decI = (id) => (id.startsWith('df:') ? 5 : 3);
const cmpSel = () => {
  const ids = cmpIds(), mode = P().cmpM, L = ids.map((id) => ({id, name: nameOf(id), v: S(id)})).filter((x) => x.v && lastIdx(x.v) >= 0), A = L[0], B = L[1];
  if (!A) return {title: '시리즈 추가 필요', unit: '', dec: 2, v: null, key: ''};
  if (mode === 'D' && B) { const r = isRate(A.id) && isRate(B.id), k = r ? 100 : 1; return {key: 'd', title: `${A.name} − ${B.name}`, unit: r ? 'bp' : '', dec: r ? 1 : Math.max(decI(A.id), decI(B.id)), v: keep(`cmpd|${A.id}|${B.id}`, cmpDs(), () => map2(A.v, B.v, (x, y) => (x - y) * k))}; }
  if (mode === 'R' && B) return {key: 'r', title: `${A.name} ÷ ${B.name}`, unit: '', dec: 3, v: keep(`cmpr|${A.id}|${B.id}`, cmpDs(), () => map2(A.v, B.v, (x, y) => x / y))};
  if (mode === 'Z') { const z = (x) => { const [a, b] = rangeI(A.v); let n = 0, s = 0, q = 0; for (let i = a; i <= b; i++) if (x.v[i] === x.v[i]) { n++; s += x.v[i]; q += x.v[i] ** 2; } const m = s / n, sd = Math.sqrt(Math.max(1e-12, q / n - m * m)); return x.v.map((y) => (y - m) / sd); }; const M = L.map((x) => ({name: x.name, v: z(x)})); return {key: 'z', title: `${L.map((x) => x.name).join(', ')} 표준화 (선택 기간 평균 0, 표준편차 1)`, unit: '', dec: 2, v: M[0].v, multi: M}; }
  const r = L.every((x) => isRate(x.id)); return {key: 'l', title: L.map((x) => x.name).join(', '), unit: r ? '%' : '', dec: Math.max(...L.map((x) => decI(x.id))), v: A.v, multi: L};
};
dash.draw('cmp-chips', (e) => { const ids = cmpIds(); e.replaceChildren(...ids.map((id, i) => { const b = el('button', 'chip'), l = el('span', 'lg'), c = el('i'); c.style.background = color(i); l.append(c, nameOf(id)); b.append(l, el('span', 'x', '×')); b.setAttribute('aria-label', nameOf(id) + ' 빼기'); b.onclick = () => dash.setParams({cmpS: ids.filter((x) => x !== id).join(';')}); return b; })); });
dash.draw('cmp-add', (e) => {
  const p = P(), ds = p.cmpC, need = ds === 'govt' ? ['govt', 'govt_long'] : [ds]; if (!ready(e, need)) return;
  const keys = [...new Set(need.flatMap((d) => Object.keys(dash.data(d).data[0] || {})))].filter((k) => k !== 'date' && !((ds === 'fx' || ds === 'df') && /[\dMY]n$/.test(k))), gs = [...new Set(keys.map((k) => k.split('|')[0]))], g = gs.includes(p.cmpG) ? p.cmpG : gs[0];
  const ts = keys.filter((k) => k.split('|')[0] === g && k.includes('|')).map((k) => k.split('|')[1]), srt = ds === 'fwd' || ds === 'fx' ? ts : sortT(ts), t = srt.includes(p.cmpT) ? p.cmpT : srt.includes('10Y') ? '10Y' : srt[0];
  const mk = (lab, opts, v, k) => { const l = el('label', 'seg'), s = el('select', 'dash-select'); s.setAttribute('aria-label', lab); s.append(...opts.map(([a, n]) => new Option(n, a))); s.value = v; s.onchange = () => dash.setParams({[k]: s.value}); l.append(el('span', '', lab), s); return l; };
  const tl = (x) => (ds === 'fwd' ? (+x ? x + '개월 뒤' : '현재') : x === 'S' ? '현물' : x.endsWith('p') ? x.slice(0, -1) + ' 포인트' : x), add = el('button', 'go', '추가'), id = `${ds}:${g}${srt.length ? '|' + t : ''}`, ids = cmpIds();
  add.disabled = ids.includes(id) || ids.length >= 6; add.onclick = () => dash.setParams({cmpS: [...ids, id].join(';')});
  e.replaceChildren(mk('분류', CAT, ds, 'cmpC'), mk('종목', gs.map((x) => [x, ds === 'zero' || ds === 'df' ? zcN(x) : ko(x)]), g, 'cmpG'), ...(srt.length ? [mk('만기', srt.map((x) => [x, tl(x)]), t, 'cmpT')] : []), add);
});
dash.draw('cmp-table', (e) => {
  if (!ready(e, cmpDs())) return; const t = el('table'), b = el('tbody'); t.append(thead(['시리즈', '현재', ...PN, '1년 백분위']), b);
  for (const id of cmpIds()) { const v = S(id), i = lastIdx(v); if (i < 0) continue; const r = isRate(id), tr = el('tr'), q = stat(v, i); tr.append(el('td', '', nameOf(id))); if (r) snapCells(tr, snap(v, i), '%', 3); else { const s = snap(v, i); const dd = decI(id); tr.append(el('td', 'num b', f1(s[0], dd)), ...PAST.map((j) => s[j]).map((x) => el('td', 'num ' + cls(s[0] - x, dd), P().tv === 'L' ? f1(x, dd) : sg(s[0] - x, dd)))); } tr.append(el('td', 'num', q.pct === null ? '—' : q.pct + '%')); b.append(tr); }
  e.replaceChildren(t);
});

// ---------------------------------------------------------------- 교체 계산기
root.querySelectorAll('#switch select, #switch input').forEach((x) => x.addEventListener('input', () => dash.draw('sw-out')));
dash.draw('sw-out', (e) => {
  if (!ready(e, ['krw', 'policy'])) return; const g = (id) => root.querySelector('#' + id)?.value ?? '', n = (id) => Math.abs(parseFloat(g(id).replace(/,/g, '')));
  const A = kv(g('swA'), g('swAt')), B = kv(g('swB'), g('swBt')), i = lastIdx(A), ya = A?.[i], yb = B ? at(B, i) : NaN, d1 = n('swD1'), d2 = n('swD2'), kf = S('policy:KOFR'), rr = g('swR').trim() === '' ? kf[lastIdx(kf)] : parseFloat(g('swR')), h = el('h2', '', '교체 효과');
  if (!(d1 > 0 && d2 > 0) || bad(ya) || bad(yb) || bad(rr)) { e.replaceChildren(h, el('p', 'sub', 'DV01과 운용금리 숫자 입력 필요. 선택한 만기에 값이 없을 때도 표시')); return; }
  const q = d1 / d2 * 100, gap = (yb - ya) * 100, pick = gap / 1e4 * q * 1e8 - (100 - q) * 1e8 * (ya - rr) / 100, bud = pick / d1, won = (x) => Math.round(x).toLocaleString('ko-KR').replace('-', '−');
  const t = el('table'), b = el('tbody'); for (const [x, c] of [['등가 교환수량', f1(q) + '억'], ['기준채권 금리', f1(ya, 3) + '%'], ['비교채권 금리', f1(yb, 3) + '%'], ['금리 차', sg(gap) + 'bp'], ['잔여현금', f1(100 - q) + '억, 운용금리 ' + f1(rr, 3) + '%']]) { const r = el('tr'); r.append(el('td', '', x), el('td', 'num', c)); b.append(r); } t.append(b);
  const s = el('p', 'sub', '연간 추가 이익 (기준채권 100억당)'), bb = el('p', 'big num', f1(bud) + 'bp'), s2 = el('p', 'sub', '이익이 모두 사라지는 금리 상승 폭 (Delta Budget)'); bb.style.marginTop = '14px'; s2.style.marginBottom = '14px'; e.replaceChildren(h, el('p', 'big num', won(pick) + '원'), s, bb, s2, t);
});

})();
