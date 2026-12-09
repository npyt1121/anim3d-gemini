// Modelos gratis: Gemini (Google AI Studio, clave gratis) primero; si no responde o se queda sin cupo, OpenRouter
// (solo modelos ":free"). Los modelos se eligen solos de la lista que da cada servicio, así no hay que tocar nada
// cuando salen versiones nuevas. Se pueden forzar con las variables GEMINI_MODELOS / OPENROUTER_MODELOS (separados por coma).

const GKEY = process.env.GEMINI_API_KEY || '';
const OKEY = process.env.OPENROUTER_API_KEY || '';
const GBASE = 'https://generativelanguage.googleapis.com/v1beta';
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const agotados = new Set();          // modelos que dijeron "sin cupo" en esta corrida

async function pedirJSON(url, opciones = {}, timeoutMs = 600000) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...opciones, signal: ctl.signal });
    const texto = await r.text();
    let j = null;
    try { j = JSON.parse(texto); } catch { /* */ }
    return { estado: r.status, j, texto };
  } finally { clearTimeout(tm); }
}

// ── Gemini ──
let _gModelos = null;
async function modelosGemini() {
  if (_gModelos) return _gModelos;
  if (process.env.GEMINI_MODELOS) return (_gModelos = process.env.GEMINI_MODELOS.split(',').map((s) => s.trim()).filter(Boolean));
  if (!GKEY) return (_gModelos = []);
  const r = await pedirJSON(`${GBASE}/models?pageSize=200`, { headers: { 'x-goog-api-key': GKEY } }, 60000);
  const lista = (r.j?.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .filter((n) => /^gemini-\d+(\.\d+)?-(pro|flash)(-preview[\w-]*|-latest|-exp[\w-]*)?$/.test(n))
    .filter((n) => !/lite|tts|image|live|audio|embedding|thinking|nano/.test(n));
  const ver = (n) => parseFloat(n.match(/^gemini-(\d+(?:\.\d+)?)/)[1]);
  const pro = (n) => (n.includes('-pro') ? 1 : 0);
  const estable = (n) => (/preview|exp/.test(n) ? 0 : 1);
  lista.sort((a, b) => ver(b) - ver(a) || pro(b) - pro(a) || estable(b) - estable(a));
  _gModelos = lista.length ? lista : ['gemini-2.5-pro', 'gemini-2.5-flash'];
  console.log('Gemini: modelos en orden de preferencia:', _gModelos.join(', '));
  return _gModelos;
}

async function gemini(modelo, sistema, texto, imagenes = []) {
  const partes = [{ text: texto }];
  for (const b64 of imagenes) partes.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } });
  const cuerpo = {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ role: 'user', parts: partes }],
    generationConfig: { temperature: 0.4, maxOutputTokens: 60000 },
  };
  return pedirJSON(`${GBASE}/models/${modelo}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': GKEY }, body: JSON.stringify(cuerpo),
  });
}

// ── OpenRouter ──
let _oModelos = null;
async function modelosOpenRouter() {
  if (_oModelos) return _oModelos;
  if (process.env.OPENROUTER_MODELOS) return (_oModelos = process.env.OPENROUTER_MODELOS.split(',').map((s) => s.trim()).filter(Boolean));
  if (!OKEY) return (_oModelos = []);
  const r = await pedirJSON('https://openrouter.ai/api/v1/models', {}, 60000);
  const gratis = (r.j?.data || []).filter((m) => m.id.endsWith(':free') && (m.context_length || 0) >= 32000);
  const pref = [/qwen.*coder/i, /deepseek.*(v3|chat|r1)/i, /kimi|moonshot/i, /glm/i, /gpt-oss/i, /qwen/i, /llama/i];
  const rango = (id) => { const k = pref.findIndex((re) => re.test(id)); return k < 0 ? 99 : k; };
  _oModelos = gratis.map((m) => m.id).sort((a, b) => rango(a) - rango(b)).slice(0, 6);
  console.log('OpenRouter: modelos gratis en orden:', _oModelos.join(', ') || '(ninguno)');
  return _oModelos;
}

async function openrouter(modelo, sistema, texto, imagenes = []) {
  const contenido = imagenes.length
    ? [{ type: 'text', text: texto }, ...imagenes.map((b) => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b}` } }))]
    : texto;
  return pedirJSON('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${OKEY}`, 'X-Title': 'anim3d-gemini' },
    body: JSON.stringify({ model: modelo, temperature: 0.4, max_tokens: 24000,
      messages: [{ role: 'system', content: sistema }, { role: 'user', content: contenido }] }),
  });
}

/**
 * Pide un texto a la primera IA gratis que responda. imagenes = JPEG en base64 (solo con Gemini).
 * conImagenes=true: si hay imágenes y Gemini no responde, devuelve null en vez de ir a OpenRouter sin verlas.
 * Devuelve { texto, modelo } o null.
 */
export async function preguntar(sistema, texto, imagenes = [], { conImagenes = false } = {}) {
  for (const m of await modelosGemini()) {
    if (agotados.has(m)) continue;
    for (let intento = 0; intento < 3; intento++) {
      let r;
      try { r = await gemini(m, sistema, texto, imagenes); } catch (e) { console.log(`Gemini ${m}: ${e.message}`); break; }
      const salida = (r.j?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
      if (r.estado === 200 && salida.trim()) return { texto: salida, modelo: `gemini/${m}` };
      const msg = (r.j?.error?.message || r.texto || '').slice(0, 300);
      console.log(`Gemini ${m}: estado ${r.estado} ${msg}`);
      if (r.estado === 429) {
        if (/per.?day|daily|PerDay/i.test(msg) || intento === 2) { agotados.add(m); break; }
        const s = Number((msg.match(/retry in ([\d.]+)s/i) || [])[1] || 40);
        await dormir(Math.min(s + 2, 90) * 1000);
        continue;
      }
      if (r.estado >= 500 && intento < 2) { await dormir(15000); continue; }
      if (r.estado === 200) {        // respondió vacío (corte por largo o por filtro): otro intento
        if (intento < 1) continue;
      }
      break;                         // 400/403/404 u otro: siguiente modelo
    }
  }
  if (imagenes.length && conImagenes) return null;
  for (const m of await modelosOpenRouter()) {
    if (agotados.has(m)) continue;
    for (let intento = 0; intento < 2; intento++) {
      let r;
      try { r = await openrouter(m, sistema, texto, []); } catch (e) { console.log(`OpenRouter ${m}: ${e.message}`); break; }
      const salida = r.j?.choices?.[0]?.message?.content || '';
      if (r.estado === 200 && salida.trim()) return { texto: salida, modelo: `openrouter/${m}` };
      const msg = (r.j?.error?.message || r.texto || '').slice(0, 300);
      console.log(`OpenRouter ${m}: estado ${r.estado} ${msg}`);
      if (r.estado === 429) {
        if (intento === 1) { agotados.add(m); break; }
        await dormir(30000); continue;
      }
      break;
    }
  }
  return null;
}

/** Saca el código JS de la respuesta (el bloque ```javascript más largo, o todo el texto si no hay bloque). */
export function extraerCodigo(texto) {
  const bloques = [...texto.matchAll(/```(?:javascript|js|mjs)?\s*\n([\s\S]*?)```/g)].map((m) => m[1]);
  const c = bloques.sort((a, b) => b.length - a.length)[0] ?? texto;
  return c.trim() + '\n';
}

/** Saca el primer objeto JSON de la respuesta. */
export function extraerJSON(texto) {
  const m = texto.match(/```(?:json)?\s*\n([\s\S]*?)```/);
  const s = m ? m[1] : texto.slice(texto.indexOf('{'), texto.lastIndexOf('}') + 1);
  try { return JSON.parse(s); } catch { return null; }
}
