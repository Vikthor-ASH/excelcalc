// generat de tools/build.py din src/vendor/nspell.js, src/corector.js si src/corector-worker.src.js
var nspell=(()=>{var g=(e,r)=>()=>{try{return r||e((r={exports:{}}).exports,r),r.exports}catch(i){throw r=0,i}};var $=g((Lr,H)=>{H.exports=function(r){return r!=null&&r.constructor!=null&&typeof r.constructor.isBuffer=="function"&&r.constructor.isBuffer(r)}});var K=g((Ir,J)=>{"use strict";J.exports=_e;var ke=[];function _e(e,r){var i=0,t;if(!r)return ke;if(e.FLAG==="long"){for(t=new Array(Math.ceil(r.length/2));i<r.length;)t[i/2]=r.slice(i,i+2),i+=2;return t}return r.split(e.FLAG==="num"?",":"")}});var ee=g((Ur,Z)=>{"use strict";var Ve=K();Z.exports=Je;var He=[].push,M="etaoinshrdlcumwfgypbvkjxqz".split(""),I=/\s+/,$e=["qwertzuop","yxcvbnm","qaw","say","wse","dsx","sy","edr","fdc","dx","rft","gfv","fc","tgz","hgb","gv","zhu","jhn","hb","uji","kjm","jn","iko","lkm"];function Je(e){var r=Object.create(null),i=Object.create(null),t=Object.create(null),n=[],o={in:[],out:[]},s=[],h=e.toString("utf8"),f=[],c=0,a=h.indexOf(`
`),l,R,u,d,O,E,x,m,q,v,N,p,A;for(t.KEY=[];a>-1;)C(h.slice(c,a)),c=a+1,a=h.indexOf(`
`,c);for(C(h.slice(c)),a=-1;++a<f.length;)if(R=f[a],l=R.split(I),u=l[0],u==="REP"){for(d=a+parseInt(l[1],10);++a<=d;)l=f[a].split(I),n.push([l[1],l[2]]);a--}else if(u==="ICONV"||u==="OCONV"){for(d=a+parseInt(l[1],10),m=o[u==="ICONV"?"in":"out"];++a<=d;)l=f[a].split(I),m.push([new RegExp(l[1],"g"),l[2]]);a--}else if(u==="COMPOUNDRULE"){for(d=a+parseInt(l[1],10);++a<=d;)for(v=f[a].split(I)[1],q=-1,s.push(v);++q<v.length;)i[v.charAt(q)]=[];a--}else if(u==="PFX"||u==="SFX"){for(d=a+parseInt(l[3],10),v={type:u,combineable:l[2]==="Y",entries:[]},r[l[1]]=v;++a<=d;){l=f[a].split(I),O=l[2],E=l[3].split("/"),x=l[4],m={add:"",remove:"",match:"",continuation:Ve(t,E[1])},E&&E[0]!=="0"&&(m.add=E[0]);try{O!=="0"&&(m.remove=u==="SFX"?Q(O):O),x&&x!=="."&&(m.match=u==="SFX"?Q(x):Qe(x))}catch{m=null}m&&v.entries.push(m)}a--}else if(u==="TRY"){for(x=l[1],p=-1,N=[];++p<x.length;)A=x.charAt(p),A.toLowerCase()===A&&N.push(A);for(p=-1;++p<M.length;)x.indexOf(M[p])<0&&N.push(M[p]);t[u]=N}else u==="KEY"?He.apply(t[u],l[1].split("|")):u==="COMPOUNDMIN"?t[u]=Number(l[1]):u==="ONLYINCOMPOUND"?(t[u]=l[1],i[l[1]]=[]):t[u]=l[1];return isNaN(t.COMPOUNDMIN)&&(t.COMPOUNDMIN=3),t.KEY.length||(t.KEY=$e),t.TRY||(t.TRY=M.concat()),t.KEEPCASE||(t.KEEPCASE=!1),{compoundRuleCodes:i,replacementTable:n,conversion:o,compoundRules:s,rules:r,flags:t};function C(w){w=w.trim(),w&&w.charCodeAt(0)!==35&&f.push(w)}}function Q(e){return new RegExp(e+"$")}function Qe(e){return new RegExp("^"+e)}});var z=g((Fr,re)=>{"use strict";re.exports=Ze;function Ze(e,r){for(var i=-1;++i<r.length;)e=e.replace(r[i][0],r[i][1]);return e}});var U=g((Mr,te)=>{"use strict";te.exports=er;function er(e,r,i){return i&&r in e&&i.indexOf(e[r])>-1}});var ae=g((Br,ie)=>{"use strict";var rr=U();ie.exports=tr;function tr(e,r){var i=-1;if(e.data[r])return!rr(e.flags,"ONLYINCOMPOUND",e.data[r]);if(r.length>=e.flags.COMPOUNDMIN){for(;++i<e.compoundRules.length;)if(e.compoundRules[i].test(r))return!0}return!1}});var B=g((Pr,ne)=>{"use strict";var ir=z(),j=ae(),G=U();ne.exports=ar;function ar(e,r,i){var t=r.trim(),n;if(!t)return null;if(t=ir(t,e.conversion.in),j(e,t))return!i&&G(e.flags,"FORBIDDENWORD",e.data[t])?null:t;if(t.toUpperCase()===t){if(n=t.charAt(0)+t.slice(1).toLowerCase(),se(e.flags,e.data[n],i))return null;if(j(e,n))return n}if(n=t.toLowerCase(),n!==t){if(se(e.flags,e.data[n],i))return null;if(j(e,n))return n}return null}function se(e,r,i){return G(e,"KEEPCASE",r)||i||G(e,"FORBIDDENWORD",r)}});var oe=g((Tr,ue)=>{"use strict";var sr=B();ue.exports=nr;function nr(e){return!!sr(this,e)}});var ce=g((Yr,fe)=>{"use strict";fe.exports=ur;function ur(e){var r=le(e.charAt(0)),i=e.slice(1);return!i||(i=le(i),r===i)?r:r==="u"&&i==="l"?"s":null}function le(e){return e===e.toLowerCase()?"l":e===e.toUpperCase()?"u":null}});var de=g((Wr,ve)=>{"use strict";var P=ce(),he=z(),or=U(),lr=B();ve.exports=cr;var fr=[].push;function cr(e){var r=this,i={},t=[],n={},o,s,h=[],f,c,a,l,R,u,d,O,E,x,m,q,v,N,p,A,C,w,y,L,Y,W,F;if(e=he(e.trim(),r.conversion.in),!e||r.correct(e))return[];for(F=P(e),c=-1;++c<r.replacementTable.length;)for(s=r.replacementTable[c],a=e.indexOf(s[0]);a>-1;)h.push(e.replace(s[0],s[1])),a=e.indexOf(s[0],a+1);for(c=-1;++c<e.length;)for(O=e.charAt(c),x=e.slice(0,c),m=e.slice(c+1),v=O.toLowerCase(),q=v!==O,i={},a=-1;++a<r.flags.KEY.length;)if(E=r.flags.KEY[a],l=E.indexOf(v),!(l<0)){for(u=-1;++u<E.length;)if(u!==l){if(d=E.charAt(u),i[d])continue;i[d]=!0,q&&(d=d.toUpperCase()),h.push(x+d+m)}}for(c=-1,C=e.charAt(0),f=[""],w=1,y=0;++c<e.length;){for(O=C,C=e.charAt(c+1),x=e.slice(0,c),s=O===C?"":O+O,a=-1,R=f.length;++a<R;)a<=w&&f.push(f[a]+s),f[a]+=O;++y<3&&(w=f.length)}for(fr.apply(h,f),f=[e],s=e.toLowerCase(),(e===s||F===null)&&f.push(e.charAt(0).toUpperCase()+s.slice(1)),s=e.toUpperCase(),e!==s&&f.push(s),o={state:{},weighted:n,suggestions:t},N=pe(r,o,f,h),p=0,w=Math.min(N.length,Math.pow(Math.max(15-e.length,3),3)),L=Math.max(Math.pow(10-e.length,3),1);!t.length&&p<w;)A=p+L,pe(r,o,N.slice(p,A)),p=A;for(t.sort(ze),f=[],Y=[],c=-1;++c<t.length;)W=he(t[c],r.conversion.out),s=W.toLowerCase(),Y.indexOf(s)<0&&(f.push(W),Y.push(s));return f;function ze(D,b){return je(D,b)||Ge(D,b)||Xe(D,b)}function je(D,b){return n[D]===n[b]?0:n[D]>n[b]?-1:1}function Ge(D,b){var _=P(D),V=P(b);return _===V?0:_===F?-1:V===F?1:void 0}function Xe(D,b){return D.localeCompare(b)}}function pe(e,r,i,t){var n=e.flags.TRY,o=e.data,s=e.flags,h=[],f=-1,c,a,l,R,u,d,O,E,x,m,q,v,N;if(t)for(;++f<t.length;)p(t[f],!0);for(f=-1;++f<i.length;)for(c=i[f],a="",l="",R=c.charAt(0),u=c,d=c.slice(1),O=R.toLowerCase()!==R,E=P(c),x=-1;++x<=c.length;)for(a+=l,m=u,u=d,d=u.slice(1),l=R,R=c.charAt(x+1),q=O,R&&(O=R.toLowerCase()!==R),u&&q!==O&&(p(a+A(u)),p(a+A(R)+A(l)+d)),p(a+u),u&&p(a+R+l+d),N=-1;++N<n.length;)v=n[N],q&&v!==v.toUpperCase()?(E!=="s"&&(p(a+v+m),p(a+v+u)),v=v.toUpperCase(),p(a+v+m),p(a+v+u)):(p(a+v+m),p(a+v+u));return h;function p(C,w){var y=r.state[C],L;y!==!!y&&(h.push(C),L=lr(e,C),y=L&&!or(s,"NOSUGGEST",o[L]),r.state[C]=y,y&&(r.weighted[C]=w?10:0,r.suggestions.push(C))),y&&r.weighted[C]++}function A(C){var w=C.charAt(0);return(w.toLowerCase()===w?w.toUpperCase():w.toLowerCase())+C.slice(1)}}});var Oe=g((Kr,we)=>{"use strict";var hr=B(),ge=U();we.exports=pr;function pr(e){var r=this,i=hr(r,e,!0);return{correct:r.correct(e),forbidden:!!(i&&ge(r.flags,"FORBIDDENWORD",r.data[i])),warn:!!(i&&ge(r.flags,"WARN",r.data[i]))}}});var me=g((zr,xe)=>{"use strict";xe.exports=Ce;function Ce(e,r,i,t){for(var n=-1,o,s,h,f,c;++n<r.entries.length;)if(o=r.entries[n],f=o.continuation,c=-1,(!o.match||o.match.test(e))&&(s=o.remove?e.replace(o.remove,""):e,s=r.type==="SFX"?s+o.add:o.add+s,t.push(s),f&&f.length))for(;++c<f.length;)h=i[f[c]],h&&Ce(s,h,i,t);return t}});var k=g((jr,Ee)=>{"use strict";var Re=me();Ee.exports=gr;var vr=[].push,X=[];function dr(e,r,i){var t=e[r];r in e?t===X?e[r]=i.concat():vr.apply(t,i):e[r]=i.concat()}function gr(e,r,i,t){var n=-1,o,s,h,f,c,a,l;for((!("NEEDAFFIX"in t.flags)||i.indexOf(t.flags.NEEDAFFIX)<0)&&dr(e,r,i);++n<i.length;)if(o=t.rules[i[n]],i[n]in t.compoundRuleCodes&&t.compoundRuleCodes[i[n]].push(r),o){for(a=Re(r,o,t.rules,[]),s=-1;++s<a.length;)if(a[s]in e||(e[a[s]]=X),o.combineable){for(h=n;++h<i.length;)if(c=t.rules[i[h]],c&&c.combineable&&o.type!==c.type)for(l=Re(a[s],c,t.rules,[]),f=-1;++f<l.length;)l[f]in e||(e[l[f]]=X)}}}});var Ae=g((Gr,Ne)=>{"use strict";var wr=k();Ne.exports=Cr;var Or=[];function Cr(e,r){var i=this;return wr(i.data,e,i.data[r]||Or,i),i}});var De=g((Xr,qe)=>{"use strict";qe.exports=xr;function xr(e){var r=this;return delete r.data[e],r}});var ye=g((kr,be)=>{"use strict";be.exports=mr;function mr(){return this.flags.WORDCHARS||null}});var Ue=g((_r,Ie)=>{"use strict";var Rr=K(),Er=k();Ie.exports=Nr;var Se=/\s/g;function Nr(e,r,i){for(var t=e.toString("utf8"),n=t.indexOf(`
`)+1,o=t.indexOf(`
`,n);o>-1;)t.charCodeAt(n)!==9&&Le(t.slice(n,o),r,i),n=o+1,o=t.indexOf(`
`,n);Le(t.slice(n),r,i)}function Le(e,r,i){for(var t=e.indexOf("/"),n=e.indexOf("#"),o="",s,h;t>-1&&e.charCodeAt(t-1)===92;)e=e.slice(0,t-1)+e.slice(t),t=e.indexOf("/",t);n>-1?t>-1&&t<n?(s=e.slice(0,t),Se.lastIndex=t+1,h=Se.exec(e),o=e.slice(t+1,h?h.index:void 0)):s=e.slice(0,n):t>-1?(s=e.slice(0,t),o=e.slice(t+1)):s=e,s=s.trim(),s&&Er(i,s,Rr(r.flags,o.trim()),r)}});var Me=g((Vr,Fe)=>{"use strict";var Ar=Ue();Fe.exports=qr;function qr(e){var r=this,i=-1,t,n,o,s;for(Ar(e,r,r.data);++i<r.compoundRules.length;){for(t=r.compoundRules[i],n="",s=-1;++s<t.length;)o=t.charAt(s),n+=r.compoundRuleCodes[o].length?"(?:"+r.compoundRuleCodes[o].join("|")+")":o;r.compoundRules[i]=new RegExp(n,"i")}return r}});var Pe=g((Hr,Be)=>{"use strict";Be.exports=Dr;function Dr(e){var r=this,i=e.toString("utf8").split(`
`),t=-1,n,o,s,h;for(r.flags.FORBIDDENWORD===void 0&&(r.flags.FORBIDDENWORD=!1),h=r.flags.FORBIDDENWORD;++t<i.length;)n=i[t].trim(),n&&(n=n.split("/"),s=n[0],o=s.charAt(0)==="*",o&&(s=s.slice(1)),r.add(s,n[1]),o&&r.data[s].push(h));return r}});var We=g(($r,Ye)=>{"use strict";var Te=$(),br=ee();Ye.exports=T;var S=T.prototype;S.correct=oe();S.suggest=de();S.spell=Oe();S.add=Ae();S.remove=De();S.wordCharacters=ye();S.dictionary=Me();S.personal=Pe();function T(e,r){var i=-1,t;if(!(this instanceof T))return new T(e,r);if(typeof e=="string"||Te(e)?(typeof r=="string"||Te(r))&&(t=[{dic:r}]):e&&("length"in e?(t=e,e=e[0]&&e[0].aff):(e.dic&&(t=[e]),e=e.aff)),!e)throw new Error("Missing `aff` in dictionary");if(e=br(e),this.data=Object.create(null),this.compoundRuleCodes=e.compoundRuleCodes,this.replacementTable=e.replacementTable,this.conversion=e.conversion,this.compoundRules=e.compoundRules,this.rules=e.rules,this.flags=e.flags,t)for(;++i<t.length;)t[i].dic&&this.dictionary(t[i].dic)}});var yr=g((Jr,Ke)=>{Ke.exports=We()});return yr();})();
/*! Bundled license information:

is-buffer/index.js:
  (*!
   * Determine if an object is a Buffer
   *
   * @author   Feross Aboukhadijeh <https://feross.org>
   * @license  MIT
   *)
*/
nspell = nspell.default || nspell;

// Corectorul de scriere: diacritice lipsa, sedila veche (ş ţ), greseli de scriere, in romana si engleza.
// Nu atinge pagina si nu schimba nimic singur: intoarce problemele cu propuneri, iar aplicarea o cere omul.
// Primeste dictionarele deja incarcate ({ ro, en }, fiecare cu correct(w) si suggest(w)), ca sa mearga si in teste.
const Corector = (() => {
  const LITERE = /[\p{L}]+(?:['’-][\p{L}]+)*/gu;
  const ARE_DIACRITICE = /[ăâîșțşţ]/i;
  const VARIANTE = { a: ['a', 'ă', 'â'], i: ['i', 'î'], s: ['s', 'ș'], t: ['t', 'ț'], A: ['A', 'Ă', 'Â'], I: ['I', 'Î'], S: ['S', 'Ș'], T: ['T', 'Ț'] };
  const fara = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // zonele care nu se verifica: [etichete], adrese web, e-mailuri, formule cu = pana la primul spatiu dupa paranteze
  function zoneSarite(text) {
    const z = [];
    for (const re of [/\[[^\]]*\]/g, /\bhttps?:\/\/\S+|\bwww\.\S+/gi, /\S+@\S+\.\S+/g, /=[A-Z][A-Z0-9.]*\([^)]*\)/g]) {
      let m; while ((m = re.exec(text))) z.push([m.index, m.index + m[0].length]);
    }
    return z;
  }

  // toate formele cu diacritice ale unui cuvant (doar a, i, s, t se schimba); prea multe combinatii: nimic
  function variante(w) {
    let l = [''];
    for (const ch of w) {
      const opt = VARIANTE[ch] || [ch];
      if (l.length * opt.length > 512) return [];
      l = l.flatMap(p => opt.map(o => p + o));
    }
    return l.filter(x => x !== w);
  }
  const distanta = (a, b) => {
    a = a.toLowerCase(); b = b.toLowerCase();
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };

  function creeaza(dict) {
    const ro = dict.ro, en = dict.en, cache = new Map();
    const corect = (d, w) => !!d && d.correct(w);

    // judeca un cuvant; fara_diacritice = textul intreg nu are nicio diacritica (atunci si cuvintele corecte pot fi suspecte)
    function judeca(w, limba, faraDiacritice) {
      const k = limba + (faraDiacritice ? '1' : '0') + w;
      if (cache.has(k)) return cache.get(k);
      const r = judecaFaraCache(w, limba, faraDiacritice);
      if (cache.size > 20000) cache.clear();
      cache.set(k, r); return r;
    }
    function judecaFaraCache(w, limba, faraDiacritice) {
      if (/[şţŞŢ]/.test(w)) {
        const v = w.replace(/ş/g, 'ș').replace(/ţ/g, 'ț').replace(/Ş/g, 'Ș').replace(/Ţ/g, 'Ț');
        return corect(ro, v) ? { tip: 'cedila', sugestii: [v], sigur: true } : null;
      }
      // TOT CU MAJUSCULE: se judeca forma mica; acronimele necunoscute (SUMIF, EUR) raman
      if (w.length > 1 && w === w.toUpperCase()) {
        const mic = w.toLowerCase(), r = judeca(mic, limba, faraDiacritice);
        if (!r && !corect(ro, mic) && !corect(en, mic) && !variante(mic).some(v => corect(ro, v))) return null;
        return r && r.tip !== 'scriere' ? { ...r, sugestii: r.sugestii.map(s => s.toUpperCase()) } : null;
      }
      const prim = limba === 'en' ? en : ro, alt = limba === 'en' ? ro : en;
      if (limba !== 'en' && ro) {
        let vari = ARE_DIACRITICE.test(w) ? [] : variante(w).filter(v => corect(ro, v));
        if (corect(ro, w)) {
          // „trimit” → „trimiț”: o forma corecta care difera doar prin ultima litera s/t e aproape mereu cea dorita
          vari = vari.filter(v => !(v.slice(0, -1) === w.slice(0, -1) && /[șțȘȚ]$/.test(v)));
          // corect si asa; il propunem doar intr-un text scris fara nicio diacritica
          return faraDiacritice && vari.length ? { tip: 'diacritice', sugestii: [...vari, w], sigur: false } : null;
        }
        if (vari.length) return { tip: 'diacritice', sugestii: vari, sigur: vari.length === 1 };
        if (corect(en, w)) return null;
      } else if (corect(prim, w) || corect(alt, w)) return null;
      // greseala de scriere
      const sug = (prim ? prim.suggest(w) : []).slice(0, 5);
      // nume proprii necunoscute (Dedeman, Alfa): marcate doar cand propunerea e foarte apropiata
      if (/^\p{Lu}/u.test(w) && !(sug.length && distanta(fara(sug[0]), fara(w)) <= 1)) return null;
      if (!sug.length && w.length < 4) return null;
      return { tip: 'scriere', sugestii: sug, sigur: false };
    }

    function verifica(text, o = {}) {
      text = String(text ?? '');
      const limba = o.limba === 'en' ? 'en' : 'ro', faraD = !ARE_DIACRITICE.test(text), sar = zoneSarite(text), out = [];
      let m; LITERE.lastIndex = 0;
      while ((m = LITERE.exec(text))) {
        const w = m[0], start = m.index, end = start + w.length;
        if (w.length < 2 || sar.some(([a, b]) => start >= a && start < b)) continue;
        if (/^\(/.test(text.slice(end)) && w === w.toUpperCase()) continue;       // functie: SUM(
        if (/[\d_]/.test(text[start - 1] || '') || /[\d_@]/.test(text[end] || '')) continue; // D9, a_b, nume@
        // un cuvant cu cratima se judeca intreg; daca nu e cunoscut, pe bucati
        const parti = w.includes('-') && !(corect(ro, w) || corect(en, w)) ? w.split('-') : [w];
        let poz = start;
        for (const p of parti) {
          const r = p.length > 1 ? judeca(p, limba, faraD) : null;
          if (r) out.push({ start: poz, end: poz + p.length, cuvant: p, ...r });
          poz += p.length + 1;
        }
      }
      return out;
    }
    return { verifica };
  }

  // aplica schimbarile alese ({ start, end, inlocuire }), de la coada la cap, ca pozitiile sa ramana bune
  function aplica(text, schimbari) {
    let t = String(text ?? '');
    for (const s of [...schimbari].sort((a, b) => b.start - a.start)) t = t.slice(0, s.start) + s.inlocuire + t.slice(s.end);
    return t;
  }
  return { creeaza, aplica, variante };
})();
if (typeof window !== 'undefined') window.Corector = Corector;

// Corectorul in fundal (lib/corector-worker.js = nspell + corector.js + acest fisier), ca pagina sa nu inghete
// cat se incarca dictionarul romanesc. Dictionarele se iau de langa acest fisier; textul nu pleaca nicaieri.
let gata = null;
function pregateste() {
  if (!gata) gata = (async () => {
    const ia = async f => { const r = await fetch(new URL(f, self.location.href)); if (!r.ok) throw new Error(f + ': ' + r.status); return r.text(); };
    const [ra, rd, ea, ed] = await Promise.all(['dict-ro.aff', 'dict-ro.dic', 'dict-en.aff', 'dict-en.dic'].map(ia));
    return Corector.creeaza({ ro: nspell(ra, rd), en: nspell(ea, ed) });
  })();
  return gata;
}
self.onmessage = async e => {
  const { id, texte, limba } = e.data;
  try { const c = await pregateste(); self.postMessage({ id, rez: texte.map(t => c.verifica(t, { limba })) }); }
  catch (err) { gata = null; self.postMessage({ id, eroare: String(err && err.message || err) }); }
};
