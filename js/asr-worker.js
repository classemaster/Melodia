/* Transcription des paroles : Whisper (transformers.js) exécuté dans un worker, sur l'appareil.
   Le modèle est téléchargé une seule fois puis conservé dans le cache du navigateur.
   v14 : fenêtres de 30 s avec 5 s de chevauchement (plus de mots coupés), minutage mot par mot
   quand le modèle le permet (repli automatique sur le minutage par phrase). */
import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.0';
env.allowLocalModels = false;
try { env.backends.onnx.wasm.numThreads = 1; env.backends.onnx.wasm.proxy = false; } catch (e) {}

let asr = null, cur = '', wordOk = false; // v15 : minutage mot par mot désactivé par défaut (gros consommateur de mémoire sur téléphone)
const SR = 16000, WIN = 30 * SR, STEP = 25 * SR, OV = 2.5; // chevauchement total 5 s (2,5 s de chaque côté)

self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'load') {
      wordOk = !!m.words;
      if (!asr || cur !== m.model) {
        asr = null;
        asr = await pipeline('automatic-speech-recognition', 'Xenova/whisper-' + m.model, {
          progress_callback: (p) => self.postMessage({ type: 'prog', p })
        });
        cur = m.model;
      }
      self.postMessage({ type: 'ready' });
    } else if (m.type === 'live') {
      const o = await asr(m.audio, { task: 'transcribe', ...(m.lang ? { language: m.lang } : {}) });
      self.postMessage({ type: 'live', text: (o && o.text) || '' });
    } else if (m.type === 'run') {
      const a = m.audio, starts = [];
      for (let p = 0; ; p += STEP) { starts.push(p); if (p + WIN >= a.length) break; }
      const n = starts.length;
      for (let i = 0; i < n; i++) {
        self.postMessage({ type: 'start', i: i + 1, n });
        const p0 = starts[i], seg = a.subarray(p0, p0 + WIN), t0 = p0 / SR;
        const keepFrom = i === 0 ? 0 : t0 + OV, keepTo = i === n - 1 ? Infinity : t0 + 30 - OV;
        let s = 0, c = 0;
        for (let k = 0; k < seg.length; k += 16) { s += seg[k] * seg[k]; c++; }
        const rms = c ? Math.sqrt(s / c) : 0;
        let chunks = [];
        if (rms > 0.004 && seg.length > 16000) { // on saute les passages quasi silencieux
          const opt = { task: 'transcribe' };
          if (m.lang) opt.language = m.lang;
          let o = null, w = 0;
          if (wordOk) {
            try { o = await asr(seg, { ...opt, return_timestamps: 'word' }); w = 1; }
            catch (err) { wordOk = false; o = null; w = 0; }
          }
          if (!o) o = await asr(seg, { ...opt, return_timestamps: true });
          chunks = (o.chunks || []).map((x) => {
            const t = x.timestamp || [0, null];
            return { s: (t[0] || 0) + t0, e: t[1] == null ? null : t[1] + t0, t: x.text || '', w };
          }).filter((x) => x.s >= keepFrom && x.s < keepTo);
        }
        self.postMessage({ type: 'seg', i: i + 1, n, chunks });
        await new Promise((r) => setTimeout(r, 0));
      }
      self.postMessage({ type: 'done' });
    }
  } catch (err) {
    self.postMessage({ type: 'err', msg: String((err && err.message) || err) });
  }
};
