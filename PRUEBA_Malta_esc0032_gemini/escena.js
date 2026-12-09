export async function crear(ctx) {
  const { THREE, renderer, ancho, alto, datos, fuente, rotulos, ayuda } = ctx;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, ancho / alto, 1, 1000000);

  // Iluminación natural mediterránea con sol y bruma atmosférica
  ayuda.cielo(scene, renderer, {
    elevacion: 34,
    azimut: 205,
    turbidez: 2.2,
    bruma: 0.00005,
    tamSombra: 2500
  });

  const luzAmbiente = new THREE.HemisphereLight(0xb0d5f5, 0x182430, 0.75);
  scene.add(luzAmbiente);

  // 1. MAR MEDITERRÁNEO: Superficie continua sin costuras ni divisiones de cuadrícula
  const marGeo = new THREE.PlaneGeometry(60000, 60000, 32, 32);
  marGeo.rotateX(-Math.PI / 2);
  const marMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0x194e79),
    roughness: 0.28,
    metalness: 0.06,
    flatShading: false
  });
  const marMesh = new THREE.Mesh(marGeo, marMat);
  marMesh.position.set(0, 0, 0);
  marMesh.receiveShadow = false;
  scene.add(marMesh);

  // 2. MATERIALES TOPOGRÁFICOS
  const matSicilia = ayuda.material('tierra', { repetir: 14 });
  matSicilia.color.set(0x766c52);
  matSicilia.roughness = 0.92;

  const matMontanas = ayuda.material('roca', { repetir: 10 });
  matMontanas.color.set(0x5a5446);

  const matAfrica = ayuda.material('arena', { repetir: 18 });
  matAfrica.color.set(0xaa8c64);
  matAfrica.roughness = 0.95;

  const matMalta = ayuda.material('piedra_clara', { repetir: 6 });
  matMalta.color.set(0xbfa575); // Caliza globigerina maltesa

  // 3. MODELADO DE SICILIA (al norte de Malta)
  const siciliaShape = new THREE.Shape();
  siciliaShape.moveTo(-115, -135);
  siciliaShape.lineTo(-120, -118);
  siciliaShape.lineTo(-102, -100);
  siciliaShape.lineTo(-70, -88);
  siciliaShape.lineTo(-30, -82);
  siciliaShape.lineTo(15, -88);
  siciliaShape.lineTo(40, -96); // Costa sur siciliana (Pozzallo)
  siciliaShape.lineTo(68, -100);
  siciliaShape.lineTo(63, -130);
  siciliaShape.lineTo(58, -165);
  siciliaShape.lineTo(75, -205);
  siciliaShape.lineTo(80, -235);
  siciliaShape.lineTo(55, -238);
  siciliaShape.lineTo(15, -225);
  siciliaShape.lineTo(-20, -215);
  siciliaShape.lineTo(-50, -205);
  siciliaShape.lineTo(-78, -190);
  siciliaShape.lineTo(-98, -182);
  siciliaShape.lineTo(-118, -165);
  siciliaShape.lineTo(-125, -150);
  siciliaShape.closePath();

  const siciliaGeo = new THREE.ExtrudeGeometry(siciliaShape, {
    depth: 3.5,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 2.8,
    bevelThickness: 1.6
  });
  siciliaGeo.rotateX(Math.PI / 2);

  const siciliaMesh = new THREE.Mesh(siciliaGeo, matSicilia);
  siciliaMesh.position.set(0, 0.2, 0);
  siciliaMesh.castShadow = true;
  siciliaMesh.receiveShadow = true;
  scene.add(siciliaMesh);

  // Relieve de Sicilia: Monte Etna y cordilleras
  const grupoRelieveSicilia = new THREE.Group();
  const etnaBaseGeo = new THREE.ConeGeometry(24, 7.5, 32);
  const etnaBase = new THREE.Mesh(etnaBaseGeo, matMontanas);
  etnaBase.position.set(48, 4.0, -172);
  etnaBase.castShadow = true;
  grupoRelieveSicilia.add(etnaBase);

  const etnaPicoGeo = new THREE.ConeGeometry(10, 4.2, 24);
  const etnaPico = new THREE.Mesh(etnaPicoGeo, matMontanas);
  etnaPico.position.set(48, 8.5, -172);
  grupoRelieveSicilia.add(etnaPico);

  const lomasGeo = new THREE.SphereGeometry(18, 16, 10);
  lomasGeo.scale(1.8, 0.35, 1.0);
  const cordilleras = [
    [-15, 2.5, -195],
    [18, 3.0, -200],
    [-60, 2.2, -175],
    [10, 2.0, -135],
    [32, 2.2, -125]
  ];
  cordilleras.forEach(([x, y, z]) => {
    const loma = new THREE.Mesh(lomasGeo, matMontanas);
    loma.position.set(x, y, z);
    loma.castShadow = true;
    grupoRelieveSicilia.add(loma);
  });
  scene.add(grupoRelieveSicilia);

  // 4. MODELADO DE ÁFRICA DEL NORTE (costa de Túnez)
  const africaShape = new THREE.Shape();
  africaShape.moveTo(-380, -30);
  africaShape.lineTo(-300, -15);
  africaShape.lineTo(-240, 10);
  africaShape.lineTo(-170, 25);  // Cap Bon
  africaShape.lineTo(-185, 80);  // Golfo de Hammamet
  africaShape.lineTo(-175, 140); // Sousse
  africaShape.lineTo(-150, 210); // Golfo de Gabès
  africaShape.lineTo(-80, 270);
  africaShape.lineTo(20, 310);
  africaShape.lineTo(200, 340);
  africaShape.lineTo(200, 550);
  africaShape.lineTo(-380, 550);
  africaShape.closePath();

  const africaGeo = new THREE.ExtrudeGeometry(africaShape, {
    depth: 3.2,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 3.5,
    bevelThickness: 1.5
  });
  africaGeo.rotateX(Math.PI / 2);

  const africaMesh = new THREE.Mesh(africaGeo, matAfrica);
  africaMesh.position.set(0, 0.2, 0);
  africaMesh.castShadow = true;
  africaMesh.receiveShadow = true;
  scene.add(africaMesh);

  // Relieve del Dorsal Tunecino
  const atlasGeo = new THREE.SphereGeometry(28, 16, 10);
  atlasGeo.scale(2.0, 0.3, 0.8);
  const atlasMesh = new THREE.Mesh(atlasGeo, matAfrica);
  atlasMesh.position.set(-240, 3.5, 70);
  atlasMesh.rotation.y = 0.4;
  atlasMesh.castShadow = true;
  scene.add(atlasMesh);

  // 5. ARCHIPIÉLAGO MALTÉS
  const grupoMalta = new THREE.Group();

  const maltaShape = new THREE.Shape();
  maltaShape.moveTo(-11.5, -4.8);
  maltaShape.lineTo(-8.5, -7.0);
  maltaShape.lineTo(-4.0, -6.8);
  maltaShape.lineTo(0.5, -5.2);
  maltaShape.lineTo(3.2, -4.5);
  maltaShape.lineTo(7.5, -2.5);
  maltaShape.lineTo(13.2, 0.8);
  maltaShape.lineTo(12.0, 3.8);
  maltaShape.lineTo(5.5, 5.8);
  maltaShape.lineTo(0.0, 6.2);
  maltaShape.lineTo(-6.5, 4.2);
  maltaShape.lineTo(-10.0, 0.5);
  maltaShape.closePath();

  const maltaGeo = new THREE.ExtrudeGeometry(maltaShape, {
    depth: 1.6,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.6,
    bevelThickness: 0.5
  });
  maltaGeo.rotateX(Math.PI / 2);
  const maltaMesh = new THREE.Mesh(maltaGeo, matMalta);
  maltaMesh.position.set(0, 0.4, 0);
  maltaMesh.castShadow = true;
  maltaMesh.receiveShadow = true;
  grupoMalta.add(maltaMesh);

  // Relieve de acantilados de Dingli
  const mesetaGeo = new THREE.BoxGeometry(11, 0.8, 5);
  const mesetaMesh = new THREE.Mesh(mesetaGeo, matMalta);
  mesetaMesh.position.set(0, 1.2, 3.5);
  mesetaMesh.rotation.y = -0.25;
  grupoMalta.add(mesetaMesh);

  // Isla de Gozo
  const gozoShape = new THREE.Shape();
  gozoShape.moveTo(-21.5, -11.0);
  gozoShape.lineTo(-16.0, -13.5);
  gozoShape.lineTo(-12.5, -10.5);
  gozoShape.lineTo(-13.5, -7.5);
  gozoShape.lineTo(-18.5, -6.8);
  gozoShape.lineTo(-21.0, -8.5);
  gozoShape.closePath();

  const gozoGeo = new THREE.ExtrudeGeometry(gozoShape, {
    depth: 1.4,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.5,
    bevelThickness: 0.4
  });
  gozoGeo.rotateX(Math.PI / 2);
  const gozoMesh = new THREE.Mesh(gozoGeo, matMalta);
  gozoMesh.position.set(0, 0.4, 0);
  gozoMesh.castShadow = true;
  gozoMesh.receiveShadow = true;
  grupoMalta.add(gozoMesh);

  // Isla de Comino
  const cominoShape = new THREE.Shape();
  cominoShape.moveTo(-13.5, -7.8);
  cominoShape.lineTo(-11.5, -8.2);
  cominoShape.lineTo(-11.0, -6.8);
  cominoShape.lineTo(-13.0, -6.5);
  cominoShape.closePath();
  const cominoGeo = new THREE.ExtrudeGeometry(cominoShape, {
    depth: 1.0,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.3,
    bevelThickness: 0.3
  });
  cominoGeo.rotateX(Math.PI / 2);
  const cominoMesh = new THREE.Mesh(cominoGeo, matMalta);
  cominoMesh.position.set(0, 0.4, 0);
  grupoMalta.add(cominoMesh);

  scene.add(grupoMalta);

  // Marcador táctico: anillo luminoso sobre Malta
  const aroGeo = new THREE.RingGeometry(18, 20.5, 48);
  aroGeo.rotateX(-Math.PI / 2);
  const aroMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(datos.paleta.acento),
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide
  });
  const aroMesh = new THREE.Mesh(aroGeo, aroMat);
  aroMesh.position.set(0, 0.8, 0);
  scene.add(aroMesh);

  // 6. RUTA NAVAL ESTRATÉGICA: Pasa justo por Malta conectando Oriente y Occidente
  const puntosRuta = [
    new THREE.Vector3(260, 2.5, 80),   // Mediterráneo Oriental
    new THREE.Vector3(150, 2.5, 45),   // Mar Jónico
    new THREE.Vector3(55, 2.5, 16),    // Aproximación a Malta
    new THREE.Vector3(2, 2.5, 0),      // PASA JUSTO POR MALTA (Gran Puerto)
    new THREE.Vector3(-65, 2.5, -16),  // Canal de Sicilia
    new THREE.Vector3(-175, 2.5, -38), // Hacia el Estrecho de Sicilia
    new THREE.Vector3(-300, 2.5, -60)  // Mediterráneo Occidental
  ];
  const curvaRuta = new THREE.CatmullRomCurve3(puntosRuta);

  const rutaGeo = new THREE.TubeGeometry(curvaRuta, 100, 2.2, 8, false);
  const rutaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(datos.paleta.acento),
    emissive: new THREE.Color(datos.paleta.acento),
    emissiveIntensity: 0.7,
    roughness: 0.3,
    metalness: 0.2,
    transparent: true,
    opacity: 0
  });
  const rutaMesh = new THREE.Mesh(rutaGeo, rutaMat);
  scene.add(rutaMesh);

  // Convoyes navales que navegan a lo largo de la ruta
  const barcoGeo = new THREE.ConeGeometry(2.5, 7, 5);
  barcoGeo.rotateX(Math.PI / 2);
  const barcoMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const barcos = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(barcoGeo, barcoMat);
    b.scale.set(0.75, 0.75, 0.75);
    b.visible = false;
    scene.add(b);
    barcos.push(b);
  }

  // Puntos 3D de referencia para rótulos
  const ptMalta = new THREE.Vector3(0, 1.5, 0);
  const ptSicilia = new THREE.Vector3(40, 2.0, -96);
  const ptAfrica = new THREE.Vector3(-210, 2.0, 95);
  const ptOeste = new THREE.Vector3(-170, 2.5, -42);
  const ptEste = new THREE.Vector3(125, 2.5, 30); // Punto este ajustado hacia el mar central

  return function cuadro(t) {
    // Encuadre y movimiento suave de cámara
    const kIntro = ayuda.entre(t, 0, 4.0);
    const kZoom = ayuda.entre(t, 3.8, 8.0);

    const camX = ayuda.mezclar(45, ayuda.mezclar(25, -15, kZoom), kIntro);
    const camY = ayuda.mezclar(370, ayuda.mezclar(250, 165, kZoom), kIntro);
    const camZ = ayuda.mezclar(260, ayuda.mezclar(175, 130, kZoom), kIntro);

    camera.position.set(camX, camY, camZ);

    const lookTarget = new THREE.Vector3(
      ayuda.mezclar(0, -10, kZoom),
      0,
      ayuda.mezclar(-25, -15, kZoom)
    );
    camera.lookAt(lookTarget);

    // Pulso luminoso de Malta
    const pulso = 1 + 0.12 * Math.sin(t * 3.5);
    aroMesh.scale.set(pulso, 1, pulso);
    aroMat.opacity = 0.5 + 0.3 * Math.sin(t * 3.5);

    // Trazado de la ruta naval
    const tRuta = ayuda.segundo(datos, 'route', 7.53);
    const progresoRuta = ayuda.entre(t, tRuta - 0.4, 2.4);
    rutaMat.opacity = progresoRuta * 0.95;

    if (progresoRuta > 0.05) {
      barcos.forEach((barco, idx) => {
        barco.visible = true;
        const offset = idx * 0.13;
        const u = ((t * 0.055 + offset) % 0.88) * progresoRuta;
        const pos = curvaRuta.getPointAt(Math.min(0.99, Math.max(0.01, u)));
        const tangent = curvaRuta.getTangentAt(Math.min(0.99, Math.max(0.01, u)));
        barco.position.copy(pos);
        barco.position.y += 0.8;
        barco.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
      });
    } else {
      barcos.forEach(b => { b.visible = false; });
    }

    // Render 3D
    renderer.render(scene, camera);

    // RÓTULOS E INFOGRAFÍA 2D
    const colorTexto = datos.paleta.texto;
    const colorAcento = datos.paleta.acento;
    const bgOscuro = 'rgba(15, 23, 42, 0.86)';

    // 1. Rótulo de MALTA
    const tMalta = ayuda.segundo(datos, 'Malta', 1.08);
    const pMalta = ayuda.aPantalla(ptMalta, camera, ancho, alto);
    if (t >= tMalta && pMalta.visible) {
      const alphaMalta = ayuda.entre(t, tMalta, 0.5);
      const lblX = Math.min(ancho - 160, pMalta.x + 110);
      const lblY = Math.min(alto - 90, pMalta.y + 45);

      rotulos.save();
      rotulos.globalAlpha = alphaMalta;
      rotulos.strokeStyle = colorAcento;
      rotulos.lineWidth = 2.5;
      rotulos.beginPath();
      rotulos.moveTo(pMalta.x, pMalta.y);
      rotulos.lineTo(lblX - 45, lblY);
      rotulos.stroke();

      rotulos.fillStyle = colorAcento;
      rotulos.beginPath();
      rotulos.arc(pMalta.x, pMalta.y, 4, 0, Math.PI * 2);
      rotulos.fill();
      rotulos.restore();

      ayuda.rotulo(rotulos, 'MALTA', lblX, lblY, {
        fuente,
        tam: 42,
        color: datos.paleta.texto_sobre_acento,
        fondo: colorAcento,
        opacidad: alphaMalta,
        alinear: 'centro'
      });
    }

    // 2. Rótulo de SICILIA (SICILY)
    const tSicily = ayuda.segundo(datos, 'Sicily', 3.85);
    const pSicilia = ayuda.aPantalla(ptSicilia, camera, ancho, alto);
    if (t >= tSicily && pSicilia.visible) {
      const alphaSic = ayuda.entre(t, tSicily, 0.6);
      ayuda.rotulo(rotulos, 'SICILY', pSicilia.x, pSicilia.y - 20, {
        fuente,
        tam: 40,
        color: colorTexto,
        fondo: bgOscuro,
        opacidad: alphaSic,
        alinear: 'centro'
      });
    }

    // 3. Rótulo de NORTE DE ÁFRICA (NORTH AFRICA)
    const tAfrica = ayuda.segundo(datos, 'Africa.', 5.11);
    const pAfrica = ayuda.aPantalla(ptAfrica, camera, ancho, alto);
    if (t >= tAfrica - 0.4 && pAfrica.visible) {
      const alphaAfr = ayuda.entre(t, tAfrica - 0.4, 0.6);
      const safeX = Math.max(180, Math.min(ancho - 180, pAfrica.x));
      const safeY = Math.max(90, Math.min(alto - 90, pAfrica.y));
      ayuda.rotulo(rotulos, 'NORTH AFRICA', safeX, safeY, {
        fuente,
        tam: 40,
        color: colorTexto,
        fondo: bgOscuro,
        opacidad: alphaAfr,
        alinear: 'centro'
      });
    }

    // 4. Distancia náutica Malta - Sicilia (93 km)
    const tDist = ayuda.segundo(datos, 'between', 3.25);
    if (t >= tDist && t < 7.8) {
      const progDist = ayuda.entre(t, tDist, 0.8);
      const alfaFade = 1.0 - ayuda.entre(t, 7.0, 0.8);
      const alfaTotal = progDist * alfaFade;

      if (alfaTotal > 0.05 && pSicilia.visible && pMalta.visible) {
        ayuda.medida(rotulos, pMalta, pSicilia, '93 km', {
          fuente,
          color: colorTexto,
          tam: 36,
          progreso: progDist
        });
      }
    }

    // 5. Rótulos estratégicos: WESTERN y EASTERN MEDITERRANEAN
    const tEastWest = ayuda.segundo(datos, 'eastern', 8.53);
    if (t >= tEastWest) {
      const alphaEW = ayuda.entre(t, tEastWest, 0.6);

      const pOeste = ayuda.aPantalla(ptOeste, camera, ancho, alto);
      if (pOeste.visible) {
        const posX = Math.max(280, Math.min(ancho - 300, pOeste.x));
        const posY = Math.max(100, Math.min(alto - 130, pOeste.y));
        ayuda.rotulo(rotulos, 'WESTERN MEDITERRANEAN', posX, posY, {
          fuente,
          tam: 35,
          color: colorTexto,
          fondo: bgOscuro,
          opacidad: alphaEW,
          alinear: 'centro'
        });
      }

      const pEste = ayuda.aPantalla(ptEste, camera, ancho, alto);
      if (pEste.visible) {
        // Desplazado con margen amplio para garantizar lectura completa sin cortarse
        const posX = Math.min(ancho - 310, Math.max(280, pEste.x));
        const posY = Math.min(alto - 130, Math.max(100, pEste.y));
        ayuda.rotulo(rotulos, 'EASTERN MEDITERRANEAN', posX, posY, {
          fuente,
          tam: 35,
          color: colorTexto,
          fondo: bgOscuro,
          opacidad: alphaEW,
          alinear: 'centro'
        });
      }
    }

    // Rótulo inferior de enclave estratégico ("STRATEGIC CHOKEPOINT")
    if (t >= tRuta && t < 10.4) {
      const alphaRutaRot = ayuda.entre(t, tRuta, 0.5) * (1 - ayuda.entre(t, 9.8, 0.6));
      ayuda.rotulo(rotulos, 'STRATEGIC CHOKEPOINT', ancho / 2, alto - 95, {
        fuente,
        tam: 42,
        color: datos.paleta.texto_sobre_acento,
        fondo: colorAcento,
        opacidad: alphaRutaRot,
        alinear: 'centro'
      });
    }

    // Fundidos a negro suave al inicio y final
    const fundidoInicio = 1.0 - ayuda.entre(t, 0, 0.4);
    const fundidoFinal = ayuda.entre(t, datos.duracion - 0.4, 0.4);
    if (fundidoInicio > 0) ayuda.negro(rotulos, ancho, alto, fundidoInicio);
    if (fundidoFinal > 0) ayuda.negro(rotulos, ancho, alto, fundidoFinal);
  };
}
