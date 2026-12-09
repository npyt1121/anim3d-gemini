import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export async function crear(ctx) {
  const { THREE, renderer, ancho, alto, datos, fuente, rotulos, ayuda } = ctx;

  // -------------------------------------------------------------------------
  // Escena y cámara
  // -------------------------------------------------------------------------
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    45,
    ancho / alto,
    1,
    1_000_000
  );

  // -------------------------------------------------------------------------
  // Cielo y luz (siempre usar ayuda.cielo para exteriores)
  // -------------------------------------------------------------------------
  ayuda.cielo(scene, renderer, {
    elevacion: 45,
    azimut: 0,
    turbidez: 2,
    bruma: 0.2,
    tamSombra: 5000,
  });

  // -------------------------------------------------------------------------
  // Agua (mar Mediterráneo)
  // -------------------------------------------------------------------------
  ayuda.agua(scene, {
    tam: 20000,
    y: -1,
    repetir: 10,
  });

  // -------------------------------------------------------------------------
  // Terreno base (arena bajo el agua, evita fondo negro)
  // -------------------------------------------------------------------------
  ayuda.terreno(scene, {
    tam: 20000,
    alto: 2,
    tipo: 'arena',
    repetir: 20,
  });

  // -------------------------------------------------------------------------
  // Materiales
  // -------------------------------------------------------------------------
  const matPasto = ayuda.material('pasto', { repetir: 8 });
  const matRoca = ayuda.material('roca', { repetir: 4 });
  const matArena = ayuda.material('arena', { repetir: 6 });

  // -------------------------------------------------------------------------
  // Sicilia (gran isla)
  // -------------------------------------------------------------------------
  const sicilia = ayuda.terreno(scene, {
    tam: 8000,
    alto: 200,
    tipo: 'pasto',
    repetir: 8,
  });
  sicilia.position.set(-2500, 0, 0);
  sicilia.castShadow = true;
  sicilia.receiveShadow = true;

  // -------------------------------------------------------------------------
  // Malta (pequeña roca)
  // -------------------------------------------------------------------------
  const malta = ayuda.terreno(scene, {
    tam: 1200,
    alto: 50,
    tipo: 'roca',
    repetir: 4,
  });
  malta.position.set(0, 0, 0);
  malta.castShadow = true;
  malta.receiveShadow = true;

  // -------------------------------------------------------------------------
  // Norte de África (extremo este)
  // -------------------------------------------------------------------------
  const norte = ayuda.terreno(scene, {
    tam: 8000,
    alto: 200,
    tipo: 'arena',
    repetir: 6,
  });
  norte.position.set(2500, 0, 0);
  norte.castShadow = true;
  norte.receiveShadow = true;

  // -------------------------------------------------------------------------
  // Posiciones de cámara (inicio alejado → final cercano a Malta)
  // -------------------------------------------------------------------------
  const camInicio = new THREE.Vector3(-3000, 1800, 4000);
  const camFin = new THREE.Vector3(0, 300, 800);
  const objetivo = new THREE.Vector3(0, 0, 0); // siempre mira al centro

  // -------------------------------------------------------------------------
  // Función que se ejecuta cada cuadro
  // -------------------------------------------------------------------------
  return function cuadro(t) {
    // -------------------------------------------------
    // 1️⃣ Cámara (interpolación suave)
    // -------------------------------------------------
    const prog = ayuda.entre(t, 0, datos.duracion); // 0 → 1
    camera.position.lerpVectors(camInicio, camFin, prog);
    camera.lookAt(objetivo);

    // -------------------------------------------------
    // 2️⃣ Render 3D
    // -------------------------------------------------
    renderer.render(scene, camera);

    // -------------------------------------------------
    // 3️⃣ Rótulos (solo cuando la voz los menciona)
    // -------------------------------------------------
    // ---- Malta -------------------------------------------------
    const tMalta = ayuda.segundo(datos, 'Malta', 1.08);
    if (t >= tMalta && t < tMalta + 1.5) {
      const scr = ayuda.aPantalla(new THREE.Vector3(0, 80, 0), camera, ancho, alto);
      if (scr.visible) {
        ayuda.rotulo(rotulos, 'Malta', scr.x, scr.y, {
          fuente,
          tam: 60,
          color: datos.paleta.texto,
          fondo: '#00000080',
          opacidad: 0.7,
          alinear: 'center',
        });
      }
    }

    // ---- Sicilia ------------------------------------------------
    const tSicily = ayuda.segundo(datos, 'Sicily', 3.85);
    if (t >= tSicily && t < tSicily + 1.5) {
      const scr = ayuda.aPantalla(new THREE.Vector3(-2500, 120, 0), camera, ancho, alto);
      if (scr.visible) {
        ayuda.rotulo(rotulos, 'Sicily', scr.x, scr.y, {
          fuente,
          tam: 60,
          color: datos.paleta.texto,
          fondo: '#00000080',
          opacidad: 0.7,
          alinear: 'center',
        });
      }
    }

    // ---- Norte de África -----------------------------------------
    const tNorth = ayuda.segundo(datos, 'North', 4.67);
    if (t >= tNorth && t < tNorth + 1.5) {
      const scr = ayuda.aPantalla(new THREE.Vector3(2500, 120, 0), camera, ancho, alto);
      if (scr.visible) {
        ayuda.rotulo(rotulos, 'North Africa', scr.x, scr.y, {
          fuente,
          tam: 56,
          color: datos.paleta.texto,
          fondo: '#00000080',
          opacidad: 0.7,
          alinear: 'center',
        });
      }
    }

    // ---- Medida distancia Sicilia ↔ Malta -------------------------
    const tDist = ayuda.segundo(datos, 'gap', 2.61); // cuando se menciona "gap"
    if (t >= tDist && t < tDist + 2) {
      const pA = new THREE.Vector3(-2500, 0, 0);
      const pB = new THREE.Vector3(0, 0, 0);
      // línea de medida
      ayuda.medida(rotulos, pA, pB, '≈ 300 km', {
        fuente,
        color: datos.paleta.acento,
        tam: 48,
        progreso: 1,
      });
      // rótulo adicional (evita borde)
      const medio = new THREE.Vector3(-1250, 30, 0);
      const scr = ayuda.aPantalla(medio, camera, ancho, alto);
      if (scr.visible) {
        ayuda.rotulo(rotulos, '≈ 300 km', scr.x, scr.y, {
          fuente,
          tam: 48,
          color: datos.paleta.acento,
          fondo: '#00000080',
          opacidad: 0.7,
          alinear: 'center',
        });
      }
    }

    // -------------------------------------------------
    // 4️⃣ Fundido negro (opcional)
    // -------------------------------------------------
    ayuda.negro(rotulos, ancho, alto, ayuda.fundido(t, [], 0.35));
  };
}
