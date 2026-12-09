export async function crear(ctx) {
  const { THREE, renderer, ancho, alto, datos, fuente, rotulos, ayuda } = ctx;

  // Escena y Cámara
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, ancho / alto, 1, 1000000);

  // Iluminación natural mediterránea y bruma atmosférica
  ayuda.cielo(scene, renderer, {
    elevacion: 35,
    azimut: 190,
    turbidez: 2.2,
    bruma: 0.00006,
    tamSombra: 800
  });

  // Mar Mediterráneo (extensión amplia con movimiento natural)
  ayuda.agua(scene, { tam: 6000, y: 0, repetir: 100 });

  // ---------------------------------------------------------
  // 1. ARCHIPIÉLAGO DE MALTA (Centro de interés)
  // ---------------------------------------------------------
  const maltaGrupo = new THREE.Group();

  // Isla principal de Malta (forma alargada real SE-NO con acantilados)
  const maltaGeo = new THREE.PlaneGeometry(30, 16, 48, 32);
  maltaGeo.rotateX(-Math.PI / 2);
  const posM = maltaGeo.attributes.position;
  for (let i = 0; i < posM.count; i++) {
    const x = posM.getX(i);
    const z = posM.getZ(i);

    // Coordenadas rotadas para la orientación geográfica (~45 grados)
    const rx = x * 0.866 - z * 0.5;
    const rz = x * 0.5 + z * 0.866;
    const dist = (rx * rx) / 130 + (rz * rz) / 32;

    if (dist <= 1.0) {
      const borde = 1 - dist;
      // Altura con acantilados al sudoeste y pendientes suaves al noreste
      let h = 1.2 + borde * 4.0;
      if (rz < 0) h += 1.8; // Acantilados de Dingli
      // Bahía / Puerto Grande (Grand Harbour)
      if (rx > 1 && rx < 7 && rz > 0.5) h *= 0.35;
      posM.setY(i, h);
    } else {
      posM.setY(i, -5);
    }
  }
  maltaGeo.computeVertexNormals();

  const matMalta = ayuda.material('piedra_clara', { repetir: 5 });
  const maltaMesh = new THREE.Mesh(maltaGeo, matMalta);
  maltaMesh.position.set(0, 0, 0);
  maltaMesh.castShadow = true;
  maltaMesh.receiveShadow = true;
  maltaGrupo.add(maltaMesh);

  // Isla de Gozo (al noroeste de Malta)
  const gozoGeo = new THREE.PlaneGeometry(13, 9, 24, 18);
  gozoGeo.rotateX(-Math.PI / 2);
  const posG = gozoGeo.attributes.position;
  for (let i = 0; i < posG.count; i++) {
    const x = posG.getX(i);
    const z = posG.getZ(i);
    const dist = (x * x) / 28 + (z * z) / 14;
    if (dist <= 1.0) {
      posG.setY(i, 1.0 + (1 - dist) * 3.2);
    } else {
      posG.setY(i, -5);
    }
  }
  gozoGeo.computeVertexNormals();
  const gozoMesh = new THREE.Mesh(gozoGeo, matMalta);
  gozoMesh.position.set(-18, 0, -10);
  gozoMesh.castShadow = true;
  gozoMesh.receiveShadow = true;
  maltaGrupo.add(gozoMesh);

  scene.add(maltaGrupo);

  // Anillo de resalte en color de acento alrededor de Malta
  const ringGeo = new THREE.RingGeometry(15, 17.5, 64);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: datos.paleta.acento,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.set(-2, 0.4, -2);
  scene.add(ringMesh);

  // ---------------------------------------------------------
  // 2. SICILIA (al Norte) - Silueta triangular y Monte Etna
  // ---------------------------------------------------------
  const siciliaGeo = new THREE.PlaneGeometry(300, 200, 80, 60);
  siciliaGeo.rotateX(-Math.PI / 2);
  const posS = siciliaGeo.attributes.position;

  for (let i = 0; i < posS.count; i++) {
    const x = posS.getX(i); // -150 a 150
    const z = posS.getZ(i); // -100 a 100

    // Máscara de silueta triangular de Sicilia
    const relX = (x + 130) / 250; // 0 (Oeste, Marsala) a 1 (Este, Catania)
    const costaNorte = -10 - relX * 70;
    const costaSur = 15 + relX * 35;

    if (relX >= 0 && relX <= 1 && z >= costaNorte && z <= costaSur) {
      const distBorde = Math.min(z - costaNorte, costaSur - z, relX * 90, (1 - relX) * 90);
      const factorBorde = Math.min(1, distBorde / 18);

      // Topografía: relieve montañoso (Apeninos Sículos)
      let h = 3 + factorBorde * 14;
      h += Math.max(0, 12 * Math.sin(relX * Math.PI) * Math.cos((z - costaNorte) * 0.04));

      // Monte Etna en el este
      const dEtna = Math.sqrt((x - 85) * (x - 85) + (z + 20) * (z + 20));
      h += Math.max(0, 34 * Math.exp(-dEtna * 0.035));

      posS.setY(i, h);
    } else {
      posS.setY(i, -8);
    }
  }
  siciliaGeo.computeVertexNormals();

  const matSicilia = ayuda.material('pasto', { repetir: 16 });
  const siciliaMesh = new THREE.Mesh(siciliaGeo, matSicilia);
  siciliaMesh.position.set(20, 0, -135);
  siciliaMesh.castShadow = true;
  siciliaMesh.receiveShadow = true;
  scene.add(siciliaMesh);

  // ---------------------------------------------------------
  // 3. NORTE DE ÁFRICA (Túnez / Cap Bon, al Suroeste)
  // ---------------------------------------------------------
  const africaGeo = new THREE.PlaneGeometry(450, 220, 60, 40);
  africaGeo.rotateX(-Math.PI / 2);
  const posA = africaGeo.attributes.position;

  for (let i = 0; i < posA.count; i++) {
    const x = posA.getX(i);
    const z = posA.getZ(i);

    // Costa que penetra desde el sudoeste hacia el noreste (Península de Cap Bon)
    const costaZ = -30 + Math.sin(x * 0.02) * 15 - (x > 0 ? x * 0.35 : -x * 0.2);
    if (z > costaZ) {
      const profundidad = Math.min(1, (z - costaZ) / 25);
      let h = profundidad * 14 + Math.sin(x * 0.04 + z * 0.04) * 4;
      posA.setY(i, h);
    } else {
      posA.setY(i, -8);
    }
  }
  africaGeo.computeVertexNormals();

  const matAfrica = ayuda.material('arena', { repetir: 18 });
  const africaMesh = new THREE.Mesh(africaGeo, matAfrica);
  africaMesh.position.set(-50, 0, 210);
  africaMesh.castShadow = true;
  africaMesh.receiveShadow = true;
  scene.add(africaMesh);

  // Puntos 3D para rótulos y línea de medida
  const puntoMalta = new THREE.Vector3(-2, 5, -2);
  const puntoSiciliaCosta = new THREE.Vector3(15, 6, -85);
  const puntoSiciliaLabel = new THREE.Vector3(30, 18, -115);
  const puntoAfricaLabel = new THREE.Vector3(-60, 14, 160);

  // Función de renderizado cuadro por cuadro
  return function cuadro(t) {
    // Progreso suave de cámara a lo largo de los 5 segundos
    const pCam = ayuda.suave(ayuda.entre(t, 0, datos.duracion));

    // Cámara aérea amplia que encuadra el estrecho entre Sicilia, Malta y África
    camera.position.x = ayuda.mezclar(-45, -15, pCam);
    camera.position.y = ayuda.mezclar(240, 135, pCam);
    camera.position.z = ayuda.mezclar(210, 125, pCam);

    const targetX = ayuda.mezclar(0, -4, pCam);
    const targetY = ayuda.mezclar(0, 3, pCam);
    const targetZ = ayuda.mezclar(-25, -8, pCam);
    camera.lookAt(targetX, targetY, targetZ);

    // Animación de aparición y pulso suave del resalte en Malta
    const tMalta = ayuda.segundo(datos, 'Malta', 1.08);
    const aMaltaRing = ayuda.entre(t, tMalta, 0.4);
    const pulso = 1 + 0.05 * Math.sin(t * 3.5);
    ringMesh.scale.set(pulso, 1, pulso);
    ringMat.opacity = aMaltaRing * 0.75;

    // Render 3D de la escena
    renderer.render(scene, camera);

    // ---------------------------------------------------------
    // RÓTULOS Y LÍNEAS DE MEDIDA (Canvas 2D)
    // ---------------------------------------------------------

    // 1. Rótulo: MALTA (al nombrarla a los ~1.08s)
    if (aMaltaRing > 0) {
      const posPantalla = ayuda.aPantalla(puntoMalta, camera, ancho, alto);
      if (posPantalla.visible) {
        ayuda.rotulo(rotulos, 'MALTA', posPantalla.x, posPantalla.y - 10, {
          fuente: fuente,
          tam: 50,
          color: datos.paleta.texto_sobre_acento,
          fondo: datos.paleta.acento,
          opacidad: aMaltaRing
        });
      }
    }

    // 2. Línea de medida Malta - Sicilia (≈ 93 km) (aparece desde 2.4s hasta 3.8s)
    const pMedida = ayuda.entre(t, 2.4, 1.0);
    if (pMedida > 0) {
      ayuda.medida(rotulos, puntoMalta, puntoSiciliaCosta, '≈ 93 km', {
        fuente: fuente,
        color: datos.paleta.texto_2,
        tam: 42,
        progreso: pMedida
      });
    }

    // 3. Rótulo: SICILY (al nombrarla a los ~3.85s)
    const tSicily = ayuda.segundo(datos, 'Sicily', 3.85);
    const aSicily = ayuda.entre(t, tSicily, 0.35);
    if (aSicily > 0) {
      const posPantalla = ayuda.aPantalla(puntoSiciliaLabel, camera, ancho, alto);
      if (posPantalla.visible) {
        ayuda.rotulo(rotulos, 'SICILY', posPantalla.x, posPantalla.y, {
          fuente: fuente,
          tam: 48,
          color: datos.paleta.texto,
          opacidad: aSicily
        });
      }
    }

    // 4. Rótulo: NORTH AFRICA (al nombrarla a los ~4.67s)
    const tAfrica = ayuda.segundo(datos, 'Africa', 4.67);
    const aAfrica = ayuda.entre(t, tAfrica, 0.35);
    if (aAfrica > 0) {
      const posPantalla = ayuda.aPantalla(puntoAfricaLabel, camera, ancho, alto);
      if (posPantalla.visible) {
        ayuda.rotulo(rotulos, 'NORTH AFRICA', posPantalla.x, posPantalla.y, {
          fuente: fuente,
          tam: 48,
          color: datos.paleta.texto,
          opacidad: aAfrica
        });
      }
    }
  };
}
