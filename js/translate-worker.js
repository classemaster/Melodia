/* Traduction hors ligne : modèles Opus-MT (transformers.js) exécutés sur l'appareil. Téléchargés une seule fois, puis gardés dans le cache du navigateur. */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.0';
env.allowLocalModels = false;
const P = {};
const get = async (pair) => P[pair] || (P[pair] = await pipeline('translation', 'Xenova/opus-mt-' + pair, { progress_callback: (p) => self.postMessage({ type: 'prog', pair, p }) }));
self.onmessage = async (e) => {
  const m = e.data;
  try {
    const t = await get(m.pair);
    if (m.type === 'load') return self.postMessage({ type: 'ready', pair: m.pair, id: m.id });
    const out = [];
    for (const s of m.text) { const o = await t(s, { max_length: 256 }); out.push((o && o[0] && o[0].translation_text) || ''); }
    self.postMessage({ type: 'out', id: m.id, out });
  } catch (err) {
    delete P[m.pair];
    self.postMessage({ type: 'err', id: m.id, pair: m.pair, msg: String((err && err.message) || err) });
  }
};
