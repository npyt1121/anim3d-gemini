// IA gratis, ordenadas de MAYOR a MENOR calidad para escribir código 3D. Se pide a la primera; si no responde, se
// queda sin cupo o no tiene clave, se pasa sola a la siguiente. Cada servicio necesita su clave (secreto de GitHub);
// el que no tiene clave se salta. Los modelos se buscan en la lista que da cada servicio, así no hay que tocar nada
// cuando salen versiones nuevas.
//
// Variables opcionales:
//   ORDEN_IA      = orden propio de los niveles, por nombre (ej. "nvidia-top,gemini-pro,cerebras")
//   SOLO_IA       = usar solo esos niveles (para comparar, ej. "zhipu")   (también: archivo ia.txt en la carpeta)
//   <SERVICIO>_MODELOS = forzar modelos de un servicio (ej. NVIDIA_MODELOS="qwen/qwen3-coder-480b-a35b-instruct")

const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let registrar = (s) => console.log(s);
export function alRegistrar(fn) { registrar = fn; }

const ESPERA_MAX_RESPUESTA = 240000;   // una IA que tarda más de 4 min en contestar se deja y se pasa a la siguiente
const nivelesLentos = new Set();        // niveles donde un modelo no contestó a tiempo
const agotados = new Set();             // "servicio/modelo" que dijeron "sin cupo" en esta corrida

// ── servicios (todos con la API estilo OpenAI salvo Gemini) ──
const SERVICIOS = {
  gemini: { clave: 'GEMINI_API_KEY', tipo: 'gemini', base: 'https://generativelanguage.googleapis.com/v1beta' },
  nvidia: { clave: 'NVIDIA_API_KEY', base: 'https://integrate.api.nvidia.com/v1' },
  cerebras: { clave: 'CEREBRAS_API_KEY', base: 'https://api.cerebras.ai/v1' },
  groq: { clave: 'GROQ_API_KEY', base: 'https://api.groq.com/openai/v1' },
  zhipu: { clave: 'ZHIPU_API_KEY', base: process.env.ZHIPU_BASE || 'https://api.z.ai/api/paas/v4',
    fijos: ['glm-4.7-flash', 'glm-4.6-flash', 'glm-4.5-flash', 'glm-4-flash-250414', 'glm-4-flash'],
    fijosVision: ['glm-4.6v-flash', 'glm-4.5v-flash', 'glm-4.1v-thinking-flash', 'glm-4v-flash'] },
  mistral: { clave: 'MISTRAL_API_KEY', base: 'https://api.mistral.ai/v1' },
  openrouter: { clave: 'OPENROUTER_API_KEY', base: 'https://openrouter.ai/api/v1', soloGratis: true },
};

// Niveles para ESCRIBIR código, de mayor a menor calidad (estimada). Cada nivel = un servicio + qué modelos sirven.
const NIVELES = [
  // prueba 09/12: Gemini Flash fue la única usable; NVIDIA grande no contestó a tiempo
  { nombre: 'gemini-flash', servicio: 'gemini', modelos: [/-flash/] },
  { nombre: 'nvidia-top', servicio: 'nvidia', grandes: true, lento: true,
    modelos: [/kimi/i, /qwen.*coder/i, /deepseek/i, /glm-?[4-9]/i, /mistral-large/i, /nemotron.*ultra/i, /minimax/i, /step-\d/i, /qwen-?3/i] },
  { nombre: 'gemini-pro', servicio: 'gemini', modelos: [/-pro/] },
  { nombre: 'cerebras', servicio: 'cerebras', modelos: [/qwen-?3-coder/i, /qwen-?3-235/i, /glm/i, /gpt-oss-120b/i, /llama-?4|llama-3\.3-70b/i] },
  { nombre: 'openrouter-top', servicio: 'openrouter', modelos: [/qwen3-coder/i, /deepseek.*(v3|chat|r1)/i, /kimi-k2/i] },
  // Groq (prueba 09/12): solo tenía gpt-oss-120b y dejó escenas vacías; queda de último recurso
  { nombre: 'groq-top', servicio: 'groq', grandes: true, modelos: [/kimi/i, /qwen.*coder/i, /deepseek/i, /qwen-?3/i, /gpt-oss-120b/i] },
  { nombre: 'zhipu', servicio: 'zhipu', modelos: [/glm.*flash/i] },          // solo los gratis (flash)
  { nombre: 'mistral', servicio: 'mistral', modelos: [/devstral/i, /codestral/i, /mistral-large/i, /mistral-medium/i] },
  { nombre: 'nvidia-resto', servicio: 'nvidia', modelos: [/llama-3\.[13]-(70|405)b|llama-4|nemotron.*(super|ultra)/i] },
  { nombre: 'openrouter-resto', servicio: 'openrouter', modelos: [/glm|gpt-oss|qwen|llama/i] },
  // solo para probarlo aparte (ia.txt = "nemotron-ultra"); al final para no cambiar el orden normal
  { nombre: 'nemotron-ultra', servicio: 'nvidia', lento: true, modelos: [/nemotron-3-ultra/i, /nemotron.*ultra/i] },
];
// Niveles para REVISAR cuadros (tienen que ver imágenes), de mayor a menor calidad.
const NIVELES_VISION = [
  { nombre: 'gemini-pro', servicio: 'gemini', modelos: [/-pro/] },
  { nombre: 'gemini-flash', servicio: 'gemini', modelos: [/-flash/] },
  { nombre: 'zhipu-vision', servicio: 'zhipu', vision: true, modelos: [/\dv.*flash/i] },
  { nombre: 'nvidia-vision', servicio: 'nvidia', modelos: [/llama-4-maverick|llama-3\.2-90b-vision|qwen.*vl|nemotron.*vl/i] },
  { nombre: 'mistral-vision', servicio: 'mistral', modelos: [/pixtral-large|mistral-medium|mistral-small/i] },
  { nombre: 'groq-vision', servicio: 'groq', modelos: [/llama-4-(maverick|scout)/i] },
];

async function pedirJSON(url, opciones = {}, timeoutMs = ESPERA_MAX_RESPUESTA) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { ...opciones, signal: ctl.signal });
    const texto = await r.text();
    let j = null;
    try { j = JSON.parse(texto); } catch { /* */ }
    return { estado: r.status, j, texto };
  } catch (e) {
    return { estado: e.name === 'AbortError' ? 408 : 0, j: null, texto: e.name === 'AbortError' ? `sin respuesta en ${timeoutMs / 1000} s` : e.message };
  } finally { clearTimeout(tm); }
}

const clave = (s) => process.env[SERVICIOS[s].clave] || '';

// ── lista de modelos de cada servicio ──
const _modelos = {};
async function modelosDe(s) {
  if (_modelos[s]) return _modelos[s];
  const sv = SERVICIOS[s];
  const forzados = process.env[`${s.toUpperCase()}_MODELOS`];
  if (forzados) return (_modelos[s] = forzados.split(',').map((x) => x.trim()).filter(Boolean));
  let lista = [];
  if (sv.tipo === 'gemini') {
    const r = await pedirJSON(`${sv.base}/models?pageSize=200`, { headers: { 'x-goog-api-key': clave(s) } }, 60000);
    lista = (r.j?.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map((m) => m.name.replace(/^models\//, ''))
      .filter((n) => /^gemini-\d+(\.\d+)?-(pro|flash)(-preview[\w-]*|-latest|-exp[\w-]*)?$/.test(n))
      .filter((n) => !/lite|tts|image|live|audio|embedding|thinking|nano/.test(n));
    const ver = (n) => parseFloat(n.match(/^gemini-(\d+(?:\.\d+)?)/)[1]);
    lista.sort((a, b) => ver(b) - ver(a) || (/preview|exp/.test(a) ? 1 : 0) - (/preview|exp/.test(b) ? 1 : 0));
  } else {
    const r = await pedirJSON(`${sv.base}/models`, { headers: { authorization: `Bearer ${clave(s)}` } }, 60000);
    lista = (r.j?.data || r.j?.models || []).map((m) => m.id || m.name).filter(Boolean);
    if (sv.soloGratis) lista = lista.filter((id) => id.endsWith(':free'));
    lista = lista.filter((id) => !/embed|rerank|whisper|tts|guard|safety|moderation|reward|retriev|parse|ocr/i.test(id));
  }
  if (!lista.length && sv.fijos) lista = [...sv.fijos, ...(sv.fijosVision || [])];
  registrar(`  ${s}: ${lista.length} modelos disponibles${lista.length ? ': ' + lista.slice(0, 60).join(', ') : ''}`);
  _modelos[s] = lista;
  return lista;
}

/** Modelos de un nivel, en el orden de preferencia de sus patrones (más nuevos primero dentro de cada patrón). */
async function modelosDeNivel(nv) {
  if (!clave(nv.servicio)) return [];
  let lista = await modelosDe(nv.servicio);
  const sv = SERVICIOS[nv.servicio];
  if (nv.vision) lista = [...new Set([...lista.filter((m) => /\dv/i.test(m)), ...(sv.fijosVision || [])])];
  // niveles "grandes": fuera los modelos chicos o recortados (distill, 7b, 32b, mini…) y los de visión
  if (nv.grandes) lista = lista.filter((m) => !/distill|mini|nano|small|tiny|lite|vl\b|-vl-|vision|(?<![a\d])([1-9]|[1-6]\d)b\b/i.test(m));
  const out = [];
  for (const re of nv.modelos) {
    const ms = lista.filter((m) => re.test(m) && !out.includes(m)).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
    out.push(...ms);
  }
  return out.slice(0, 4);
}

// ── llamadas ──
async function llamar(servicio, modelo, sistema, texto, imagenes, espera = ESPERA_MAX_RESPUESTA) {
  const sv = SERVICIOS[servicio];
  if (sv.tipo === 'gemini') {
    const partes = [{ text: texto }, ...imagenes.map((b) => ({ inline_data: { mime_type: 'image/jpeg', data: b } }))];
    const r = await pedirJSON(`${sv.base}/models/${modelo}:generateContent`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': clave(servicio) },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: sistema }] }, contents: [{ role: 'user', parts: partes }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 60000 } }),
    });
    r.salida = (r.j?.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
    r.msg = r.j?.error?.message;
    return r;
  }
  const contenido = imagenes.length
    ? [{ type: 'text', text: texto }, ...imagenes.map((b) => ({ type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b}` } }))]
    : texto;
  const r = await pedirJSON(`${sv.base}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${clave(servicio)}`, 'X-Title': 'anim3d-gemini' },
    body: JSON.stringify({ model: modelo, temperature: 0.4, max_tokens: servicio === 'groq' || servicio === 'cerebras' ? 16000 : 24000,
      messages: [{ role: 'system', content: sistema }, { role: 'user', content: contenido }] }),
  }, espera);
  const c = r.j?.choices?.[0]?.message?.content;
  r.salida = (Array.isArray(c) ? c.map((x) => x.text || '').join('') : c || '').replace(/<think>[\s\S]*?<\/think>/g, '');
  r.msg = r.j?.error?.message || (typeof r.j?.error === 'string' ? r.j.error : r.j?.detail);
  return r;
}

function niveles(lista, extra = []) {
  let ns = lista;
  if (process.env.ORDEN_IA) {
    const orden = process.env.ORDEN_IA.split(',').map((x) => x.trim());
    ns = [...orden.map((o) => lista.find((n) => n.nombre === o)).filter(Boolean), ...lista.filter((n) => !orden.includes(n.nombre))];
  }
  const solo = [...(process.env.SOLO_IA || '').split(','), ...extra].map((x) => x.trim()).filter(Boolean);
  if (solo.length) ns = ns.filter((n) => solo.some((s) => n.nombre === s || n.servicio === s));
  return ns;
}

/**
 * Pide un texto a la mejor IA gratis disponible. imagenes = JPEG en base64 → solo se usan IA que ven imágenes.
 * solo = lista de niveles o servicios permitidos (para comparar). Devuelve { texto, modelo, segundos } o null.
 */
export async function preguntar(sistema, texto, imagenes = [], { solo = [] } = {}) {
  const lista = niveles(imagenes.length ? NIVELES_VISION : NIVELES, imagenes.length ? [] : solo);
  for (const nv of lista) {
    if (nivelesLentos.has(nv.nombre)) continue;
    for (const m of await modelosDeNivel(nv)) {
      if (nivelesLentos.has(nv.nombre)) break;
      const id = `${nv.servicio}/${m}`;
      if (agotados.has(id)) continue;
      for (let intento = 0; intento < 3; intento++) {
        const t0 = Date.now();
        // los modelos grandes gratis (NVIDIA) escriben lento: hasta 10 min para escribir el código
        const r = await llamar(nv.servicio, m, sistema, texto, imagenes, nv.lento ? 600000 : ESPERA_MAX_RESPUESTA);
        const seg = (Date.now() - t0) / 1000;
        if (r.estado === 200 && r.salida.trim()) return { texto: r.salida, modelo: id, segundos: seg };
        const msg = String(r.msg || r.texto || '').replace(/\s+/g, ' ').slice(0, 220);
        registrar(`  ${id}: no sirvió (estado ${r.estado}, ${seg.toFixed(0)} s) ${msg}`);
        if (r.estado === 429) {
          if (/per.?day|daily|PerDay|quota|insufficient|balance/i.test(msg) || intento === 2) { agotados.add(id); break; }
          const s = Math.min(Number((msg.match(/retry in ([\d.]+)s/i) || [])[1] || 20) + 2, 45);
          registrar(`  ${id}: límite por minuto, espero ${s.toFixed(0)} s`);
          await dormir(s * 1000);
          continue;
        }
        if ((r.estado >= 500 || r.estado === 0) && intento < 1) { await dormir(8000); continue; }
        if (r.estado === 200 && intento < 1) continue;     // respondió vacío: un intento más
        if (r.estado === 408) { agotados.add(id); if (nv.lento) nivelesLentos.add(nv.nombre); } // muy lenta: ese nivel no se usa más en esta corrida
        break;                                              // 400/401/403/404 u otro: siguiente modelo
      }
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
