# Animación 3D realista para un documental de YouTube

La hace Claude en la nube con three.js y la renderiza cuadro por cuadro allá; el script solo la pone en el video.
Los datos del tramo están en pedido.json (en esta misma carpeta).

## Qué entregar
- render.mp4 en esta carpeta: 1920x1080, 30 fps, H.264 (yuv420p), sin audio, que dure exactamente "duracion" (segundos).
- Cuando el video esté terminado y revisado, crear listo.txt en esta carpeta: recién ahí el script lo usa.

## Cómo hacerla
- three.js en un navegador sin interfaz (Playwright + Chromium), un cuadro por vez con el tiempo fijo (nada que dependa
  del reloj), y ffmpeg para armar el mp4.
- Antes del render completo, renderizar un cuadro por cada momento importante, mirarlos y corregir lo que se vea mal
  (lo importante chico o tapado, piezas flotando o atravesadas, escena vacía, textos encimados).

## Estilo "maqueta realista" (el mismo en todas las animaciones 3D del canal)
- Escala real en metros: las comparaciones tienen que ser correctas.
- Cielo físico y sol (o HDRI), tone mapping ACES, sombras, bruma suave para dar profundidad. La misma luz en todas las
  tomas de la animación.
- Materiales con texturas reales (piedra, ladrillo, tierra, pasto, agua…), nada de colores planos tipo juguete.
- Una escena completa con su contexto, no objetos sueltos en un piso vacío. Formas simples bien iluminadas antes que
  modelos complicados que se ven mal.
- Cámara lenta y suave, lo importante grande en cuadro. Lo que se compara o se resalta puede ir semitransparente
  ("fantasma") o en el color de acento.
- Cada cosa aparece cuando la voz la nombra (segundos de "palabras") y queda el tiempo suficiente para verla.
- Si son varias tomas, fundido corto a negro entre una y otra.

## Rótulos y líneas de medida
- En el idioma de "idioma_rotulos". Pocas palabras: medidas y nombres ("≈ 90 m"), nunca frases que repitan la voz.
- Con la fuente de esta carpeta (fuente.*) y los colores de "paleta": el texto en "texto", lo resaltado en "acento"
  (y si va sobre el acento, en "texto_sobre_acento"). Siempre contrastando con lo que tengan detrás.
- Letras rectas (sin inclinación), nunca un texto encima de otro, sin resplandor del mismo color que la letra.

## Assets
- Solo assets con licencia CC0 o de dominio público, que no pidan dar crédito. Si la licencia de un asset no está clara
  o pide crédito (CC-BY u otras), no se usa.
- Fuentes posibles: modelos de ejemplo de three.js y de Khronos (glTF-Sample-Assets) cuya licencia sea CC0, NASA 3D
  Resources (sin logos de la NASA) y cielos HDRI CC0. Lo que falte se arma por código con texturas CC0 o generadas.

## Este tramo
- Video: The Great Siege of Malta When Knights Held Against an Empire_498fb359 · escena 32 · 10.83 s
- Qué mostrar: Vista aérea alejada del Mediterráneo central: Sicilia arriba a la izquierda, Malta como una roca pequeña en el estrecho entre Sicilia y el norte de África, y el mar de fondo. La cámara baja hacia la isla y se marcan las distancias en kilómetros; luego se traza la ruta marítima entre el Mediterráneo oriental y el occidental, que pasa justo por Malta.
- Paleta: {'oscuro': True, 'texto': '#f4f4f4', 'texto_2': '#aaacb4', 'acento': '#d72d2d', 'texto_sobre_acento': '#ffffff'}

### Lo que dice la voz (con el segundo de cada palabra)
[escena 32 | 0.00–3.25 s] Look at the map. Malta sits right in the narrow gap
   palabras: 0.00 Look · 0.32 at · 0.51 the · 0.76 map. · 1.08 Malta · 1.47 sits · 1.78 right · 2.17 in · 2.36 the · 2.61 narrow · 3.06 gap
[escena 33 | 3.25–5.64 s] between Sicily and North Africa.
   palabras: 3.25 between · 3.85 Sicily · 4.37 and · 4.67 North · 5.11 Africa.
[escena 34 | 5.64–8.26 s] Whoever holds it controls the sea route between
   palabras: 5.64 Whoever · 6.08 holds · 6.42 it · 6.59 controls · 7.09 the · 7.31 sea · 7.53 route · 7.87 between
[escena 35 | 8.26–10.83 s] the eastern and western Mediterranean.
   palabras: 8.26 the · 8.53 eastern · 9.07 and · 9.34 western · 9.88 Mediterranean.

## IMPORTANTE (versión corta de prueba)
Esta animación dura SOLO 5 segundos (duracion = 5 en pedido.json): mostrá Malta entre Sicilia y el norte de África, hasta la palabra 'Africa'. Lo de la ruta marítima queda afuera.
