// Ayudas para las escenas (ctx.ayuda). Todo se genera por código: no se baja nada de internet.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

// ── tiempo ──
export const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (x) => { x = limitar(x); return x * x * (3 - 2 * x); };
export const suaveMas = (x) => { x = limitar(x); return x * x * x * (x * (x * 6 - 15) + 10); };
/** 0 antes de t0, 1 después de t0+dur, suave en el medio */
export const entre = (t, t0, dur = 1) => suave((t - t0) / Math.max(dur, 1e-6));
export const mezclar = (a, b, k) => a + (b - a) * k;
/** segundo en que la voz dice una palabra (la primera que empiece con ese texto, sin mayúsculas ni signos) */
export function segundo(datos, palabra, porDefecto = 0) {
  const lim = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const q = lim(palabra);
  for (const [t, w] of datos.palabras || []) if (lim(w).startsWith(q)) return t;
  return porDefecto;
}
/** fundido a negro entre tomas: devuelve la opacidad del negro (0..1) para los cortes dados (en segundos) */
export function fundido(t, cortes = [], dur = 0.35) {
  let k = 0;
  for (const c of cortes) k = Math.max(k, 1 - Math.min(Math.abs(t - c) / dur, 1));
  return k;
}

// ── ruido para texturas ──
function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function ruido(x, y, s, per) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const w = (v) => ((v % per) + per) % per;
  const a = hash(w(xi), w(yi), s), b = hash(w(xi + 1), w(yi), s);
  const c = hash(w(xi), w(yi + 1), s), d = hash(w(xi + 1), w(yi + 1), s);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, oct = 5, per = 8) {
  let t = 0, amp = 0.5, f = 1;
  for (let o = 0; o < oct; o++) { t += amp * ruido(x * f, y * f, s + o, per * f); amp *= 0.5; f *= 2; }
  return t;
}

const PALETAS = {
  piedra: [[128, 124, 116], [172, 166, 154]], piedra_clara: [[178, 170, 150], [214, 204, 182]],
  ladrillo: [[132, 62, 44], [170, 88, 62]], pasto: [[62, 92, 38], [104, 136, 58]], tierra: [[104, 80, 56], [140, 112, 80]],
  arena: [[190, 168, 124], [222, 202, 160]], madera: [[96, 64, 38], [140, 98, 60]], tejas: [[140, 62, 40], [176, 86, 56]],
  agua: [[20, 58, 82], [44, 96, 120]], metal: [[120, 124, 130], [170, 174, 180]], nieve: [[220, 226, 234], [248, 250, 252]],
  asfalto: [[52, 52, 54], [80, 80, 82]], roca: [[96, 90, 84], [150, 142, 130]], barro: [[78, 62, 44], [110, 90, 64]],
};

/**
 * Textura procedural lista para MeshStandardMaterial: { map, bumpMap, roughness }.
 * tipo: piedra | piedra_clara | ladrillo | pasto | tierra | arena | madera | tejas | agua | metal | nieve | asfalto | roca | barro
 * repetir: cuántas veces se repite (número o [x, y]). tam: resolución (512 por defecto).
 */
export function textura(tipo = 'piedra', { repetir = 1, tam = 512, semilla = 7 } = {}) {
  const pal = PALETAS[tipo] || PALETAS.piedra;
  const c = document.createElement('canvas'); c.width = c.height = tam;
  const b = document.createElement('canvas'); b.width = b.height = tam;
  const g = c.getContext('2d'), gb = b.getContext('2d');
  const img = g.createImageData(tam, tam), ib = gb.createImageData(tam, tam);
  const per = 8;
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const u = x / tam * per, v = y / tam * per;
    let n = fbm(u, v, semilla, 5, per), alto = n;
    if (tipo === 'ladrillo' || tipo === 'piedra' || tipo === 'piedra_clara' || tipo === 'tejas') {
      const filas = tipo === 'tejas' ? 16 : tipo === 'ladrillo' ? 16 : 8, cols = tipo === 'ladrillo' ? 8 : tipo === 'tejas' ? 12 : 5;
      const fy = y / tam * filas, fila = Math.floor(fy), desf = (fila % 2) * 0.5;
      const fx = x / tam * cols + desf, col = Math.floor(fx);
      const bx = fx - col, by = fy - fila, junta = tipo === 'tejas' ? 0.06 : 0.08;
      const enJunta = bx < junta || by < junta;
      const tono = hash(col, fila, semilla) * 0.35;
      n = enJunta ? 0.12 : n * 0.65 + tono;
      alto = enJunta ? 0 : 0.6 + n * 0.4 - (tipo === 'tejas' ? by * 0.3 : 0);
    } else if (tipo === 'madera') {
      const veta = Math.sin((x / tam * Math.PI * 2 * 6) +fbm(u, v * 3, semilla, 4, per) * 8) * 0.5 + 0.5;
      n = veta * 0.6 + n * 0.4; alto = n;
    } else if (tipo === 'pasto') {
      n = n * 0.7 + hash(x, y, semilla) * 0.3; alto = n;
    } else if (tipo === 'agua') {
      n = fbm(u * 2, v, semilla, 4, per); alto = n;          // múltiplos enteros: se repite sin costuras
    }
    const i = (y * tam + x) * 4, k = Math.min(Math.max(n, 0), 1);
    for (let ch = 0; ch < 3; ch++) img.data[i + ch] = pal[0][ch] + (pal[1][ch] - pal[0][ch]) * k;
    img.data[i + 3] = 255;
    const a = Math.min(Math.max(alto, 0), 1) * 255;
    ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = a; ib.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); gb.putImageData(ib, 0, 0);
  const rep = Array.isArray(repetir) ? repetir : [repetir, repetir];
  const hacer = (cv, color) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const rug = { agua: 0.15, metal: 0.35, nieve: 0.7, madera: 0.75 }[tipo] ?? 0.92;
  return { map: hacer(c, true), bumpMap: hacer(b, false), roughness: rug, metalness: tipo === 'metal' ? 0.8 : 0 };
}

/** Material con textura procedural (atajo): ayuda.material('ladrillo', {repetir: 4}) */
export function material(tipo, opciones = {}) {
  const t = textura(tipo, opciones);
  return new THREE.MeshStandardMaterial({ map: t.map, bumpMap: t.bumpMap, bumpScale: opciones.relieve ?? 1.5,
    roughness: t.roughness, metalness: t.metalness, ...(opciones.extra || {}) });
}

/**
 * Cielo físico + sol + luz ambiente del cielo. Devuelve { sky, sol, hemi, direccionSol }.
 * elevacion y azimut en grados (elevacion 35 = media mañana; 5 = atardecer).
 */
export function cielo(scene, renderer, { elevacion = 35, azimut = 140, turbidez = 6, rayleigh = 1.6, intensidadSol = 3.2,
  bruma = 0.0, colorBruma = 0xbfd1e5, tamSombra = 400, resSombra = 2048 } = {}) {
  const sky = new Sky(); sky.scale.setScalar(450000); scene.add(sky);
  const u = sky.material.uniforms;
  u.turbidity.value = turbidez; u.rayleigh.value = rayleigh; u.mieCoefficient.value = 0.005; u.mieDirectionalG.value = 0.8;
  const fi = THREE.MathUtils.degToRad(90 - elevacion), th = THREE.MathUtils.degToRad(azimut);
  const dir = new THREE.Vector3().setFromSphericalCoords(1, fi, th);
  u.sunPosition.value.copy(dir);
  const pm = new THREE.PMREMGenerator(renderer);
  const escenaCielo = new THREE.Scene(); const sky2 = new Sky(); sky2.scale.setScalar(450000);
  sky2.material.uniforms.sunPosition.value.copy(dir); escenaCielo.add(sky2);
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) sky2.material.uniforms[k].value = u[k].value;
  scene.environment = pm.fromScene(escenaCielo).texture;
  const sol = new THREE.DirectionalLight(0xfff1dd, intensidadSol);
  sol.position.copy(dir).multiplyScalar(tamSombra);
  sol.castShadow = true; sol.shadow.mapSize.set(resSombra, resSombra);
  const c = sol.shadow.camera; c.left = c.bottom = -tamSombra / 2; c.right = c.top = tamSombra / 2; c.near = 1; c.far = tamSombra * 3;
  sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.02;
  scene.add(sol); scene.add(sol.target);
  const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x6b5a45, 0.35); scene.add(hemi);
  if (bruma > 0) scene.fog = new THREE.FogExp2(colorBruma, bruma);
  return { sky, sol, hemi, direccionSol: dir };
}

/** Agua simple (plano grande con textura de agua y brillo). */
export function agua(scene, { tam = 20000, y = 0, repetir = 400 } = {}) {
  const m = material('agua', { repetir, relieve: 0.6, extra: { transparent: false } });
  m.roughness = 0.32; m.metalness = 0.0; m.envMapIntensity = 0.55;   // sin el manchón blanco del sol reflejado
  const p = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), m);
  p.rotation.x = -Math.PI / 2; p.position.y = y; p.receiveShadow = true; scene.add(p);
  return p;
}

/** Terreno con relieve suave (ondas de ruido). alto = metros de relieve máximo. */
export function terreno(scene, { tam = 2000, seg = 200, alto = 6, tipo = 'pasto', repetir = 120, semilla = 3 } = {}) {
  const geo = new THREE.PlaneGeometry(tam, tam, seg, seg);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, (fbm(x / tam * 6 + 10, y / tam * 6 + 10, semilla, 4, 64) - 0.5) * 2 * alto);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material(tipo, { repetir }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
  return m;
}

// ── rótulos (en ctx.rotulos, el canvas 2D que va encima del 3D) ──
/** punto 3D → píxeles en pantalla ({x, y, visible}) */
export function aPantalla(v, camara, ancho, alto) {
  const p = v.clone().project(camara);
  return { x: (p.x * 0.5 + 0.5) * ancho, y: (-p.y * 0.5 + 0.5) * alto, visible: p.z > -1 && p.z < 1 };
}
/**
 * Rótulo con fondo para que siempre contraste. opacidad 0..1 (para que aparezca de a poco).
 * tam = alto de letra en píxeles (en 1080p: 44 a 72 queda bien). alinear: 'center' | 'left' | 'right'.
 */
export function rotulo(g, texto, x, y, { fuente = 'sans-serif', tam = 56, color = '#ffffff', fondo = 'rgba(0,0,0,0.55)',
  opacidad = 1, alinear = 'center', margen = 0.35 } = {}) {
  if (opacidad <= 0.001 || !texto) return;
  g.save(); g.globalAlpha = Math.min(opacidad, 1);
  g.font = `${Math.round(tam)}px "${fuente}", sans-serif`; g.textBaseline = 'middle'; g.textAlign = alinear;
  const w = g.measureText(texto).width, pad = tam * margen;
  let x0 = alinear === 'center' ? x - w / 2 : alinear === 'right' ? x - w : x;
  // nunca cortado por el borde: si no entra, se corre hacia adentro (60 px de margen)
  const W = g.canvas.width, H = g.canvas.height, m = 60;
  const corr = Math.max(m + pad - x0, 0) - Math.max(x0 + w + pad - (W - m), 0);
  x0 += corr; x += corr;
  y = Math.min(Math.max(y, m + tam * 0.62 + pad), H - m - tam * 0.62 - pad);
  if (fondo) { g.fillStyle = fondo; redondeado(g, x0 - pad, y - tam * 0.62 - pad * 0.4, w + pad * 2, tam * 1.24 + pad * 0.8, tam * 0.18); g.fill(); }
  g.fillStyle = color; g.fillText(texto, x, y + tam * 0.04);
  g.restore();
}
function redondeado(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
/** línea de medida entre dos puntos de pantalla, con topes y el texto en el medio. progreso 0..1 la va dibujando. */
export function medida(g, a, b, texto, { fuente = 'sans-serif', color = '#ffffff', tam = 48, grosor = 5, progreso = 1,
  fondo = 'rgba(0,0,0,0.55)' } = {}) {
  if (progreso <= 0) return;
  const bx = a.x + (b.x - a.x) * Math.min(progreso, 1), by = a.y + (b.y - a.y) * Math.min(progreso, 1);
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L * tam * 0.35, ny = dx / L * tam * 0.35;
  g.save(); g.strokeStyle = color; g.lineWidth = grosor; g.lineCap = 'round';
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6;
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(bx, by);
  g.moveTo(a.x - nx, a.y - ny); g.lineTo(a.x + nx, a.y + ny);
  if (progreso >= 1) { g.moveTo(b.x - nx, b.y - ny); g.lineTo(b.x + nx, b.y + ny); }
  g.stroke(); g.restore();
  if (progreso >= 0.6) rotulo(g, texto, (a.x + b.x) / 2, (a.y + b.y) / 2, { fuente, tam, color, fondo, opacidad: (progreso - 0.6) / 0.4 });
}
/** negro encima de todo (para fundidos entre tomas). */
export function negro(g, ancho, alto, opacidad) {
  if (opacidad <= 0) return;
  g.save(); g.globalAlpha = Math.min(opacidad, 1); g.fillStyle = '#000'; g.fillRect(0, 0, ancho, alto); g.restore();
}
