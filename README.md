# anim3d-gemini

Cola de animaciones 3D que se hacen gratis: `video.py` deja un pedido por carpeta (`pedido.md`, `pedido.json`,
`fuente.*`), y GitHub Actions (`.github/workflows/render.yml`) hace cada una en su propia máquina, todas a la vez:

1. Gemini (clave gratis de Google AI Studio; de reserva, modelos gratis de OpenRouter) escribe `escena.js`.
2. El trabajador (`trabajador/hacer.mjs`) la prueba en Chromium sin GPU, mira cuadros clave con Gemini y corrige
   (como mucho 3 vueltas por lo que se ve).
3. Renderiza `render.mp4` y deja `listo.txt`. Si no se puede, deja `error.txt` y el pedido pasa a Claude.

Secretos del repositorio: `GEMINI_API_KEY` y `OPENROUTER_API_KEY`.
Opcional (variables de entorno): `GEMINI_MODELOS` / `OPENROUTER_MODELOS` para forzar modelos.
