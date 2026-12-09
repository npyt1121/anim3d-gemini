export async function crear(ctx) {
  const { THREE, renderer, ancho, alto, datos, fuente, rotulos, ayuda } = ctx;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, ancho / alto, 0.5, 1000000);

  // 1. Iluminación física y cielo mediterráneo
  ayuda.cielo(scene, renderer, {
    elevacion: 30,
    azimut: 135,
    turbidez: 3.2,
    bruma: 0.0006,
    tamSombra: 500
  });

  // 2. Mar mediterráneo
  ayuda.agua(scene, { tam: 2500, y: 0, repetir: 75 });

  // 3. Materiales procedurales para la maqueta
  const matMalta = ayuda.material('piedra_clara', { repetir: 14 });
  const matSicilia = ayuda.material('tierra', { repetir: 25 });
  const matPastoSicilia = ayuda.material('pasto', { repetir: 30 });
  const matAfrica = ayuda.material('arena', { repetir: 22 });
  const matRoca = ayuda.material('roca', { repetir: 16 });

  // Función para crear formas 2D a partir de coordenadas (X, -Z)
  function crearShape(puntos) {
    const s = new THREE.Shape();
    s.moveTo(puntos[0][0], puntos[0][1]);
    for (let i = 1; i < puntos.length; i++) {
      s.lineTo(puntos[i][0], puntos[i][1]);
    }
    s.closePath();
    return s;
  }

  // --- SICILIA ---
  // Coordenadas geográficas a escala (1 unidad = 1 km aprox.)
  // Shape en XY local -> rotado -90° en X -> Y es altura, Z es Norte (-Y)
  const siciliaPts = [
    [45, 95],     // Capo Passero (SE)
    [15, 98],
    [-20, 106],   // Gela
    [-60, 116],   // Agrigento
    [-100, 124],  // Sciacca
    [-145, 134],  // Mazara
    [-170, 148],  // Marsala / Trapani (Oeste)
    [-160, 162],
    [-120, 168],  // Castellammare
    [-90, 172],   // Palermo
    [-40, 174],   // Cefalù
    [15, 172],    // Capo d'Orlando
    [48, 176],    // Milazzo
    [58, 168],    // Messina (NE)
    [52, 148],    // Taormina
    [48, 132],    // Catania
    [42, 110],    // Siracusa
    [45, 95]
  ];

  const geomSicilia = new THREE.ExtrudeGeometry(crearShape(siciliaPts), {
    depth: 2.8,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 1.4,
    bevelThickness: 1.2
  });
  const meshSicilia = new THREE.Mesh(geomSicilia, matSicilia);
  meshSicilia.rotation.x = -Math.PI / 2;
  meshSicilia.position.y = -0.6;
  meshSicilia.castShadow = true;
  meshSicilia.receiveShadow = true;
  scene.add(meshSicilia);

  // Capa verde interior de Sicilia
  const geomSiciliaInterior = new THREE.ExtrudeGeometry(crearShape(siciliaPts), {
    depth: 0.8,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.6,
    bevelThickness: 0.6
  });
  const meshSiciliaVerde = new THREE.Mesh(geomSiciliaInterior, matPastoSicilia);
  meshSiciliaVerde.rotation.x = -Math.PI / 2;
  meshSiciliaVerde.position.set(0, 2.0, 0);
  meshSiciliaVerde.scale.set(0.92, 0.92, 1);
  meshSiciliaVerde.receiveShadow = true;
  scene.add(meshSiciliaVerde);

  // Monte Etna (cono volcánico característico de Sicilia)
  const geomEtna = new THREE.ConeGeometry(14, 5.0, 28);
  const meshEtna = new THREE.Mesh(geomEtna, matRoca);
  meshEtna.position.set(38, 4.2, -138);
  meshEtna.castShadow = true;
  meshEtna.receiveShadow = true;
  scene.add(meshEtna);

  // Cordillera montañosa norte de Sicilia (Madonie / Nebrodi)
  const geomMontes = new THREE.CylinderGeometry(4, 9, 2.8, 16);
  const montes1 = new THREE.Mesh(geomMontes, matRoca);
  montes1.position.set(-15, 3.2, -150);
  montes1.scale.set(2.8, 1.2, 1.4);
  scene.add(montes1);

  // Calabria (punta de la bota italiana al norte del estrecho de Messina)
  const calabriaPts = [
    [62, 166],
    [75, 178],
    [95, 195],
    [125, 205],
    [130, 155],
    [85, 152],
    [62, 166]
  ];
  const geomCalabria = new THREE.ExtrudeGeometry(crearShape(calabriaPts), {
    depth: 3.2,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 1.5,
    bevelThickness: 1.2
  });
  const meshCalabria = new THREE.Mesh(geomCalabria, matRoca);
  meshCalabria.rotation.x = -Math.PI / 2;
  meshCalabria.position.y = -0.6;
  meshCalabria.castShadow = true;
  meshCalabria.receiveShadow = true;
  scene.add(meshCalabria);

  // --- NORTE DE ÁFRICA (Túnez y Cabo Bon) ---
  const africaPts = [
    [-195, 25],   // Cabo Bon
    [-205, 12],   // Kelibia
    [-222, -8],   // Nabeul
    [-240, -25],  // Golfo de Hammamet
    [-260, -55],  // Susa
    [-280, -90],  // Monastir / Mahdia
    [-305, -130], // Sfax
    [-360, -170],
    [-390, 30],
    [-320, 110],
    [-245, 80],   // Golfo de Túnez
    [-218, 55],
    [-195, 25]
  ];
  const geomAfrica = new THREE.ExtrudeGeometry(crearShape(africaPts), {
    depth: 2.6,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 1.5,
    bevelThickness: 1.2
  });
  const meshAfrica = new THREE.Mesh(geomAfrica, matAfrica);
  meshAfrica.rotation.x = -Math.PI / 2;
  meshAfrica.position.y = -0.6;
  meshAfrica.castShadow = true;
  meshAfrica.receiveShadow = true;
  scene.add(meshAfrica);

  // --- ARCHIPIÉLAGO DE MALTA ---
  // Isla principal de Malta
  const maltaPts = [
    [-11.5, 7.0],  // Cirkewwa (NO)
    [-8.0, 9.0],   // Bahía de Mellieha
    [-3.0, 7.5],   // Bahía de St. Paul
    [2.0, 5.0],    // Sliema
    [4.5, 3.5],    // Gran Puerto (Valletta)
    [7.5, 1.8],    // Marsaskala
    [12.5, -2.5],  // Delimara / Marsaxlokk (SE)
    [10.8, -5.5],  // Birzebbuga
    [5.5, -6.5],   // Zurrieq
    [-0.5, -5.0],  // Acantilados de Dingli
    [-6.5, -2.0],  // Fomm ir-Rih
    [-10.2, 2.5],  // Golden Bay
    [-11.5, 7.0]
  ];
  const geomMalta = new THREE.ExtrudeGeometry(crearShape(maltaPts), {
    depth: 1.6,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.6,
    bevelThickness: 0.6
  });
  const meshMalta = new THREE.Mesh(geomMalta, matMalta);
  meshMalta.rotation.x = -Math.PI / 2;
  meshMalta.position.y = -0.4;
  meshMalta.castShadow = true;
  meshMalta.receiveShadow = true;
  scene.add(meshMalta);

  // Acantilados elevados de Dingli (suroeste de Malta)
  const geomDingli = new THREE.CylinderGeometry(2.5, 4.5, 1.4, 16);
  const meshDingli = new THREE.Mesh(geomDingli, matMalta);
  meshDingli.position.set(0.5, 1.3, 5.0);
  meshDingli.scale.set(1.8, 1, 0.8);
  scene.add(meshDingli);

  // Isla de Gozo
  const gozoPts = [
    [-16.0, 10.5], // Mgarr (SE)
    [-14.0, 13.0],
    [-16.5, 16.8], // Marsalforn (Norte)
    [-21.0, 17.5],
    [-23.0, 14.5], // Dwejra (Oeste)
    [-21.0, 11.0], // Xlendi
    [-17.5, 9.5],  // Acantilados Ta' Cenc
    [-16.0, 10.5]
  ];
  const geomGozo = new THREE.ExtrudeGeometry(crearShape(gozoPts), {
    depth: 1.4,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.5,
    bevelThickness: 0.5
  });
  const meshGozo = new THREE.Mesh(geomGozo, matMalta);
  meshGozo.rotation.x = -Math.PI / 2;
  meshGozo.position.y = -0.4;
  meshGozo.castShadow = true;
  meshGozo.receiveShadow = true;
  scene.add(meshGozo);

  // Isla de Comino
  const cominoPts = [
    [-13.5, 8.5],
    [-12.2, 9.5],
    [-13.0, 10.5],
    [-14.4, 9.5],
    [-13.5, 8.5]
  ];
  const geomComino = new THREE.ExtrudeGeometry(crearShape(cominoPts), {
    depth: 1.0,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: 0.3,
    bevelThickness: 0.3
  });
  const meshComino = new THREE.Mesh(geomComino, matMalta);
  meshComino.rotation.x = -Math.PI / 2;
  meshComino.position.y = -0.4;
  scene.add(meshComino);

  // Marcador visual (anillo y pin) sobre Malta
  const colorAcento = new THREE.Color(datos.paleta.acento);
  const ringGeom = new THREE.RingGeometry(11, 12.8, 48);
  const ringMat = new THREE.MeshBasicMaterial({
    color: colorAcento,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide
  });
  const ringMesh = new THREE.Mesh(ringGeom, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.set(0, 0.15, 0);
  scene.add(ringMesh);

  // Pequeño pin luminoso en el Gran Puerto
  const pinGeom = new THREE.CylinderGeometry(0.8, 0.1, 4.5, 16);
  const pinMat = new THREE.MeshStandardMaterial({
    color: colorAcento,
    roughness: 0.3,
    metalness: 0.1,
    emissive: colorAcento,
    emissiveIntensity: 0.4
  });
  const pinMesh = new THREE.Mesh(pinGeom, pinMat);
  pinMesh.position.set(4.0, 3.2, -3.5);
  scene.add(pinMesh);

  // Puntos clave 3D para medidas y rótulos
  const ptMaltaCentro = new THREE.Vector3(0, 2.0, 0);
  const ptMaltaNorte = new THREE.Vector3(1.5, 1.6, -7.0);
  const ptMaltaOeste = new THREE.Vector3(-12.0, 1.6, 0.0);
  const ptSiciliaSur = new THREE.Vector3(30, 2.0, -96);
  const ptAfricaEste = new THREE.Vector3(-195, 2.0, 24);

  // Posiciones de cámara para el recorrido suave descendente
  const camInicio = new THREE.Vector3(30, 275, 235);
  const camFin = new THREE.Vector3(-8, 155, 145);
  const targetInicio = new THREE.Vector3(-8, 0, -25);
  const targetFin = new THREE.Vector3(0, 1.5, -8);

  const vTarget = new THREE.Vector3();

  return function cuadro(t) {
    // 1. Movimiento lento y fluido de cámara
    const pCam = ayuda.suave(ayuda.entre(t, 0, datos.duracion));
    camera.position.lerpVectors(camInicio, camFin, pCam);
    vTarget.lerpVectors(targetInicio, targetFin, pCam);
    camera.lookAt(vTarget);

    // 2. Animación del pulso sobre Malta
    const tMalta = ayuda.entre(t, 0.8, 0.5);
    const pulso = (t * 1.3) % 1.0;
    const escalaAnillo = 1.0 + pulso * 0.45;
    ringMesh.scale.set(escalaAnillo, escalaAnillo, 1);
    ringMat.opacity = Math.max(0, (1.0 - pulso) * 0.85 * tMalta);
    pinMesh.scale.set(tMalta, tMalta, tMalta);

    // Render 3D obligatorio
    renderer.render(scene, camera);

    // 3. Proyecciones a pantalla 2D para rótulos y medidas
    const sMalta = ayuda.aPantalla(ptMaltaCentro, camera, ancho, alto);
    const sMaltaNorte = ayuda.aPantalla(ptMaltaNorte, camera, ancho, alto);
    const sMaltaOeste = ayuda.aPantalla(ptMaltaOeste, camera, ancho, alto);
    const sSicilia = ayuda.aPantalla(ptSiciliaSur, camera, ancho, alto);
    const sAfrica = ayuda.aPantalla(ptAfricaEste, camera, ancho, alto);

    // Encabezado geográfico (elegante, margen superior izquierdo)
    ayuda.rotulo(rotulos, "CENTRAL MEDITERRANEAN", 100, 75, {
      fuente,
      tam: 40,
      color: datos.paleta.texto_2,
      fondo: 'rgba(14, 18, 24, 0.78)',
      alinear: 'left'
    });

    // Rótulo: MALTA (aparece con la palabra 'Malta' ~1.08s)
    if (tMalta > 0.05 && sMalta.visible) {
      ayuda.rotulo(rotulos, "MALTA", sMalta.x, sMalta.y - 38, {
        fuente,
        tam: 56,
        color: datos.paleta.acento,
        fondo: 'rgba(15, 18, 26, 0.86)',
        opacidad: tMalta,
        alinear: 'center'
      });
    }

    // Rótulo: SICILIA y medida de distancia (voz: 'between Sicily', 3.25–3.85s)
    const tSicilia = ayuda.entre(t, 3.1, 0.5);
    const progSicilia = ayuda.entre(t, 3.2, 0.7);

    if (tSicilia > 0.05 && sSicilia.visible) {
      ayuda.rotulo(rotulos, "SICILY", sSicilia.x + 35, sSicilia.y - 42, {
        fuente,
        tam: 52,
        color: datos.paleta.texto,
        fondo: 'rgba(15, 18, 26, 0.85)',
        opacidad: tSicilia,
        alinear: 'center'
      });
    }

    if (progSicilia > 0.05 && sSicilia.visible && sMaltaNorte.visible) {
      ayuda.medida(rotulos, sSicilia, sMaltaNorte, "93 km", {
        fuente,
        color: datos.paleta.texto,
        tam: 44,
        progreso: progSicilia
      });
    }

    // Rótulo: NORTH AFRICA y medida de distancia (voz: 'North Africa', 4.37–4.67s)
    const tAfrica = ayuda.entre(t, 4.0, 0.5);
    const progAfrica = ayuda.entre(t, 4.1, 0.7);

    if (tAfrica > 0.05 && sAfrica.visible) {
      ayuda.rotulo(rotulos, "NORTH AFRICA", sAfrica.x - 40, sAfrica.y - 38, {
        fuente,
        tam: 48,
        color: datos.paleta.texto,
        fondo: 'rgba(15, 18, 26, 0.85)',
        opacidad: tAfrica,
        alinear: 'center'
      });
    }

    if (progAfrica > 0.05 && sAfrica.visible && sMaltaOeste.visible) {
      ayuda.medida(rotulos, sAfrica, sMaltaOeste, "≈ 290 km", {
        fuente,
        color: datos.paleta.texto,
        tam: 42,
        progreso: progAfrica
      });
    }

    // Fundido a negro inicial y final suave
    let opNegro = 0;
    if (t < 0.3) {
      opNegro = 1.0 - (t / 0.3);
    } else if (t > 4.7) {
      opNegro = (t - 4.7) / 0.3;
    }
    if (opNegro > 0) {
      ayuda.negro(rotulos, ancho, alto, opNegro);
    }
  };
}
