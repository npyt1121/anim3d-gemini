export async function crear(ctx) {
  const { THREE, renderer, ancho, alto, datos, fuente, rotulos, ayuda } = ctx;
  const { duracion, palabras, paleta } = datos;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(30, ancho / alto, 100, 3000000);

  ayuda.cielo(scene, renderer, {
    elevacion: 35,
    azimut: 210,
    turbidez: 3,
    bruma: 0.12,
    tamSombra: 600000
  });

  ayuda.agua(scene, { tam: 1200000, y: 0, repetir: 2500 });

  const tierraMat = ayuda.material('tierra', { repetir: 80, relieve: 0.5 });
  const pastoMat = ayuda.material('pasto', { repetir: 60, relieve: 0.4 });
  const rocaMat = ayuda.material('roca', { repetir: 40, relieve: 0.7 });
  const arenaMat = ayuda.material('arena', { repetir: 50, relieve: 0.2 });

  function crearIsla(radio, altura, segmentos, matLado, matCima, pos, aplanamiento = 0.3) {
    const geo = new THREE.CylinderGeometry(radio * aplanamiento, radio, altura, segmentos, 4, true);
    geo.translate(0, altura / 2, 0);
    const mesh = new THREE.Mesh(geo, matLado);
    mesh.position.copy(pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (matCima) {
      const cimaGeo = new THREE.CylinderGeometry(radio * 0.35, radio * aplanamiento * 0.9, altura * 0.25, segmentos, 2, true);
      cimaGeo.translate(0, altura * 0.875, 0);
      const cima = new THREE.Mesh(cimaGeo, matCima);
      cima.position.copy(pos);
      cima.castShadow = true;
      cima.receiveShadow = true;
      scene.add(cima);
    }
    return mesh;
  }

  const sicily = crearIsla(85000, 5500, 48, tierraMat, pastoMat, new THREE.Vector3(-110000, 0, 110000));
  const malta = crearIsla(8000, 1200, 24, rocaMat, arenaMat, new THREE.Vector3(0, 0, 0), 0.4);
  const africa = crearIsla(180000, 4000, 64, tierraMat, pastoMat, new THREE.Vector3(80000, 0, -350000));

  const wordTimes = {};
  palabras.forEach(([t, w]) => { wordTimes[w] = t; });

  const posIni = new THREE.Vector3(-300000, 600000, 250000);
  const targetIni = new THREE.Vector3(-10000, 0, -50000);
  const posMed = new THREE.Vector3(-80000, 180000, 60000);
  const targetMed = new THREE.Vector3(-5000, 0, 20000);
  const posFin = new THREE.Vector3(20000, 55000, 30000);
  const targetFin = new THREE.Vector3(0, 0, 0);

  const colorTexto = paleta.texto;
  const colorAcento = paleta.acento;
  const colorTextoClaro = paleta.texto_sobre_acento;

  return function cuadro(t) {
    let camPos, camTarget;

    if (t < 2.2) {
      const k = ayuda.suave(t / 2.2);
      camPos = new THREE.Vector3().lerpVectors(posIni, posMed, k);
      camTarget = new THREE.Vector3().lerpVectors(targetIni, targetMed, k);
    } else {
      const k = ayuda.suave((t - 2.2) / (duracion - 2.2));
      camPos = new THREE.Vector3().lerpVectors(posMed, posFin, k);
      camTarget = new THREE.Vector3().lerpVectors(targetMed, targetFin, k);
    }

    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    camera.updateMatrixWorld();

    renderer.render(scene, camera);

    rotulos.clearRect(0, 0, ancho, alto);

    const margen = 100;

    const drawLabel = (text, worldPos, opts = {}) => {
      const scr = ayuda.aPantalla(worldPos, camera, ancho, alto);
      if (scr.visible) {
        let x = Math.max(margen, Math.min(ancho - margen, scr.x));
        let y = Math.max(margen, Math.min(alto - margen, scr.y));
        ayuda.rotulo(rotulos, text, x, y, {
          fuente,
          tam: opts.tam || 48,
          color: opts.color || colorTexto,
          fondo: 'rgba(0,0,0,0.75)',
          opacidad: 1,
          alinear: 'center'
        });
      }
    };

    if (t >= wordTimes['Malta']) {
      drawLabel('Malta', new THREE.Vector3(0, 2000, 0), { tam: 56, color: colorAcento });
    }
    if (t >= wordTimes['Sicily']) {
      drawLabel('Sicily', new THREE.Vector3(-110000, 4000, 110000), { tam: 56 });
    }
    if (t >= wordTimes['North']) {
      drawLabel('North Africa', new THREE.Vector3(80000, 3500, -350000), { tam: 56 });
    }

    if (t >= wordTimes['gap']) {
      const pSicily = new THREE.Vector3(-110000, 2000, 110000);
      const pMalta = new THREE.Vector3(0, 2000, 0);
      const pAfrica = new THREE.Vector3(80000, 2000, -350000);

      const scrSicily = ayuda.aPantalla(pSicily, camera, ancho, alto);
      const scrMalta = ayuda.aPantalla(pMalta, camera, ancho, alto);
      const scrAfrica = ayuda.aPantalla(pAfrica, camera, ancho, alto);

      if (scrSicily.visible && scrMalta.visible) {
        const midX = (scrSicily.x + scrMalta.x) / 2;
        const midY = (scrSicily.y + scrMalta.y) / 2 - 60;
        if (midY > margen && midY < alto - margen && midX > margen && midX < ancho - margen) {
          ayuda.medida(rotulos, pSicily, pMalta, '≈ 90 km', {
            fuente, color: colorTextoClaro, tam: 40, progreso: 1
          });
        }
      }
      if (scrMalta.visible && scrAfrica.visible) {
        const midX = (scrMalta.x + scrAfrica.x) / 2;
        const midY = (scrMalta.y + scrAfrica.y) / 2 + 60;
        if (midY > margen && midY < alto - margen && midX > margen && midX < ancho - margen) {
          ayuda.medida(rotulos, pMalta, pAfrica, '≈ 290 km', {
            fuente, color: colorTextoClaro, tam: 40, progreso: 1
          });
        }
      }
    }

    const opNegro = ayuda.fundido(t, [], 0.35);
    if (opNegro > 0) ayuda.negro(rotulos, ancho, alto, opNegro);
  };
}
