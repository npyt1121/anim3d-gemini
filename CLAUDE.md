# Cola de animaciones 3D: vos solo ESCRIBÍS el código (no renderizás)

Este repositorio es el buzón entre la PC del usuario y GitHub Actions. `video.py` deja un pedido por cada animación 3D
de un video de YouTube. GitHub Actions las renderiza todas. Las carpetas con `para_claude.txt` son las tuyas: escribís
`escena.js` y lo subís. **No renderizás, no instalás nada, no abrís navegadores, no mirás cuadros**: GitHub Actions lo
prueba, lo renderiza y sube el video solo. Así se gasta lo mínimo.

## Qué carpetas son tuyas
Una carpeta `<video>_escNNNN_<código>/` es tuya y está **pendiente** si tiene `para_claude.txt` y NO tiene `escena.js`,
`listo.txt` ni `error.txt`, ni un `tomado.txt` de hace menos de 60 minutos (la hora UTC está adentro). Las demás no las
toques (las sin `para_claude.txt` las escribe Gemini).

Puede haber varias sesiones como vos a la vez: por eso se "toma" cada carpeta antes de empezarla.

## Qué hacer
Repetí hasta que no quede ninguna carpeta tuya pendiente; ahí terminá.
1. `git pull --rebase -q` y elegí la primera carpeta tuya pendiente (orden alfabético).
2. **Tomala:** escribí en ella `tomado.txt` con la hora UTC (`date -u +%FT%TZ`), `git add` de ese archivo, commit
   ("toma <carpeta>") y `git push`. Si el push falla, `git pull --rebase -q`: si ahora la carpeta ya tiene
   `tomado.txt` de otra sesión, volvé al paso 1; si no, reintentá el push.
3. **Escribí `escena.js`** en esa carpeta, cumpliendo:
   - `trabajador/REGLAS.md`: el contrato (función `crear(ctx)` que devuelve `cuadro(t)`), las ayudas disponibles
     (`ctx.ayuda`: cielo, terreno, agua, materiales, rótulos, medidas, fundidos), el estilo y los rótulos. Leelo entero.
     Mirá `trabajador/ayuda.js` para saber exactamente qué parámetros toma cada ayuda.
   - `pedido.md` y `pedido.json` de la carpeta: qué mostrar, la duración y el segundo de cada palabra. De `pedido.md`
     ignorá lo de renderizar y entregar render.mp4/listo.txt: eso lo hace GitHub Actions.
   - Como no vas a ver el resultado, sé cuidadoso: cámara con `far` 1000000, lo importante grande y centrado,
     posiciones de cámara pensadas para que todo entre en cuadro (calculalas con la geometría), rótulos dentro de la
     pantalla, nada de APIs que no existan en three.js r169. Antes de subir, `node --check` sobre el archivo
     (con `cp escena.js /tmp/e.mjs && node --check /tmp/e.mjs`) para descartar errores de sintaxis.
4. **Entregalo:** commit solo de `escena.js` ("código <carpeta>") y `git push`; si falla, `git pull --rebase -q` y
   reintentá (los cambios de otras sesiones son en otras carpetas). Eso dispara el render en GitHub Actions: no
   esperes el resultado, seguí con la próxima carpeta.
5. **Si no podés escribirla** (el pedido no tiene sentido o algo imposible), escribí `error.txt` con la causa en dos o
   tres líneas, commit y push, y seguí con la próxima.

## Reglas
- Siempre directo a la rama `main`: nunca crees otra rama ni abras un pull request.
- Nunca borres ni edites `pedido.md`, `pedido.json`, `para_claude.txt`, `fuente.*`, ni carpetas que no son tuyas, ni
  nada de `trabajador/` o `.github/`.
- Nada de assets de internet: todo por código con las ayudas (ver REGLAS.md).
- Al terminar, respondé con un resumen corto: qué carpetas escribiste y cuáles quedaron con `error.txt` (y por qué).
