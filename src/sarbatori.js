// Tema de Craciun: decoratiunile apar doar cand e aleasa paleta „Craciun” (<html data-sezon="craciun">).
// Ninsoare in bara de sus (se poate opri; fara miscare cand sistemul cere mai putina animatie),
// ghirlanda de luminite, caciula pe logo si pe avatar, o urare care se poate inchide. Nu atinge calculele.
const Craciun = (() => {
  const root = document.documentElement;
  const EN = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
  const L = (ro, en) => EN() ? en : ro;
  const LS = { g: k => { try { return localStorage.getItem(k); } catch { return null; } }, s: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  // sezonul: 1 decembrie - 7 ianuarie; intoarce anul in care a inceput, altfel 0
  const sezon = (d = new Date()) => d.getMonth() === 11 ? d.getFullYear() : (d.getMonth() === 0 && d.getDate() <= 7 ? d.getFullYear() - 1 : 0);
  const activ = () => root.dataset.sezon === 'craciun';
  const ninge = () => LS.g('excelcalc.zapada') !== '0';

  // caciula de Mos Craciun, desenata simplu: con rosu, bor alb, mot alb
  const caciula = (w) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48" width="${w}"><defs><linearGradient id="cc-r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef4b4b"/><stop offset="1" stop-color="#b3191f"/></linearGradient></defs><path d="M8 36 C10 16 26 4 42 8 C52 11 58 20 58 30 L50 34 C48 26 44 20 38 20 C34 26 30 32 30 36 Z" fill="url(#cc-r)"/><rect x="4" y="32" width="40" height="11" rx="5.5" fill="#fff"/><circle cx="55" cy="33" r="7" fill="#fff"/></svg>`;

  const css = `
:root[data-sezon=craciun] header{position:relative}
.cr-zapada{display:none;position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}
:root[data-sezon=craciun][data-zapada=da] .cr-zapada{display:block}
.cr-zapada::before,.cr-zapada::after{content:"";position:absolute;inset:-300px 0 0 0;background-image:radial-gradient(2.5px 2.5px at 20px 30px,#fff 60%,transparent 62%),radial-gradient(2px 2px at 120px 80px,#fff 60%,transparent 62%),radial-gradient(3px 3px at 200px 150px,#fff 60%,transparent 62%),radial-gradient(1.8px 1.8px at 60px 190px,#fff 60%,transparent 62%),radial-gradient(2.4px 2.4px at 260px 240px,#fff 60%,transparent 62%),radial-gradient(1.6px 1.6px at 170px 270px,#fff 60%,transparent 62%);background-size:300px 300px;opacity:.75;animation:cr-cade 14s linear infinite}
.cr-zapada::after{background-size:220px 220px;opacity:.45;animation-duration:22s;filter:blur(.4px)}
@keyframes cr-cade{from{transform:translate3d(0,0,0)}to{transform:translate3d(-40px,300px,0)}}
:root[data-sezon=craciun] header>.wrap{position:relative;z-index:2}
.cr-ghirlanda{display:none;height:16px;background:var(--sea);position:relative;z-index:0;overflow:hidden;pointer-events:none}
:root[data-sezon=craciun] .cr-ghirlanda{display:block}
.cr-ghirlanda::before{content:"";position:absolute;left:0;right:0;top:2px;height:8px;border-bottom:2px solid color-mix(in srgb,#fff 25%,transparent);border-radius:0 0 50% 50%/0 0 100% 100%;background:none}
.cr-ghirlanda i{position:absolute;top:6px;width:8px;height:11px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;animation:cr-licar 1.6s ease-in-out infinite alternate;box-shadow:0 0 8px currentColor;background:currentColor}
@keyframes cr-licar{from{opacity:1}to{opacity:.35}}
.cr-urare{display:none;position:relative;z-index:1;align-items:center;gap:10px;color:#fff;font-size:14.5px;padding-block:2px 12px}
:root[data-sezon=craciun] .cr-urare:not([hidden]){display:flex}
.cr-urare b{color:var(--sky)}.cr-urare button{margin-left:auto;background:none;border:0;color:inherit;opacity:.75;font-size:18px;cursor:pointer;min-width:36px;min-height:36px;padding:0}
:root[data-sezon=craciun] .logo i{position:relative}
:root[data-sezon=craciun] .logo i::after{content:"";position:absolute;left:-7px;top:-13px;width:30px;height:23px;background:url("data:image/svg+xml,${encodeURIComponent(caciula(30))}") no-repeat center/contain;transform:rotate(-14deg);pointer-events:none}
.av-caciula{display:none}:root[data-sezon=craciun] .av-caciula{display:inline}
.cr-zapada-rand{display:flex;align-items:center;gap:10px;margin-top:12px;font-weight:600;cursor:pointer}.cr-zapada-rand[hidden]{display:none}.cr-zapada-rand input{width:18px;height:18px;margin:0;accent-color:var(--pink)}
@media (prefers-reduced-motion:reduce){.cr-zapada::after{display:none}}`;

  const CULORI = ['#ff4d4d', '#ffd34d', '#4dd97a', '#4db8ff', '#ff8cf0'];
  function monteaza() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const h = document.querySelector('body > header') || document.querySelector('header'); if (!h) return;
    const z = document.createElement('div'); z.className = 'cr-zapada'; z.setAttribute('aria-hidden', 'true'); h.prepend(z);
    const u = document.createElement('div'); u.className = 'wrap cr-urare'; u.id = 'crUrare';
    const t = document.createElement('span'), x = document.createElement('button'); x.type = 'button'; x.textContent = '×';
    x.onclick = () => { LS.s('excelcalc.urare.ascunsa', String(sezon() || 'mereu')); u.hidden = true; };
    u.append(t, x);
    const bara = h.querySelector(':scope > .wrap.bar'); if (bara) bara.insertAdjacentElement('afterend', u); else h.append(u);
    const g = document.createElement('div'); g.className = 'cr-ghirlanda'; g.setAttribute('aria-hidden', 'true'); h.append(g);
    for (let i = 0; i < 60; i++) { const b = document.createElement('i'); b.style.left = (i * 34 + 12) + 'px'; b.style.color = CULORI[i % CULORI.length]; b.style.animationDelay = (-(i * 0.37) % 1.6).toFixed(2) + 's'; g.append(b); }
    // randul „Ninsoare” in panoul de teme
    const pan = document.querySelector('#tema .panou');
    if (pan) {
      const lb = document.createElement('label'); lb.className = 'cr-zapada-rand'; lb.id = 'crZapadaRand';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.id = 'crZapada'; cb.checked = ninge();
      const s = document.createElement('span');
      cb.onchange = () => { LS.s('excelcalc.zapada', cb.checked ? '1' : '0'); stare(); };
      lb.append(cb, s); pan.append(lb);
    }
    const texte = () => {
      t.innerHTML = '';
      const b = document.createElement('b'); b.textContent = L('Crăciun fericit!', 'Merry Christmas!');
      t.append('🎄 ', b, ' ', L('ExcelCalc îți urează sărbători liniștite și cifre care se închid din prima.', 'ExcelCalc wishes you peaceful holidays and numbers that balance on the first try.'));
      x.title = x.ariaLabel = L('Ascunde urarea', 'Hide the greeting');
      const s = document.querySelector('#crZapadaRand span'); if (s) s.textContent = L('Ninsoare', 'Snow');
    };
    texte(); addEventListener('excelcalc:limba', texte);
    new MutationObserver(stare).observe(root, { attributes: true, attributeFilter: ['data-sezon'] });
    stare();
  }
  function stare() {
    root.dataset.zapada = activ() && ninge() ? 'da' : 'nu';
    const r = document.getElementById('crZapadaRand'); if (r) r.hidden = !activ();
    const u = document.getElementById('crUrare'); if (u) u.hidden = LS.g('excelcalc.urare.ascunsa') === String(sezon() || 'mereu');
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', monteaza); else monteaza();
  return { sezon, activ, caciula };
})();
window.Craciun = Craciun;
