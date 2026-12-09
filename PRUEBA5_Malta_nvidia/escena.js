export async function crear(ctx) {
  const { THREE, renderer, ancho, alto, datos, fuente, rotulos, ayuda } = ctx;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, ancho / alto, 10, 1000000);

  // Cielo físico con sol (luz con sombras) y bruma suave
  ayuda.cielo(scene, renderer, {
    elevacion: 25,
    azimut: -40,
    turbidez: 2.0,
    bruma: 0.12,
    tamSombra: 1200000
  });

  // Mar de fondo
  ayuda.agua(scene, { tam: 2200000, y: 0, repetir: 40 });

  // Materiales procedimentales
  const matTierra = ayuda.material('tierra', { repetir: 3, relieve: 0.8 });
  const matRoca = ayuda.material('roca', { repetir: 5, relieve: 1.1 });
  const matArena = ayuda.material('arena', { repetir: 3, relieve: 0.6 });

  // Sicilia (arriba a la izquierda)
  const sicilia = new THREE.Mesh(
    new THREE.BoxGeometry(260000, 350, 160000, 5, 1, 5),
    matTierra
  );
  sicilia.rotation.x = -Math.PI / 2;
  sicilia.position.set(-420000, 175, -380000);
  sicilia.castShadow = true;
  sicilia.receiveShadow = true;
  scene.add(sicilia);

  // Malta (roca pequeña en el centro del estrecho)
  const malta = new THREE.Mesh(
    new THREE.CylinderGeometry(14000, 14000, 260, 32),
    matRoca
  );
  malta.position.set(0, 130, 0);
  malta.castShadow = true;
  malta.receiveShadow = true;
  scene.add(malta);

  // Norte de África (abajo a la derecha)
  const africa = new THREE.Mesh(
    new THREE.BoxGeometry(520000, 350, 320000, 5, 1, 5),
    matArena
  );
  africa.rotation.x = -Math.PI / 2;
  africa.position.set(460000, 175, 420000);
  africa.castShadow = true;
  africa.receiveShadow = true;
  scene.add(africa);

  // Posiciones mundiales para rótulos y líneas de medida
  const posSicilia = new THREE.Vector3(-420000, 175, -380000);
  const posMalta = new THREE.Vector3(0, 130, 0);
  const posAfrica = new THREE.Vector3(460000, 175, 420000);

  // Segundos en que la voz nombra cada lugar
  const tMalta = ayuda.segundo(datos, 'Malta', 0);
  const tSicily = ayuda.segundo(datos, 'Sicily', 0);
  const tNorth = ayuda.segundo(datos, 'North', 0);

  // Cámara: empieza alejada y alta, se acerca suavemente a Malta
  const camStart = new THREE.Vector3(-550000, 450000, 550000);
  const camEnd = new THREE.Vector3(0, 220000, 450000);

  const estilo = {
    fuente,
    tam: 56,
    color: datos.paleta.texto,
    fondo: true,
    opacidad: 0.85,
    alinear: 'center'
  };

  return function cuadro(t) {
    const k = ayuda.entre(t, 0, datos.duracion);
    const ks = ayuda.suave(k);

    // Movimiento de cámara solo en función de t
    camera.position.copy(camStart).lerp(camEnd, ks);
    camera.lookAt(0, 0, 0);

    // Limpiar capa de rótulos
    rotulos.clearRect(0, 0, ancho, alto);

    // Rótulo: Malta
    if (t >= tMalta) {
      const p = ayuda.aPantalla(posMalta, camera, ancho, alto);
      if (p.visible) {
        ayuda.rotulo(rotulos, 'Malta', p.x, p.y, estilo);
      }
    }

    // Rótulo: Sicily
    if (t >= tSicily) {
      const p = ayuda.aPantalla(posSicilia, camera, ancho, alto);
      if (p.visible) {
        ayuda.rotulo(rotulos, 'Sicily', p.x, p.y, estilo);
      }
    }

    // Rótulo: North Africa
    if (t >= tNorth) {
      const p = ayuda.aPantalla(posAfrica, camera, ancho, alto);
      if (p.visible) {
        ayuda.rotulo(rotulos, 'North Africa', p.x, p.y, estilo);
      }
    }

    // Línea de medida Sicilia ↔ Malta
    if (t >= tSicily) {
      const prog = Math.min(1, ayuda.entre(t, tSicily, 1.6));
      ayuda.medida(rotulos, posSicilia, posMalta, '≈ 93 km', {
        fuente,
        color: datos.paleta.texto,
        tam: 48,
        progreso: prog
      });
    }

    // Línea de medida Malta ↔ Norte de África
    if (t >= tNorth) {
      const prog = Math.min(1, ayuda.entre(t, tNorth, 1.6));
      ayuda.medida(rotulos, posMalta, posAfrica, '≈ 290 km', {
        fuente,
        color: datos.paleta.texto,
        tam: 48,
        progreso: prog
      });
    }

    // Fundido suave al inicio y al final
    const opacidadNegro = ayuda.fundido(t, [0, datos.duracion], 0.35);
    if (opacidadNegro > 0) {
      ayuda.negro(rotulos, ancho, alto, opacidadNegro);
    }

    renderer.render(scene, camera);
  };
}
