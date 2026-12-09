// Hace UNA animación 3D de la cola: la IA gratis escribe escena.js, acá se prueba, se revisa mirando cuadros,
// se corrige (pocas vueltas) y se renderiza el video completo. Uso: node trabajador/hacer.mjs <carpeta>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preguntar, extraerCodigo, extraerJSON, alRegistrar } from './ia.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..');
const nombre = process.argv[2];
if (!nombre) { console.error('Falta la carpeta'); process.exit(2); }
const DIR = path.resolve(RAIZ, nombre);
if (!DIR.startsWith(RAIZ + path.sep) || !fs.existsSync(path.join(DIR, 'pedido.json'))) {
  console.error('Carpeta inválida: ' + nombre); process.exit(2);
}

const VUELTAS_MAX = 6;          // versiones del código como máximo (errores técnicos + correcciones por lo que se ve)
const REVISIONES_MAX = 1;       // vueltas de corrección por lo que se ve en los cuadros (más vueltas casi no mejoraban)
const MIN_RENDER_MAX = 80;      // si el render completo estimado pasa de esto, se pide simplificar

const datos = JSON.parse(fs.readFileSync(path.join(DIR, 'pedido.json'), 'utf8').replace(/^﻿/, ''));
const pedidoMd = fs.existsSync(path.join(DIR, 'pedido.md')) ? fs.readFileSync(path.join(DIR, 'pedido.md'), 'utf8') : '';
const REGLAS = fs.readFileSync(path.join(AQUI, 'REGLAS.md'), 'utf8');
const fuente = fs.readdirSync(DIR).find((f) => /^fuente\.(ttf|otf|woff2?)$/i.test(f)) || '';
const ANCHO = datos.ancho || 1920, ALTO = datos.alto || 1080, FPS = datos.fps || 30, DUR = Number(datos.duracion);
const N = Math.round(DUR * FPS);
// para_claude.txt = el código lo escribe Claude en la nube (a ciegas): acá solo se arreglan errores técnicos (sin
// tocar el diseño) y la revisión visual queda anotada en registro.txt, sin corregir nada.
const DE_CLAUDE = fs.existsSync(path.join(DIR, 'para_claude.txt'));
const registro = [];
const log = (s) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${s}`; console.log(l); registro.push(l); };
const guardarRegistro = () => fs.writeFileSync(path.join(DIR, 'registro.txt'), registro.join('\n') + '\n');
alRegistrar(log);
// ia.txt en la carpeta = usar solo esas IA para escribir (para comparar), ej. "nvidia" o "zhipu,cerebras"
const SOLO = fs.existsSync(path.join(DIR, 'ia.txt'))
  ? fs.readFileSync(path.join(DIR, 'ia.txt'), 'utf8').split(/[,\s]+/).filter(Boolean) : [];
const fallar = (causa) => {
  log('ERROR: ' + causa);
  fs.writeFileSync(path.join(DIR, 'error.txt'), causa.trim().slice(0, 1500) + '\n');
  guardarRegistro();
  process.exit(0);
};

// ── servidor local: la página, three.js, las ayudas y la carpeta del pedido ──
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const RUTAS = [['/three/', path.join(AQUI, 'node_modules', 'three')], ['/trabajador/', AQUI], ['/pedido/', DIR]];
const servidor = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let archivo = url === '/' ? path.join(AQUI, 'pagina.html') : null;
  for (const [pre, base] of RUTAS) {
    if (!archivo && url.startsWith(pre)) {
      const f = path.resolve(base, '.' + url.slice(pre.length - 1));
      if (f.startsWith(base)) archivo = f;
    }
  }
  if (!archivo || !fs.existsSync(archivo) || !fs.statSync(archivo).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TIPOS[path.extname(archivo).toLowerCase()] || 'application/octet-stream',
    'cache-control': 'no-store' });
  fs.createReadStream(archivo).pipe(res);
});
await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
const URL_PAGINA = `http://127.0.0.1:${servidor.address().port}/`;

const navegador = await chromium.launch({
  ...(process.env.NAVEGADOR_CANAL ? { channel: process.env.NAVEGADOR_CANAL } : {}),   // prueba local: msedge
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'],
});

const conTiempo = (p, ms, que) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`${que}: tardó más de ${ms / 1000} s`)), ms))]);

/** Abre la página con el escena.js actual. Devuelve { page, errores } (errores = lista que se va llenando). */
async function abrir() {
  const page = await navegador.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(`Excepción: ${e.message}`.slice(0, 600)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errores.push(`console.error: ${m.text()}`.slice(0, 600)); });
  page.on('requestfailed', (r) => errores.push(`No se pudo cargar ${r.url()}`));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errores.push(`No existe ${new URL(r.url()).pathname} (${r.status()})`); });
  await page.goto(URL_PAGINA);
  try {
    await conTiempo(page.evaluate(([a, b, f]) => window.__iniciar(a, b, f), [ANCHO, ALTO, fuente]), 180000, 'crear(ctx)');
  } catch (e) {
    errores.push(`Al ejecutar crear(ctx): ${e.message.split('\n')[0]}`.slice(0, 600));
  }
  return { page, errores };
}

async function cuadro(page, t, calidad, anchoSalida) {
  return conTiempo(page.evaluate(([t, c, a]) => window.__cuadro(t, c, a), [t, calidad, anchoSalida]), 120000, `cuadro t=${t.toFixed(2)}`);
}

/** Momentos a mirar: principio, varios en el medio (cerca de palabras con mayúscula o números) y final. */
function momentos() {
  const ts = new Set([0.3, DUR * 0.25, DUR * 0.5, DUR * 0.75, Math.max(DUR - 0.4, 0)]);
  for (const [t, w] of datos.palabras || []) if (/\d|^[A-ZÁÉÍÓÚÑ]/.test(w) && t > 0.5 && t < DUR - 0.5) ts.add(t + 0.8);
  const lista = [...ts].map((t) => Math.min(Math.max(t, 0), DUR - 1 / FPS)).sort((a, b) => a - b);
  const out = [];
  for (const t of lista) if (!out.length || t - out[out.length - 1] > DUR / 10) out.push(t);
  return out.slice(0, 7);
}

/** Prueba técnica + cuadros de revisión. */
async function probar() {
  const { page, errores } = await abrir();
  const imgs = [], problemas = [];
  let segPorCuadro = 0;
  if (!errores.length) {
    for (const t of momentos()) {
      const t0 = Date.now();
      try {
        const r = await cuadro(page, t, 0.85, 1280);
        segPorCuadro = Math.max(segPorCuadro, (Date.now() - t0) / 1000);
        imgs.push({ t, b64: r.img.split(',')[1] });
        if (r.desvio < 3) problemas.push(`En t=${t.toFixed(1)} s el cuadro está vacío o de un solo color (todo ${r.media < 20 ? 'negro' : 'liso'}).`);
      } catch (e) {
        errores.push(`Al dibujar el cuadro t=${t.toFixed(2)}: ${e.message.split('\n')[0]}`.slice(0, 600));
        break;
      }
    }
  }
  await page.close();
  const estimado = segPorCuadro * N / 60;
  if (!errores.length && estimado > MIN_RENDER_MAX) {
    problemas.push(`Es demasiado pesada para renderizar por CPU: ${segPorCuadro.toFixed(1)} s por cuadro (~${estimado.toFixed(0)} min en total). Simplificá: menos geometría (InstancedMesh), menos sombras, texturas más chicas.`);
  }
  return { errores: [...new Set(errores)].slice(0, 8), problemas, imgs, segPorCuadro };
}

const SISTEMA_REVISAR = `Sos el revisor de calidad de animaciones 3D de un documental de YouTube.
Te paso el pedido (qué tiene que mostrar y lo que dice la voz con sus segundos) y cuadros de la animación, cada uno con su segundo.
Marcá SOLO problemas importantes que se vean: lo principal chico, tapado, fuera de cuadro o mal iluminado; escena vacía, negra, quemada o sin contexto;
piezas flotando o atravesadas; escala claramente falsa; rótulos encimados, cortados, ilegibles o que no corresponden; que no se muestre lo que pide el pedido.
No marques detalles de gusto. Respondé SOLO este JSON: {"ok": true|false, "problemas": ["<qué se ve mal, en qué segundo y cómo arreglarlo>", ...]}`;

function textoPedido() {
  return `PEDIDO (pedido.md):\n${pedidoMd}\n\nDATOS (pedido.json):\n${JSON.stringify({ ...datos, tramo: undefined }, null, 1)}`;
}

async function escribirPrimera() {
  const r = await preguntar(REGLAS, `${textoPedido()}\n\nEscribí escena.js.`, [], { solo: SOLO });
  if (!r) return null;
  log(`Código escrito por ${r.modelo} (${r.segundos.toFixed(0)} s)`);
  return extraerCodigo(r.texto);
}

// La corrección la escribe la mejor IA de código (no hace falta que vea: el revisor ya describió lo que se ve mal).
async function corregir(codigo, problemas) {
  const texto = `${textoPedido()}\n\nCÓDIGO ACTUAL de escena.js:\n\`\`\`javascript\n${codigo}\`\`\`\n\n` +
    `PROBLEMAS A CORREGIR:\n${problemas.map((p) => '- ' + p).join('\n')}\n\n` +
    (DE_CLAUDE ? 'Este código lo escribió otro modelo con mucho cuidado: corregí SOLO esos errores técnicos, con el cambio ' +
      'mínimo, sin cambiar la escena, la cámara, los tiempos ni los rótulos. ' : 'Corregí esos problemas sin romper lo que está bien. ') +
    'Devolvé el archivo escena.js COMPLETO.';
  const r = await preguntar(REGLAS, texto, [], { solo: SOLO });
  if (!r) return null;
  log(`Corrección escrita por ${r.modelo} (${r.segundos.toFixed(0)} s)`);
  return extraerCodigo(r.texto);
}

async function revisar(imgs) {
  const texto = `${textoPedido()}\n\nCuadros adjuntos, en orden: ${imgs.map((i) => i.t.toFixed(1) + ' s').join(', ')}.`;
  const r = await preguntar(SISTEMA_REVISAR, texto, imgs.map((i) => i.b64));
  if (!r) { log('Revisión visual: ninguna IA con visión disponible; se acepta lo técnico'); return { ok: true, problemas: [] }; }
  const j = extraerJSON(r.texto) || { ok: true, problemas: [] };
  log(`Revisión visual (${r.modelo}): ${j.ok ? 'bien' : 'problemas: ' + (j.problemas || []).join(' | ')}`);
  return { ok: !!j.ok || !(j.problemas || []).length, problemas: (j.problemas || []).slice(0, 8) };
}

async function renderCompleto() {
  const salida = path.join(DIR, 'render.mp4');
  const tmp = path.join(DIR, 'render_tmp.mp4');
  const { page, errores } = await abrir();
  if (errores.length) throw new Error(errores.join(' | '));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg',
    '-i', '-', '-frames:v', String(N), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-r', String(FPS), '-an', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const terminado = new Promise((res, rej) => ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg salió con ' + c)))));
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const r = await cuadro(page, i / FPS, 0.93, 0);
    const buf = Buffer.from(r.img.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise((res) => ff.stdin.once('drain', res));
    if (i % 60 === 0) log(`render ${i}/${N} cuadros (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  ff.stdin.end();
  await terminado;
  await page.close();
  if (errores.length) throw new Error(errores.join(' | '));
  const d = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tmp]).toString());
  if (!(Math.abs(d - N / FPS) <= 1.5 / FPS)) throw new Error(`el video dura ${d} s y tenía que durar ${(N / FPS).toFixed(3)} s`);
  fs.renameSync(tmp, salida);
  log(`Render completo: ${N} cuadros en ${((Date.now() - t0) / 60000).toFixed(1)} min (${d.toFixed(3)} s de video)`);
}

// ── ciclo ──
try {
  log(`Animación ${nombre}: ${DUR.toFixed(2)} s, ${N} cuadros${DE_CLAUDE ? ' (código de Claude)' : ''}`);
  let codigo = fs.existsSync(path.join(DIR, 'escena.js')) ? fs.readFileSync(path.join(DIR, 'escena.js'), 'utf8') : null;
  if (!codigo && DE_CLAUDE) {        // todavía no lo escribió Claude: nada que hacer (no es un error)
    log('Falta el escena.js de Claude: se renderiza cuando lo suba');
    await navegador.close(); servidor.close(); process.exit(0);
  }
  if (codigo) log('Ya había un escena.js: se parte de ese');
  else codigo = await escribirPrimera();
  if (!codigo) fallar('Ninguna IA gratis respondió (todas sin cupo o sin clave). Ver registro.txt.');
  let revisiones = 0, ultimoBueno = null;
  for (let vuelta = 1; vuelta <= VUELTAS_MAX; vuelta++) {
    fs.writeFileSync(path.join(DIR, 'escena.js'), codigo);
    const p = await probar();
    log(`Vuelta ${vuelta}: ${p.errores.length} errores, ${p.problemas.length} problemas técnicos, ${p.segPorCuadro.toFixed(2)} s/cuadro`);
    for (const x of [...p.errores, ...p.problemas]) log('  · ' + x);
    let problemas = [];
    if (p.errores.length || p.problemas.length) {
      problemas = [...p.errores, ...p.problemas];
    } else {
      ultimoBueno = codigo;
      if (revisiones >= REVISIONES_MAX) break;
      const rv = await revisar(p.imgs);
      if (DE_CLAUDE) {                 // la de Claude no se rediseña: lo que vio el revisor queda en el registro
        if (!rv.ok) log('Código de Claude: no se corrige por lo visual (queda anotado arriba para el informe)');
        break;
      }
      if (rv.ok) break;
      revisiones++;
      problemas = rv.problemas;
    }
    if (vuelta === VUELTAS_MAX) break;
    const nuevo = await corregir(codigo, problemas);
    if (!nuevo) { log('Ninguna IA respondió para corregir: se sigue con lo que hay'); break; }
    codigo = nuevo;
  }
  if (!ultimoBueno) fallar('Después de varias vueltas el código sigue sin correr bien. Últimos errores en registro.txt.');
  fs.writeFileSync(path.join(DIR, 'escena.js'), ultimoBueno);
  await renderCompleto();
  fs.writeFileSync(path.join(DIR, 'listo.txt'), new Date().toISOString() + '\n');
  log('Lista');
  guardarRegistro();
} catch (e) {
  fallar(`Falló el trabajador: ${e.message}`);
} finally {
  await navegador.close().catch(() => {});
  servidor.close();
}
process.exit(0);
