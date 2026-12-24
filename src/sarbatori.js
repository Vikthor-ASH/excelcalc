// Temele de sarbatori: decoratiunile apar doar cat e aleasa paleta lor (<html data-sezon="craciun|anulnou">)
// si dispar de peste tot (inclusiv de pe avatar si de pe butonul lui) cand alegi alta tema.
// Craciun: ninsoare, ghirlanda de luminite, caciula. Anul Nou: confetti, beteala aurie si argintie, palarie de petrecere.
// Animatia se poate opri; cand sistemul cere mai putina miscare, ramane nemiscata. Nu atinge calculele.
const Sarbatori = (() => {
  const root = document.documentElement;
  const EN = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
  const L = (ro, en) => EN() ? en : ro;
  const LS = { g: k => { try { return localStorage.getItem(k); } catch { return null; } }, s: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
  // anul in care a inceput perioada de sarbatori (decembrie), ca urarea si „ascunde” sa tina un sezon
  const anSezon = (d = new Date()) => d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear();
  const sezon = () => root.dataset.sezon || '';
  const animatie = () => LS.g('excelcalc.zapada') !== '0';

  // ---------------------------------------------------------------- palarii (logo); cele de pe avatar sunt in agent.js
  const caciula = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 48"><defs><linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ef4b4b"/><stop offset="1" stop-color="#b3191f"/></linearGradient></defs><path d="M8 36 C10 16 26 4 42 8 C52 11 58 20 58 30 L50 34 C48 26 44 20 38 20 C34 26 30 32 30 36 Z" fill="url(#r)"/><rect x="4" y="32" width="40" height="11" rx="5.5" fill="#fff"/><circle cx="55" cy="33" r="7" fill="#fff"/></svg>`;
  const palarie = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 56"><defs><clipPath id="c"><path d="M6 48 L24 4 L42 48 Z"/></clipPath></defs><path d="M6 48 L24 4 L42 48 Z" fill="#f3cf6b"/><g clip-path="url(#c)" fill="#3b6fe0"><path d="M0 40 L48 22 L48 30 L0 48 Z"/><path d="M0 24 L48 6 L48 12 L0 30 Z"/></g><rect x="4" y="44" width="40" height="7" rx="3.5" fill="#d9e1f2"/><circle cx="24" cy="6" r="5.5" fill="#ff5fa2"/><circle cx="22.5" cy="4.5" r="2" fill="#fff" opacity=".8"/></svg>`;
  const url = svg => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

  // fulgi (Craciun) si confetti (Anul Nou), ca fundaluri care cad
  const fulgi = 'radial-gradient(2.5px 2.5px at 20px 30px,#fff 60%,transparent 62%),radial-gradient(2px 2px at 120px 80px,#fff 60%,transparent 62%),radial-gradient(3px 3px at 200px 150px,#fff 60%,transparent 62%),radial-gradient(1.8px 1.8px at 60px 190px,#fff 60%,transparent 62%),radial-gradient(2.4px 2.4px at 260px 240px,#fff 60%,transparent 62%),radial-gradient(1.6px 1.6px at 170px 270px,#fff 60%,transparent 62%)';
  const confetti = 'radial-gradient(3px 2px at 20px 30px,#f3cf6b 60%,transparent 64%),radial-gradient(2px 3px at 120px 80px,#ff5fa2 60%,transparent 64%),radial-gradient(3px 3px at 200px 150px,#d9e1f2 60%,transparent 64%),radial-gradient(2.5px 2px at 60px 190px,#5ec8ff 60%,transparent 64%),radial-gradient(2px 3px at 260px 240px,#f3cf6b 60%,transparent 64%),radial-gradient(3px 2px at 170px 270px,#9b7bff 60%,transparent 64%)';

  const css = `
:root[data-sezon] header{position:relative}
.sb-cade{display:none;position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}
:root[data-sezon=craciun][data-zapada=da] .sb-cade,:root[data-sezon=anulnou][data-zapada=da] .sb-cade{display:block}
.sb-cade::before,.sb-cade::after{content:"";position:absolute;inset:-300px 0 0 0;background-size:300px 300px;opacity:.75;animation:sb-cade 14s linear infinite}
.sb-cade::after{background-size:220px 220px;opacity:.45;animation-duration:22s;filter:blur(.4px)}
:root[data-sezon=craciun] .sb-cade::before,:root[data-sezon=craciun] .sb-cade::after{background-image:${fulgi}}
:root[data-sezon=anulnou] .sb-cade::before,:root[data-sezon=anulnou] .sb-cade::after{background-image:${confetti};opacity:.9}
:root[data-sezon=anulnou] .sb-cade::after{opacity:.6;animation-duration:18s}
@keyframes sb-cade{from{transform:translate3d(0,0,0)}to{transform:translate3d(-40px,300px,0)}}
:root[data-sezon=craciun] header>.wrap,:root[data-sezon=anulnou] header>.wrap{position:relative;z-index:2}
.sb-ghirlanda{display:none;height:16px;background:var(--sea);position:relative;z-index:0;overflow:hidden;pointer-events:none}
:root[data-sezon=craciun] .sb-ghirlanda,:root[data-sezon=anulnou] .sb-ghirlanda{display:block}
.sb-ghirlanda::before{content:"";position:absolute;left:0;right:0;top:2px;height:8px;border-bottom:2px solid color-mix(in srgb,#fff 25%,transparent);border-radius:0 0 50% 50%/0 0 100% 100%}
.sb-ghirlanda i{position:absolute;top:6px;width:8px;height:11px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;animation:sb-licar 1.6s ease-in-out infinite alternate;box-shadow:0 0 8px currentColor;background:currentColor}
:root[data-sezon=anulnou] .sb-ghirlanda i{width:7px;height:7px;top:7px;border-radius:2px;transform:rotate(45deg)}
@keyframes sb-licar{from{opacity:1}to{opacity:.35}}
.sb-urare{display:none;position:relative;z-index:1;align-items:center;gap:10px;color:#fff;font-size:14.5px;padding-block:2px 12px}
:root[data-sezon=craciun] .sb-urare:not([hidden]),:root[data-sezon=anulnou] .sb-urare:not([hidden]){display:flex}
.sb-urare b{color:var(--sky)}.sb-urare button{margin-left:auto;background:none;border:0;color:inherit;opacity:.75;font-size:18px;cursor:pointer;min-width:36px;min-height:36px;padding:0}
:root[data-sezon=craciun] .logo i,:root[data-sezon=anulnou] .logo i{position:relative}
:root[data-sezon=craciun] .logo i::after,:root[data-sezon=anulnou] .logo i::after{content:"";position:absolute;pointer-events:none;background:no-repeat center/contain}
:root[data-sezon=craciun] .logo i::after{left:-7px;top:-13px;width:30px;height:23px;background-image:${url(caciula)};transform:rotate(-14deg)}
:root[data-sezon=anulnou] .logo i::after{left:1px;top:-19px;width:20px;height:24px;background-image:${url(palarie)};transform:rotate(-12deg)}
.av-caciula,.av-petrecere{display:none}:root[data-sezon=craciun] .av-caciula,:root[data-sezon=anulnou] .av-petrecere{display:inline}
.sb-anim{display:flex;align-items:center;gap:10px;margin-top:12px;font-weight:600;cursor:pointer}.sb-anim[hidden]{display:none}.sb-anim input{width:18px;height:18px;margin:0;accent-color:var(--pink)}
@media (prefers-reduced-motion:reduce){.sb-cade::after{display:none}}`;

  const CULORI = { craciun: ['#ff4d4d', '#ffd34d', '#4dd97a', '#4db8ff', '#ff8cf0'], anulnou: ['#f3cf6b', '#d9e1f2', '#f3cf6b', '#e8edf7', '#ffd98a'] };
  let ghirlanda = null;
  function monteaza() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const h = document.querySelector('body > header') || document.querySelector('header'); if (!h) return;
    const z = document.createElement('div'); z.className = 'sb-cade'; z.setAttribute('aria-hidden', 'true'); h.prepend(z);
    const u = document.createElement('div'); u.className = 'wrap sb-urare'; u.id = 'sbUrare';
    const t = document.createElement('span'), x = document.createElement('button'); x.type = 'button'; x.textContent = '×';
    x.onclick = () => { LS.s('excelcalc.urare.ascunsa', sezon() + '-' + anSezon()); u.hidden = true; };
    u.append(t, x);
    const bara = h.querySelector(':scope > .wrap.bar'); if (bara) bara.insertAdjacentElement('afterend', u); else h.append(u);
    ghirlanda = document.createElement('div'); ghirlanda.className = 'sb-ghirlanda'; ghirlanda.setAttribute('aria-hidden', 'true'); h.append(ghirlanda);
    for (let i = 0; i < 60; i++) { const b = document.createElement('i'); b.style.left = (i * 34 + 12) + 'px'; b.style.animationDelay = (-(i * 0.37) % 1.6).toFixed(2) + 's'; ghirlanda.append(b); }
    const pan = document.querySelector('#tema .panou');
    if (pan) {
      const lb = document.createElement('label'); lb.className = 'sb-anim'; lb.id = 'sbAnimRand';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.id = 'sbAnim'; cb.checked = animatie();
      cb.onchange = () => { LS.s('excelcalc.zapada', cb.checked ? '1' : '0'); stare(); };
      lb.append(cb, document.createElement('span')); pan.append(lb);
    }
    addEventListener('excelcalc:limba', texte);
    new MutationObserver(stare).observe(root, { attributes: true, attributeFilter: ['data-sezon'] });
    stare();
  }
  function texte() {
    const t = document.querySelector('#sbUrare span'), x = document.querySelector('#sbUrare button'); if (!t) return;
    t.replaceChildren();
    const b = document.createElement('b'), an = anSezon() + 1;
    if (sezon() === 'anulnou') {
      b.textContent = L(`La mulți ani, ${an}!`, `Happy New Year ${an}!`);
      t.append('🥂 ', b, ' ', L('ExcelCalc îți urează un an nou cu cifre bune și rapoarte care ies din prima.', 'ExcelCalc wishes you a new year of good numbers and reports that come out right the first time.'));
    } else {
      b.textContent = L('Crăciun fericit!', 'Merry Christmas!');
      t.append('🎄 ', b, ' ', L('ExcelCalc îți urează sărbători liniștite și cifre care se închid din prima.', 'ExcelCalc wishes you peaceful holidays and numbers that balance on the first try.'));
    }
    x.title = L('Ascunde urarea', 'Hide the greeting'); x.setAttribute('aria-label', x.title);
    const s = document.querySelector('#sbAnimRand span'); if (s) s.textContent = sezon() === 'anulnou' ? L('Confetti', 'Confetti') : L('Ninsoare', 'Snow');
  }
  function stare() {
    const s = sezon(), activ = s === 'craciun' || s === 'anulnou';
    root.dataset.zapada = activ && animatie() ? 'da' : 'nu';
    const r = document.getElementById('sbAnimRand'); if (r) r.hidden = !activ;
    // „2026” e cum se tinea minte urarea ascunsa in 1.14
    const asc = LS.g('excelcalc.urare.ascunsa'), u = document.getElementById('sbUrare');
    if (u) u.hidden = !activ || asc === s + '-' + anSezon() || (s === 'craciun' && asc === String(anSezon()));
    if (ghirlanda && activ) [...ghirlanda.children].forEach((b, i) => { b.style.color = CULORI[s][i % CULORI[s].length]; });
    texte();
    dispatchEvent(new CustomEvent('excelcalc:sezon', { detail: s }));
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', monteaza); else monteaza();
  return { sezon, anSezon };
})();
window.Sarbatori = Sarbatori;
