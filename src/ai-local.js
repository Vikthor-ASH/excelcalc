// AI gratuit, fara cheie si fara abonament:
//  1. AI-ul din Chrome (Gemini Nano, Prompt API) - doar Chrome pe calculator, cu hardware suficient;
//  2. un model deschis rulat in browser prin WebGPU (WebLLM, modele Qwen2.5 Apache-2.0) - se descarca o data,
//     apoi merge si fara internet. Calculul se face pe placa video a utilizatorului, deci nu costa nimic.
const AILocal = (() => {
  const EN = () => typeof I18n !== 'undefined' && I18n.limba() === 'en';
  const L = (ro, en) => EN() ? en : ro;
  const MODELE = {
    mic: { id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', ro: 'Mic, aprox. 0,4 GB (telefoane; calitate slabă)', en: 'Small, about 0.4 GB (phones; low quality)' },
    mediu: { id: 'Qwen2.5-1.5B-Instruct-q4f16_1-MLC', ro: 'Mediu, aprox. 1 GB (recomandat)', en: 'Medium, about 1 GB (recommended)' },
    mare: { id: 'Qwen2.5-3B-Instruct-q4f16_1-MLC', ro: 'Mare, aprox. 2 GB (calculatoare puternice; cel mai bun)', en: 'Large, about 2 GB (powerful computers; best)' }
  };
  const VERSIUNE_LIB = '0.2.89';
  let lib = null, motor = null, motorId = null;

  async function incarcaLib() {
    if (lib) return lib;
    const surse = [];
    if (/^https?:$/.test(location.protocol)) surse.push(new URL('lib/web-llm.js', location.href).href);
    surse.push(`https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@${VERSIUNE_LIB}/lib/index.js`);
    let ultima;
    for (const u of surse) { try { lib = await import(/* webpackIgnore: true */ u); return lib; } catch (e) { ultima = e; } }
    throw new Error(L('Motorul pentru modelul local nu s-a putut încărca (prima dată e nevoie de internet).', 'The local model engine could not be loaded (internet is needed the first time).') + (ultima ? ' ' + ultima.message : ''));
  }

  async function webgpu() {
    try { return !!(navigator.gpu && await navigator.gpu.requestAdapter()); } catch { return false; }
  }

  async function descarcat(marime) {
    try { const l = await incarcaLib(); return await l.hasModelInCache(MODELE[marime].id); } catch { return false; }
  }

  async function pregateste(marime, progres) {
    if (!(await webgpu())) throw new Error(L('Acest browser sau dispozitiv nu are WebGPU, deci nu poate rula modelul local. Încearcă Chrome sau Edge pe calculator, Chrome pe Android sau Safari 26 pe iPhone.', 'This browser or device has no WebGPU, so it cannot run the local model. Try Chrome or Edge on a computer, Chrome on Android or Safari 26 on iPhone.'));
    const id = MODELE[marime].id, l = await incarcaLib();
    if (motor && motorId === id) return;
    if (motor) { try { await motor.unload(); } catch {} motor = null; }
    motor = await l.CreateMLCEngine(id, { initProgressCallback: r => progres && progres(r.progress || 0, r.text || '') });
    motorId = id;
  }

  async function intreabaLocal(marime, sistem, mesaj, maxTok, progres) {
    await pregateste(marime, progres);
    const r = await motor.chat.completions.create({
      messages: [{ role: 'system', content: sistem }, { role: 'user', content: mesaj }],
      max_tokens: Math.min(maxTok || 1500, 3000), temperature: 0.2
    });
    return (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content) || '';
  }

  async function sterge(marime) {
    const l = await incarcaLib();
    if (motor && motorId === MODELE[marime].id) { try { await motor.unload(); } catch {} motor = null; motorId = null; }
    await l.deleteModelAllInfoInCache(MODELE[marime].id);
  }

  // ---------- AI-ul din Chrome ----------
  async function chromeStare() {
    try { return typeof LanguageModel === 'undefined' ? 'unavailable' : await LanguageModel.availability(); } catch { return 'unavailable'; }
  }
  async function intreabaChrome(sistem, mesaj, progres) {
    if (typeof LanguageModel === 'undefined') throw new Error(L('AI-ul din Chrome nu există în acest browser.', 'Chrome’s built-in AI is not available in this browser.'));
    const s = await LanguageModel.create({
      initialPrompts: [{ role: 'system', content: sistem }],
      monitor(m) { m.addEventListener('downloadprogress', e => progres && progres(e.loaded || 0, L('Chrome descarcă modelul…', 'Chrome is downloading the model…'))); }
    });
    try { return await s.prompt(mesaj); } finally { try { s.destroy(); } catch {} }
  }

  return { MODELE, webgpu, descarcat, pregateste, intreabaLocal, sterge, chromeStare, intreabaChrome };
})();
if (typeof window !== 'undefined') window.AILocal = AILocal;
