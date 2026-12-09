import {
  PerspectiveCamera,
  Scene,
  Vector3,
  Color,
  LineBasicMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  Line,
  SphereGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export async function crear(ctx) {
  const {
    THREE,
    renderer,
    ancho,
    alto,
    datos,
    fuente,
    rotulos,
    ayuda,
  } = ctx;

  // -----------------------------------------------------------------
  // ESCENA Y CÁMARA
  // -----------------------------------------------------------------
  const scene = new Scene();
  const camera = new PerspectiveCamera(45, ancho / alto, 1, 1_000_000);
  const camInicio = new Vector3(0, 4000, 4000);
  const camFin = new Vector3(0, 800, 800);
  camera.position.copy(camInicio);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();

  // -----------------------------------------------------------------
  // CIELO Y LUZ
  // -----------------------------------------------------------------
  ayuda.cielo(scene, renderer, {
    elevacion: 45,
    azimut: 30,
    turbidez: 2,
    bruma: 0.2,
    tamSombra: 5000,
  });

  // -----------------------------------------------------------------
  // AGUA (mar Mediterráneo)
  // -----------------------------------------------------------------
  ayuda.agua(scene, { tam: 8000, y: 0, repetir: 20 });

  // -----------------------------------------------------------------
  // TERRENOS (Sicilia y Norte de África)
  // -----------------------------------------------------------------
  // Sicilia (arriba‑izquierda)
  const sicilia = ayuda.terreno(scene, {
    tam: 2000,
    alto: 0,
    tipo: 'pasto',
    repetir: 8,
  });
  sicilia.position.set(-1500, 0, -1500);
  sicilia.rotation.x = -Math.PI / 2; // plano horizontal

  // Norte de África (arriba‑derecha)
  const africa = ayuda.terreno(scene, {
    tam: 2000,
    alto: 0,
    tipo: 'arena',
    repetir: 8,
  });
  africa.position.set(1500, 0, -1500);
  africa.rotation.x = -Math.PI / 2;

  // -----------------------------------------------------------------
  // MALTA (pequeña isla/roca)
  // -----------------------------------------------------------------
  const maltaGeom = new SphereGeometry(30, 16, 12);
  const maltaMat = ayuda.material('piedra', { repetir: 2 });
  const malta = new THREE.Mesh(maltaGeom, maltaMat);
  const maltaPos = new Vector3(0, 30, -500);
  malta.position.copy(maltaPos);
  scene.add(malta);

  // -----------------------------------------------------------------
  // LÍNEAS DE DISTANCIA (Malta‑Sicilia y Malta‑África)
  // -----------------------------------------------------------------
  const lineMat = new LineBasicMaterial({
    color: new Color(datos.paleta.acento),
    linewidth: 2,
  });

  const lineGeo1 = new BufferGeometry();
  lineGeo1.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        maltaPos.x,
        maltaPos.y,
        maltaPos.z,
        sicilia.position.x,
        0,
        sicilia.position.z,
      ],
      3
    )
  );
  const lineSicilia = new Line(lineGeo1, lineMat);
  scene.add(lineSicilia);

  const lineGeo2 = new BufferGeometry();
  lineGeo2.setAttribute(
    'position',
    new Float32BufferAttribute(
      [
        maltaPos.x,
        maltaPos.y,
        maltaPos.z,
        africa.position.x,
        0,
        africa.position.z,
      ],
      3
    )
  );
  const lineAfrica = new Line(lineGeo2, lineMat);
  scene.add(lineAfrica);

  // -----------------------------------------------------------------
  // TIEMPOS DE PALABRAS CLAVE
  // -----------------------------------------------------------------
  const tMalta = ayuda.segundo(datos, 'Malta', 0);
  const tSicily = ayuda.segundo(datos, 'Sicily', 0);
  const tNorth = ayuda.segundo(datos, 'North', 0);
  const tGap = ayuda.segundo(datos, 'gap', 0);

  // -----------------------------------------------------------------
  // FUNCIÓN DE RENDER POR CUADRO
  // -----------------------------------------------------------------
  return function cuadro(t) {
    // ---------- cámara (vuelo suave) ----------
    const prog = ayuda.entre(t, 0, datos.duracion); // 0 → 1
    camera.position.lerpVectors(camInicio, camFin, ayuda.suave(prog));
    camera.lookAt(maltaPos);
    camera.updateMatrixWorld();

    // ---------- render ----------
    renderer.render(scene, camera);

    // ---------- rótulos ----------
    // Malta
    if (t >= tMalta && t < tMalta + 1.5) {
      const scr = ayuda.aPantalla(maltaPos, camera, ancho, alto);
      if (scr.visible) {
        ayuda.rotulo(rotulos, 'Malta', scr.x, scr.y, {
          fuente,
          tam: 56,
          color: datos.paleta.texto,
          fondo: '#00000080',
          alinear: 'center',
        });
      }
    }

    // Sicilia
    if (t >= tSicily && t < tSicily + 1.5) {
      const sicPos = new Vector3(sicilia.position.x, 0, sicilia.position.z);
      const scr = ayuda.aPantalla(sicPos, camera, ancho, alto);
      if (scr.visible) {
        ayuda.rotulo(rotulos, 'Sicily', scr.x, scr.y, {
          fuente,
          tam: 56,
          color: datos.paleta.texto,
          fondo: '#00000080',
          alinear: 'center',
        });
      }
    }

    // Norte de África
    if (t >= tNorth && t < tNorth + 1.5) {
      const afrPos = new Vector3(africa.position.x, 0, africa.position.z);
      const scr = ayuda.aPantalla(afrPos, camera, ancho, alto);
      if (scr.visible) {
        ayuda.rotulo(rotulos, 'North Africa', scr.x, scr.y, {
          fuente,
          tam: 56,
          color: datos.paleta.texto,
          fondo: '#00000080',
          alinear: 'center',
        });
      }
    }

    // Medidas (≈ km) – aparecen después de la palabra "gap"
    if (t >= tGap + 0.3 && t < tGap + 2.5) {
      const progMed = ayuda.entre(t, tGap + 0.3, tGap + 2.5);
      // Malta‑Sicilia
      ayuda.medida(
        rotulos,
        maltaPos,
        new Vector3(sicilia.position.x, 0, sicilia.position.z),
        '≈ 300 km',
        {
          fuente,
          color: datos.paleta.acento,
          tam: 48,
          progreso: ayuda.suave(progMed),
        }
      );
      // Malta‑África
      ayuda.medida(
        rotulos,
        maltaPos,
        new Vector3(africa.position.x, 0, africa.position.z),
        '≈ 150 km',
        {
          fuente,
          color: datos.paleta.acento,
          tam: 48,
          progreso: ayuda.suave(progMed),
        }
      );
    }

    // ---------- fundido (si hubiera cortes) ----------
    const opacidadNegro = ayuda.fundido(t, [], 0.35);
    if (opacidadNegro > 0) {
      ayuda.negro(rotulos, ancho, alto, opacidadNegro);
    }
  };
}
