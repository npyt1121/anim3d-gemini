# Escribís UNA animación 3D realista (three.js) para un documental de YouTube

Entregás un solo archivo: `escena.js`, un módulo ES. El sistema lo carga en un navegador, lo renderiza cuadro por cuadro
y arma el video. Vos NO renderizás, NO usás Playwright ni ffmpeg y NO creás archivos: solo escribís la escena.
(En el pedido hay instrucciones sobre cómo renderizar y entregar render.mp4 o listo.txt: ignoralas, de eso se encarga
el sistema. Todo lo demás del pedido —estilo, rótulos, qué mostrar, tiempos— sí hay que cumplirlo.)

## Contrato (obligatorio)
```js
export async function crear(ctx) {
  const { THREE, renderer, ancho, alto, datos, fuente, rotulos, ayuda } = ctx;
  // armar la escena, la cámara y todo lo que haga falta (una sola vez)
  return function cuadro(t) {
    // t = segundo del video (0 .. datos.duracion). Mover cámara y objetos SOLO en función de t
    // (nada de reloj, Math.random sin semilla ni estado que dependa del cuadro anterior).
    renderer.render(scene, camera);           // obligatorio en cada cuadro
    // rótulos y líneas de medida: dibujarlos en `rotulos` (canvas 2D que va encima, ya viene limpio)
  };
}
```
- `THREE`: three.js r169. Podés importar addons con `import { X } from 'three/addons/...'` al principio del archivo
  (por ejemplo `three/addons/geometries/RoundedBoxGeometry.js`, `three/addons/utils/BufferGeometryUtils.js`).
- `renderer`: ya creado, `ancho`×`alto` (1920×1080), tone mapping ACES, sombras activadas, salida sRGB. No crees otro.
  Creá la cámara con aspecto `ancho / alto` y `far` de 1000000 (si no, el cielo de `ayuda.cielo` no se ve).
- `datos`: el pedido.json (duracion, fps, paleta, palabras = [[segundo, palabra], ...], idioma_rotulos, que_mostrar).
- `fuente`: nombre de la tipografía del canal ya cargada, para los rótulos.
- `rotulos`: CanvasRenderingContext2D de `ancho`×`alto` que se dibuja encima del 3D.
- `ayuda`: funciones listas (usalas, ahorran errores):
  - Tiempo: `ayuda.entre(t, t0, dur)` (0→1 suave), `ayuda.suave(x)`, `ayuda.mezclar(a, b, k)`,
    `ayuda.segundo(datos, 'palabra', porDefecto)` (segundo en que la voz dice esa palabra),
    `ayuda.fundido(t, [cortes], 0.35)` (opacidad de negro alrededor de cada corte de toma).
  - Mundo: `ayuda.cielo(scene, renderer, {elevacion, azimut, turbidez, bruma, tamSombra})` (cielo físico, sol con
    sombras y luz ambiente del cielo: usalo SIEMPRE en exteriores; tamSombra = lado en metros del área con sombra),
    `ayuda.terreno(scene, {tam, alto, tipo, repetir})`, `ayuda.agua(scene, {tam, y, repetir})`.
  - Materiales: `ayuda.material(tipo, {repetir, relieve, extra})` → MeshStandardMaterial con textura procedural.
    Tipos: piedra, piedra_clara, ladrillo, pasto, tierra, arena, madera, tejas, agua, metal, nieve, asfalto, roca, barro.
    `repetir` = cuántas veces se repite la textura sobre la pieza (ajustalo al tamaño: ~1 cada 2-4 m).
  - Rótulos: `ayuda.aPantalla(vector3, camera, ancho, alto)` → {x, y, visible};
    `ayuda.rotulo(rotulos, texto, x, y, {fuente, tam, color, fondo, opacidad, alinear})`;
    `ayuda.medida(rotulos, puntoA, puntoB, texto, {fuente, color, tam, progreso})` (línea de medida con topes);
    `ayuda.negro(rotulos, ancho, alto, opacidad)` (fundido a negro).
- PROHIBIDO cargar nada de internet o de archivos (ni fetch, ni GLTFLoader, ni TextureLoader con URLs): todo se arma
  con geometría y con `ayuda.material`. Tampoco DOM, ni `requestAnimationFrame`, ni timers.
- Rendimiento: el render es por CPU (sin GPU). Una sola luz con sombra (la del sol), sombras de 2048 como máximo,
  geometría razonable (usá InstancedMesh para muchas copias iguales: soldados, árboles, casas, barcos). Nada de
  post-procesado pesado.

## Cómo tiene que verse (estilo "maqueta realista" del canal)
- Mar y lagos: siempre con `ayuda.agua` (no un plano propio con materiales brillantes: deja manchas blancas del sol).
- Tierra: nunca polígonos planos de un color. Usá `ayuda.terreno` o geometría con `ayuda.material` (pasto, roca,
  tierra, arena) y algo de relieve.
- Escala real en metros: alturas, distancias y tamaños correctos. Las comparaciones tienen que ser verdaderas.
- Escena completa con contexto (terreno, agua, construcciones alrededor, vegetación simple), nunca objetos sueltos en
  un piso vacío. Formas simples bien iluminadas antes que formas complicadas que se ven mal.
- Lo importante GRANDE en cuadro y bien iluminado; cámara lenta y suave (posiciones interpoladas con `ayuda.entre`).
- Lo que se resalta o se compara va en el color `datos.paleta.acento` (o semitransparente, "fantasma").
- Cada cosa aparece cuando la voz la nombra (`ayuda.segundo`) y queda en pantalla el tiempo suficiente para verla.
- Si hay varias tomas, fundido corto a negro entre una y otra (`ayuda.fundido` + `ayuda.negro`).
- La animación dura exactamente `datos.duracion` segundos y tiene algo que mirar de principio a fin (nunca negro,
  vacío o con el cielo solo).

## Rótulos
- En el idioma de `datos.idioma_rotulos`. Pocas palabras: medidas y nombres ("≈ 90 m", "Sicily"), nunca frases que
  repitan la voz. Como mucho 3 o 4 a la vez.
- Fuente `fuente`; texto en `datos.paleta.texto` (o `texto_sobre_acento` si va sobre el acento); siempre con el fondo
  semitransparente de `ayuda.rotulo` para que contraste. Tamaño 44 a 72 px. Nunca un texto encima de otro, nunca
  cortado por el borde (dejá 80 px de margen), letras rectas.
- Si un rótulo marca algo del 3D, ubicalo con `ayuda.aPantalla` y no lo dibujes si `visible` es false.

## Respuesta
Respondé SOLO con el código completo de `escena.js` en un bloque ```javascript. Sin explicaciones.
