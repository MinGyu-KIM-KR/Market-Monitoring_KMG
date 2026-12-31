// 마켓모니터링_KMG 독립 사이트용 dash 대체.
// Claude 대시보드가 해주던 자료 불러오기·설정 저장·그리기 호출을 대신함. 자료(data/*.bin)는 비밀번호에서 만든 키로 AES-GCM 암호화된 gzip csv
(() => {
  const DEF = window.MM_PARAMS || {}, PK = 'mm_params_v1', KK = 'mm_key_v1';
  let P = {...DEF};
  try { Object.assign(P, JSON.parse(localStorage.getItem(PK) || '{}')); } catch (e) { /* 저장소를 못 쓰는 브라우저 */ }
  const D = {}, draws = {}, ons = [], MK = new WeakMap();
  let KEY = null, MAN = null, started = false, raf = 0;
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const tob64 = (u8) => btoa(String.fromCharCode(...new Uint8Array(u8)));
  const dec = async (u8) => new Uint8Array(await crypto.subtle.decrypt({name: 'AES-GCM', iv: u8.slice(0, 12)}, KEY, u8.slice(12)));
  const gunzip = async (u8) => new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  // 자료 한 조각: 내용 지문이 주소에 붙어 있어, 바뀌지 않은 조각(과거분)은 브라우저에 남은 것을 그대로 씀
  const part = (p) => fetch(p.f + '?v=' + p.h.slice(0, 16)).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
    .then((b) => dec(new Uint8Array(b))).then(gunzip);
  const head = (t) => t.slice(0, t.indexOf('\n') + 1);
  const join = (ts) => {                     // 과거분 + 올해분. 두 조각의 머리글(열 이름)이 같아야 이어 붙임
    if (ts.some((t) => head(t) !== head(ts[0]))) throw new Error('자료 조각의 열이 서로 다름');
    return ts.map((t, i) => (i ? t.slice(head(t).length) : t)).join('');
  };
  const load = (id) => {
    const o = D[id], f = MAN && MAN.files[id];
    if (!f) { o.status = 'missing'; o.message = '게시된 자료에 없음'; sched(); return; }
    o.started = true;
    Promise.all((f.parts || [f]).map(part)).then(join)
      .then((t) => { const rows = d3.csvParse(t); o.columns = rows.columns; o.data = rows; o.status = 'ok'; sched(); })
      .catch((e) => { o.status = 'error'; o.message = String(e); console.error(id, e); sched(); });
  };
  const doDraw = (n, e) => {
    const d = draws[n]; if (!d) return;
    try {
      if (typeof d === 'function') return d(e);
      if (!MK.has(e)) { e.replaceChildren(); MK.set(e, d.mount(e)); }
      d.update && d.update(e, MK.get(e));
    } catch (err) { console.error('draw', n, err); }
  };
  const runOne = (n) => document.querySelectorAll('[data-draw="' + n + '"]').forEach((e) => { if (!e.closest('[hidden]')) doDraw(n, e); });
  const all = () => { raf = 0; if (!started) return; ons.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); Object.keys(draws).forEach(runOne); };
  const sched = () => { if (!raf) raf = requestAnimationFrame(all); };
  window.dash = {
    colors: ['var(--c0)', 'var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)', 'var(--c7)'],
    data(id) { if (!D[id]) { D[id] = {status: 'loading', data: [], message: '', refreshing: false, truncated: false}; if (MAN) load(id); } return D[id]; },
    onData(f) { ons.push(f); if (started) { try { f(); } catch (e) { console.error(e); } } },
    params() { return P; },
    setParams(p) { Object.assign(P, p); try { localStorage.setItem(PK, JSON.stringify(P)); } catch (e) { /* 무시 */ } sched(); },
    resetParams() { for (const k of Object.keys(P)) delete P[k]; Object.assign(P, DEF); try { localStorage.removeItem(PK); } catch (e) { /* 무시 */ } sched(); },
    setLink(n) { try { history.replaceState(null, '', '#' + n); } catch (e) { /* 무시 */ } sched(); },
    draw(n, f) { if (f) { draws[n] = f; sched(); } else runOne(n); },
    calc() {}, loader() {}, refresh() {},
  };
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(sched, 120); });

  // ---------------------------------------------------------------- 잠금 화면
  const $ = (s) => document.querySelector(s);
  const getMan = () => fetch('data/manifest.json', {cache: 'no-store'}).then((r) => { if (!r.ok) throw new Error('manifest ' + r.status); return r.json(); });
  const tryKey = async (man, key) => { KEY = key; await dec(b64(man.check)); return true; };
  const start = (man) => {
    MAN = man; $('#mm-lock').hidden = true; $('#dash-root').hidden = false;
    const s = $('#mm-pub'); if (s && man.published) s.textContent = `웹 게시 ${man.published.slice(0, 16).replace('T', ' ')}`;
    const go = (srcs) => { if (!srcs.length) { started = true; Object.keys(D).forEach((id) => { if (!D[id].started) load(id); }); sched(); return; } const sc = document.createElement('script'); sc.src = srcs[0] + '?v=' + (window.MM_SITE || ''); sc.onload = () => go(srcs.slice(1)); sc.onerror = () => { $('#mm-msg').textContent = srcs[0] + ' 를 불러오지 못함'; }; document.body.append(sc); };
    go(['lib.js', 'app.js']);
  };
  const lockMsg = (t) => { $('#mm-msg').textContent = t; };
  const open = async (pw, keep) => {
    lockMsg('여는 중');
    try {
      const man = await getMan(), base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
      const key = await crypto.subtle.deriveKey({name: 'PBKDF2', salt: b64(man.kdf.salt), iterations: man.kdf.iter, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, true, ['decrypt']);
      try { await tryKey(man, key); } catch (e) { KEY = null; lockMsg('비밀번호가 맞지 않습니다'); return; }
      const raw = tob64(await crypto.subtle.exportKey('raw', key)), rec = JSON.stringify({k: raw, s: man.kdf.salt});
      try { (keep ? localStorage : sessionStorage).setItem(KK, rec); } catch (e) { /* 무시 */ }
      start(man);
    } catch (e) { console.error(e); lockMsg('자료를 불러오지 못했습니다: ' + e.message); }
  };
  const boot = async () => {
    if (!window.crypto || !crypto.subtle || typeof DecompressionStream === 'undefined') { lockMsg('이 브라우저에서는 열 수 없습니다. 최신 Chrome·Edge·Safari를 써 주세요'); return; }
    let rec = null; try { rec = JSON.parse(sessionStorage.getItem(KK) || localStorage.getItem(KK) || 'null'); } catch (e) { rec = null; }
    if (rec) {
      try {
        const man = await getMan();
        if (rec.s === man.kdf.salt) { const key = await crypto.subtle.importKey('raw', b64(rec.k), {name: 'AES-GCM'}, true, ['decrypt']); await tryKey(man, key); start(man); return; }
      } catch (e) { KEY = null; }
      try { sessionStorage.removeItem(KK); localStorage.removeItem(KK); } catch (e) { /* 무시 */ }
    }
    $('#mm-lock').hidden = false; $('#mm-pw').focus();
  };
  document.addEventListener('DOMContentLoaded', () => {
    $('#mm-form').addEventListener('submit', (ev) => { ev.preventDefault(); const pw = $('#mm-pw').value; if (pw) open(pw, $('#mm-keep').checked); });
    const out = $('#mm-out'); if (out) out.addEventListener('click', () => { try { sessionStorage.removeItem(KK); localStorage.removeItem(KK); } catch (e) { /* 무시 */ } location.reload(); });
    boot();
  });
})();
