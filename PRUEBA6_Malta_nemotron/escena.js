import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export async function crear(ctx) {
  const { THREE, renderer, ancho, alto, datos, fuente, rotulos, ayuda } = ctx;

  // ── Escena y cámara ──────────────────────────────────────────────
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, ancho / alto, 0.1, 1000000);
  camera.position.set(0, 120000, 180000);
  camera.lookAt(0, 0, 0);

  // ── Cielo físico y sol ───────────────────────────────────────────
  ayuda.cielo(scene, renderer, {
    elevacion: 42,
    azimut: 220,
    turbidez: 3,
    bruma: 0.0000015,
    tamSombra: 400000
  });

  // ── Mar Mediterráneo ─────────────────────────────────────────────
  const mar = ayuda.agua(scene, { tam: 800000, y: 0, repetir: 400 });
  mar.receiveShadow = true;

  // ── Materiales de tierra ─────────────────────────────────────────
  const matIsla = ayuda.material('tierra', { repetir: 8, relieve: 0.12 });
  const matRoca = ayuda.material('roca', { repetir: 4, relieve: 0.18 });
  const matPasto = ayuda.material('pasto', { repetir: 12, relieve: 0.08 });

  // ── Función para crear masa de tierra con forma irregular ────────
  function crearMasa(radioBase, segmentos, variacion, alturaMax, material, yBase = 0) {
    const geom = new THREE.SphereGeometry(radioBase, segmentos, segmentos / 2);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const r = Math.sqrt(x * x + y * y + z * z);
      // Ruido fractal simple (varias octavas)
      const noise = 1 + variacion * (
        Math.sin(x * 0.0008) * Math.cos(z * 0.0007) +
        Math.sin(y * 0.0009) * 0.5 +
        Math.sin(x * 0.002) * Math.cos(z * 0.0015) * 0.3 +
        Math.sin(x * 0.0003) * Math.cos(z * 0.0002) * 0.2
      );
      const factor = Math.max(0, (y + r) / (2 * r)); // más alto en el "norte" de la esfera
      const h = alturaMax * factor * noise;
      const escala = (r + h) / r;
      pos.setXYZ(i, x * escala, y * escala, z * escala);
    }
    geom.computeVertexNormals();
    const mesh = new THREE.Mesh(geom, material);
    mesh.position.y = yBase - radioBase; // base en yBase (se ajustará después con escala)
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // ── Sicilia (grande, noroeste) ───────────────────────────────────
  const sicilia = crearMasa(45000, 64, 0.35, 3500, matIsla, 0);
  sicilia.position.set(-95000, 0, 55000);
  sicilia.rotation.y = -0.4;
  sicilia.scale.set(1.3, 0.6, 1.0);
  // Ajustar para que la base quede en y=0 (agua)
  sicilia.position.y = 45000 * sicilia.scale.y;
  scene.add(sicilia);

  // ── Norte de África (costa tunecina, sur) ────────────────────────
  const africa = crearMasa(70000, 80, 0.25, 2000, matRoca, 0);
  africa.position.set(10000, 0, -160000);
  africa.rotation.y = 0.2;
  africa.scale.set(2.5, 0.4, 0.8);
  africa.position.y = 70000 * africa.scale.y;
  scene.add(africa);

  // ── Malta (pequeña, en el centro) ────────────────────────────────
  const malta = crearMasa(2700, 32, 0.45, 250, matRoca, 0);
  malta.position.set(0, 0, 0);
  malta.scale.set(1.2, 0.7, 0.8);
  malta.position.y = 2700 * malta.scale.y; // base en y=0
  scene.add(malta);

  // ── Pequeñas islas alrededor de Malta (Gozo, Comino) ─────────────
  const gozo = crearMasa(1400, 24, 0.4, 180, matRoca, 0);
  gozo.position.set(-6500, 0, 5500);
  gozo.scale.set(1.1, 0.6, 0.9);
  gozo.position.y = 1400 * gozo.scale.y;
  scene.add(gozo);

  const comino = crearMasa(500, 16, 0.3, 100, matRoca, 0);
  comino.position.set(-3000, 0, 2500);
  comino.scale.set(1.0, 0.5, 0.8);
  comino.position.y = 500 * comino.scale.y;
  scene.add(comino);

  // ── Animación de cámara ──────────────────────────────────────────
  // t=0: vista alta cenital | t=5: vista oblicua más alta y lejana para ver ambas referencias
  function camPos(t) {
    const k = ayuda.suave(ayuda.entre(t, 0, 5));
    // Interpolar entre posición inicial y final (menos agresivo)
    const x = THREE.MathUtils.lerp(0, -20000, k);
    const y = THREE.MathUtils.lerp(120000, 80000, k);
    const z = THREE.MathUtils.lerp(180000, 120000, k);
    return new THREE.Vector3(x, y, z);
  }
  function camTarget(t) {
    const k = ayuda.suave(ayuda.entre(t, 0, 5));
    // Mirar siempre a Malta (centro)
    return new THREE.Vector3(0, 0, 0);
  }

  // ── Distancias reales para rótulos ───────────────────────────────
  const DIST_SICILIA_MALTA = 90;   // km
  const DIST_MALTA_AFRICA = 290;   // km

  // Puntos para líneas de medida (en espacio mundo, ligeramente elevados)
  const ptSicilia = new THREE.Vector3(-95000, 5000, 55000);
  const ptMalta = new THREE.Vector3(0, 3000, 0);
  const ptAfrica = new THREE.Vector3(10000, 4000, -160000);

  // ── Función de cuadro ────────────────────────────────────────────
  return function cuadro(t) {
    // Cámara
    camera.position.copy(camPos(t));
    camera.lookAt(camTarget(t));

    // Render 3D
    renderer.render(scene, camera);

    // ── Rótulos 2D ────────────────────────────────────────────────
    const ctx2d = rotulos;
    ctx2d.clearRect(0, 0, ancho, alto);

    // Fundido a negro al inicio (primeros 0.35 s)
    const fundido = ayuda.fundido(t, [0], 0.35);
    if (fundido > 0) ayuda.negro(rotulos, ancho, alto, fundido);

    // Helpers para proyectar y dibujar
    function proyectar(v) { return ayuda.aPantalla(v, camera, ancho, alto); }
    function dibujarRotulo(texto, v, opts = {}) {
      const p = proyectar(v);
      if (!p.visible) return;
      const margen = 80;
      let x = Math.max(margen, Math.min(ancho - margen, p.x));
      let y = Math.max(margen, Math.min(alto - margen, p.y));
      ayuda.rotulo(rotulos, texto, x, y, {
        fuente,
        tam: opts.tam || 52,
        color: opts.color || datos.paleta.texto,
        fondo: opts.fondo || 'rgba(0,0,0,0.55)',
        alinear: opts.alinear || 'center',
        opacidad: opts.opacidad || 1
      });
    }

    // ── Aparición escalonada según palabras ───────────────────────
    // Título inicial
    if (t < 3.5) {
      const op = ayuda.suave(1 - ayuda.entre(t, 0.5, 3.0));
      if (op > 0) {
        ayuda.rotulo(rotulos, 'Central Mediterranean', ancho / 2, 100, {
          fuente, tam: 58, color: datos.paleta.texto, fondo: 'rgba(0,0,0,0.5)', alinear: 'center', opacidad: op
        });
      }
    }

    // Malta aparece al nombrarla (1.08 s) - etiqueta blanca con fondo oscuro, desplazada
    const kMalta = ayuda.entre(t, 1.08, 1.2);
    if (kMalta > 0) {
      const op = ayuda.suave(kMalta);
      // Posición desplazada arriba a la derecha de la isla
      dibujarRotulo('Malta', new THREE.Vector3(4000, 4000, 0), { tam: 64, color: datos.paleta.texto, fondo: 'rgba(0,0,0,0.7)', opacidad: op });
    }

    // Sicilia al nombrarla (3.85 s)
    const kSicilia = ayuda.entre(t, 3.85, 1.0);
    if (kSicilia > 0) {
      const op = ayuda.suave(kSicilia);
      dibujarRotulo('Sicily', new THREE.Vector3(-95000, 8000, 55000), { tam: 56, opacidad: op });
    }

    // North Africa al nombrarlo (4.67 s)
    const kAfrica = ayuda.entre(t, 4.67, 0.8);
    if (kAfrica > 0) {
      const op = ayuda.suave(kAfrica);
      dibujarRotulo('North Africa', new THREE.Vector3(10000, 6000, -160000), { tam: 56, opacidad: op });
    }

    // ── Líneas de medida (aparecen tras nombrar ambos extremos) ───
    // Sicilia ↔ Malta: visible tras "Sicily" (3.85)
    const kDistSM = ayuda.entre(t, 3.85, 1.5);
    if (kDistSM > 0) {
      const prog = ayuda.suave(kDistSM);
      const p1 = proyectar(ptSicilia);
      const p2 = proyectar(ptMalta);
      if (p1.visible && p2.visible) {
        ayuda.medida(rotulos, p1, p2, `≈ ${DIST_SICILIA_MALTA} km`, {
          fuente, color: datos.paleta.acento, tam: 44, progreso: prog
        });
      }
    }

    // Malta ↔ Africa: visible tras "North Africa" (4.67)
    const kDistMA = ayuda.entre(t, 4.67, 1.0);
    if (kDistMA > 0) {
      const prog = ayuda.suave(kDistMA);
      const p1 = proyectar(ptMalta);
      const p2 = proyectar(ptAfrica);
      if (p1.visible && p2.visible) {
        ayuda.medida(rotulos, p1, p2, `≈ ${DIST_MALTA_AFRICA} km`, {
          fuente, color: datos.paleta.acento, tam: 44, progreso: prog
        });
      }
    }
  };
}
