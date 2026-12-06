# Brief RNDM

Formulario público de brief de RANDOM Estudio Creativo. HTML + JS sin dependencias, con el **RNDM Design System** (`ds/` es copia de `tokens.css`, `bundle.css` y `bundle.js` del DS; actualizar si cambia el DS).

- Las preguntas por servicio salen de Micelio (`public.brief_catalogo()` → `tipos_proyecto` + `campos_brief`), las mismas que usa la ficha de la app Proyectos. Si Micelio no responde, usa `catalogo-respaldo.js`.
- Al enviar llama `public.brief_recibir(p)`: crea el contacto (si no existe por correo o teléfono), la oportunidad en etapa **Oportunidad** con su brief y una tarea para Blue para el día siguiente.
- Fotos de referencia (hasta 5) se comprimen a WEBP y se suben al bucket privado `briefs/entrantes/<uuid>/`.
- v2 (6 dic): 5 pasos (servicio de un toque, idea, lo práctico, vibe, tú). Casi todo son opciones; preguntas para el artista: historia, lo que debe aparecer, lo que NO quiere, a quién le habla, ejes de estilo, sensaciones, colores y fotos. Sin rango de inversión. Movimiento del DS: galaxia viva en portada y final, patrón hex quieto en cada encabezado, entrada en cascada, letras barajadas, chispa al enviar.
- `?s=<clave>` preselecciona el servicio, p. ej. `?s=muralismo`, `?s=tatuaje`.
- El avance se guarda en el dispositivo (localStorage) hasta enviar.

Requiere la migración 090 de `micelio-db`.
