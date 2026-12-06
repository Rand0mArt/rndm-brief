/* Brief RNDM v2 · formulario público, sin fricción, pensado para lo que necesita el ARTISTA.
   Lee el catálogo de Micelio (brief_catalogo) y manda el brief con brief_recibir.
   Las preguntas por servicio viven en campos_brief (las mismas de la ficha de Proyectos); aquí solo se dicen en lenguaje
   del cliente y, donde se puede, se vuelven opciones de un toque. Movimiento y texturas = RNDM Design System (bundle.js). */
(() => {
  'use strict';
  const SUPABASE = 'https://czdialdmmsfiguuxmojr.supabase.co';
  // Llave pública (anon): solo deja leer el catálogo, mandar un brief y subir fotos a briefs/entrantes. Está hecha para ir en la página.
  const LLAVE = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6ZGlhbGRtbXNmaWd1dXhtb2pyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA1OTA0MzcsImV4cCI6MjA4NjE2NjQzN30.-_pYzLDDG5ZdLOoJ-MgfgR0hOC_McYDNUGVvy7nAI_E';
  const GUARDADO = 'rndm-brief-v3';
  const DS = window.RNDM || {};

  /* ---------- lo que el cliente ve distinto al catálogo del equipo ---------- */
  // No se le pregunta al cliente: lo decide el equipo (rondas: 2 incluidas por T&C) o se llena solo (foto_muro con las fotos).
  const OCULTAS = new Set(['rondas', 'foto_muro', 'audiencia', 'presupuesto']);
  const PARA_CLIENTE = {
    ancho: 'Ancho aproximado (m)', alto: 'Alto aproximado (m)', superficie: '¿Sobre qué superficie?', acceso: '¿Cómo se llega al muro?',
    refs_obra: '¿Tienes fotos o referencias del tema?', sesiones: '¿Cuántas sesiones crees que sean?', negocio: '¿A qué se dedica tu negocio?',
    logo: '¿Ya tienes logo?', textos: '¿Ya tienes los textos?', dominio: '¿Ya tienes dominio?', mantenimiento: '¿Quieres mantenimiento mensual?',
    archivo: '¿Ya tienes el archivo listo?', multi: '¿Son varias piezas?', primero: '¿Es tu primer tattoo?', tamano: 'Tamaño', zona: '¿En qué parte del cuerpo?',
    estilo: 'Estilo de tattoo', tecnica: 'Técnica', soporte: '¿Sobre qué?', piezas: '¿Qué piezas necesitas?', plataforma: '¿Dónde va a vivir?',
    int_ext: '¿Interior o exterior?', medidas: 'Medidas aproximadas', dim_cm: 'Medidas aproximadas (cm)',
  };
  // Texto libre del catálogo que se contesta mejor con un toque. multi = varias; otro = deja escribir.
  const OPCIONES = {
    superficie: { o: ['Concreto o aplanado', 'Ladrillo', 'Tablaroca', 'Madera', 'Metal', 'Vidrio', 'No sé'], otro: true },
    acceso: { o: ['Desde el piso', 'Con escalera', 'Necesita andamio', 'Altura o grúa', 'No sé'] },
    tamano: { o: ['Mini (< 5 cm)', 'Mediano (5 a 15 cm)', 'Grande (15 a 30 cm)', 'XL (30 cm o más)'] },
    zona: { o: ['Antebrazo', 'Brazo', 'Mano', 'Pierna', 'Espalda', 'Pecho', 'Costillas', 'Cuello'], otro: true },
    'tatuaje.estilo': { o: ['Fine line', 'Blackwork', 'Realismo', 'Tradicional', 'Neo-trad', 'Japonés', 'Lettering', 'Lo que recomiende el artista'], multi: true, otro: true },
    tecnica: { o: ['Acrílico', 'Óleo', 'Aerosol', 'Mixta', 'Digital', 'Lo que recomiende el artista'], otro: true },
    soporte: { o: ['Tela', 'Madera', 'Papel', 'Muro'], otro: true },
    piezas: { o: ['Logo', 'Identidad completa', 'Redes sociales', 'Menú', 'Empaque', 'Flyer o cartel', 'Papelería', 'Señalética'], multi: true, otro: true },
    uso: { o: ['Redes sociales', 'Impreso', 'Web', 'En el local'], multi: true, otro: true },
    plataforma: { o: ['Web', 'App de celular', 'Las dos', 'No sé'] },
    productos: { o: ['Playeras', 'Sudaderas', 'Gorras', 'Tote bags', 'Stickers', 'Pósters'], multi: true, otro: true },
    material: { o: ['MDF', 'Acrílico', 'Madera', 'Cartón', 'Piel'], otro: true },
    objeto: { o: ['Tenis', 'Chamarra', 'Patineta', 'Casco', 'Mueble', 'Guitarra'], otro: true },
    'corte_laser.acabado': { o: ['Natural', 'Pintado', 'Barnizado', 'Grabado', 'No sé'], otro: true },
    usuarios: { o: ['Mis clientes', 'Mi equipo', 'Los dos'], otro: true },
    integraciones: { o: ['Pagos en línea', 'WhatsApp', 'Reservas o citas', 'Inventario', 'Facturación', 'Ninguna', 'No sé'], multi: true, otro: true },
    tipografia: { o: ['Elegante (con remates)', 'Moderna (sin remates)', 'Manuscrita', 'Lo que recomiende el artista'], otro: true },
    duracion: { o: ['Unas horas', 'Un día', 'Fin de semana', 'Varios días'], otro: true },
    av: { o: ['Ya hay en la sede', 'Hay que llevarlo', 'No sé'] },
    material_base: { o: ['Piel', 'Tela', 'Mezclilla', 'Madera', 'Metal', 'Plástico'], otro: true },
    'intervencion_personalizada.entrega': { o: ['Lo llevo al estudio', 'Que lo recojan', 'Se hace en sitio'], otro: true },
    'impresion_serigrafia.entrega': { o: ['Recojo en Uruapan', 'Envío nacional'], otro: true },
    espacio: { o: ['Sala', 'Recámara', 'Comedor', 'Oficina', 'Negocio', 'Es regalo'], otro: true },
    envio: { o: ['Recojo en Uruapan', 'Envío nacional', 'Entrega e instalación'], otro: true },
    'obra_original.medidas': { o: ['Chica (hasta 40 cm)', 'Mediana (40 a 80 cm)', 'Grande (80 a 120 cm)', 'Monumental (más de 120 cm)'], otro: true },
    'obra_personalizada.medidas': { o: ['Chica (hasta 40 cm)', 'Mediana (40 a 80 cm)', 'Grande (80 a 120 cm)', 'Monumental (más de 120 cm)'], otro: true },
    horario_obra: { o: ['Mañana', 'Tarde', 'Noche', 'Fines de semana', 'Cualquiera'], multi: true, otro: true },
  };
  // Ejemplos dentro de los campos que siguen siendo texto libre
  const EJEMPLOS = {
    medidas_pieza: 'Ej. 10 × 15 cm', alcance: 'Ej. que mis clientes reserven y paguen en línea', tema: 'Ej. aniversario de la empresa, taller de muralismo…',
    sede: 'Ej. Casa de la Cultura de Uruapan', materiales: 'Ej. pintura fosforescente, pantallas, lonas…', tallas: 'Ej. 10 M y 10 G, negras y blancas',
    ubic_muro: 'Ej. fachada que da a la calle principal', restricciones: 'Ej. solo de noche, sin cerrar la calle…', dedicatoria: 'Ej. «Para mamá, con amor»',
    textos: 'Escríbelos tal cual deben ir', dim_cm: 'Ej. 300 × 80', competidores: 'Nombres o links', negocio: 'Ej. cafetería de especialidad', cantidad: 'Ej. 50',
  };
  // Cada servicio cuenta su propia historia: título, ejemplos, arranques y qué partes del vibe aplican.
  const PERFIL = {
    muralismo: { idea: '¿Cómo imaginas tu mural?', ph: 'Dónde está el muro, qué quieres que cuente, qué te imaginas…', arr: ['Es para mi negocio', 'Es para mi casa', 'Es para un espacio público', 'Es para una marca'], fotos: ['Fotos del muro y referencias', 'Toma o sube fotos del muro completo'] },
    rotulismo: { idea: '¿Qué quieres rotular?', ph: 'Fachada, vitrina, vehículo… qué debe decir y cómo te lo imaginas.', arr: ['Es mi fachada', 'Es una vitrina', 'Es un vehículo', 'Es un letrero'], fotos: ['Fotos del lugar y referencias', 'Toma o sube fotos de la fachada o la superficie'] },
    tatuaje: { personal: true, idea: '¿Qué tattoo traes en mente?', ph: 'La idea, qué significa para ti, si lleva texto o fecha…', arr: ['Es mi primer tattoo', 'Es un cover', 'Tiene un significado especial', 'Quiero algo del artista'], fotos: ['Fotos de la zona y referencias', 'Sube fotos de la zona o de tattoos que te gusten'] },
    obra_original: { idea: '¿Qué obra buscas?', ph: 'Para qué espacio, qué te gustaría sentir al verla, si viste alguna de nuestros artistas…', arr: ['Es para mi casa', 'Es para mi negocio', 'Es un regalo', 'Vi una obra que me gustó'], fotos: ['Fotos del espacio y referencias', 'Sube fotos de dónde va a ir'] },
    obra_personalizada: { personal: true, idea: '¿Qué quieres que pintemos?', ph: 'La persona, mascota o lugar, y el momento que quieres guardar…', arr: ['Es un regalo', 'Es un retrato', 'Es de mi mascota', 'Es de un lugar especial'], fotos: ['Fotos del tema y referencias', 'Sube fotos de la persona, mascota o lugar'] },
    diseno_digital: { idea: '¿Qué necesita tu marca?', ph: 'Qué hace tu negocio, qué quieres lograr y dónde se va a ver…', arr: ['Es una marca nueva', 'Quiero renovar mi imagen', 'Es para redes sociales', 'Es para un lanzamiento'], fotos: ['Referencias visuales', 'Sube marcas o diseños que te gusten'] },
    desarrollo_tecnologico: { idea: '¿Qué quieres construir?', ph: 'Qué problema resuelve, quién lo usa y qué debe poder hacer…', arr: ['Es una página web', 'Es una app', 'Es una herramienta interna', 'Es una experiencia interactiva'], fotos: ['Referencias', 'Sube capturas de apps o sitios que te gusten'], fuera: ['ejes'] },
    corte_laser: { idea: '¿Qué quieres cortar o grabar?', ph: 'Qué pieza es, para qué se usa, si es para vender o regalar…', arr: ['Es para mi negocio', 'Es un regalo', 'Es señalética', 'Es para producir en serie'], fotos: ['Bocetos o referencias', 'Sube tu boceto o fotos de piezas parecidas'], fuera: ['ejes', 'sensaciones'] },
    impresion_serigrafia: { idea: '¿Qué quieres imprimir?', ph: 'Qué producto, para quién y si ya tienes el diseño…', arr: ['Es merch de mi marca', 'Es para un evento', 'Es uniforme', 'Es para vender'], fotos: ['Tu arte o referencias', 'Sube tu diseño o fotos de lo que te gusta'], fuera: ['ejes'] },
    intervencion_personalizada: { idea: '¿Qué quieres intervenir?', ph: 'La pieza, qué quieres que tenga y para qué la vas a usar…', arr: ['Es mío', 'Es un regalo', 'Es para mi marca', 'Es para vender'], fotos: ['Fotos de la pieza y referencias', 'Toma o sube fotos de la pieza'] },
    eventos: { idea: '¿Qué evento tienes en mente?', ph: 'Qué se celebra, quién asiste y qué quieres que pase…', arr: ['Es un festival', 'Es un taller', 'Es un evento de marca', 'Es una exposición'], fotos: ['Fotos de la sede y referencias', 'Sube fotos del lugar o de eventos que te gusten'], fuera: ['ejes', 'colores'] },
  };
  const perfil = () => PERFIL[S.tipo] || {};
  const extras = () => EXTRAS.filter(([k]) => !(perfil().personal && k === 'publico'));
  const vibeTiene = (parte) => !(perfil().fuera || []).includes(parte);
  const opcionesDe = (f) => OPCIONES[`${f.tipo}.${f.clave}`] || OPCIONES[f.clave];

  const EJES = [
    ['Minimalista', 'Menos es más', 'Maximalista', 'Detalle y textura'],
    ['Serio', 'Sobrio, formal', 'Divertido', 'Juguetón, expresivo'],
    ['Clásico', 'Atemporal', 'Moderno', 'De vanguardia'],
    ['Orgánico', 'Suave, natural', 'Geométrico', 'Estructurado'],
    ['Accesible', 'Cercano', 'Premium', 'Exclusivo'],
  ];
  const SENSACIONES = ['Elegante', 'Artesanal', 'Divertido', 'Natural', 'Rudo', 'Tecnológico', 'Vintage', 'Urbano', 'Futurista', 'Orgánico',
    'Poderoso', 'Delicado', 'Oscuro', 'Luminoso', 'Crudo', 'Sofisticado', 'Místico', 'Salvaje', 'Mexicano', 'Nostálgico'];
  // Cierre: invitar a seguir a RNDM. Fuente: formatos RNDM (cotización y presentación 2026).
  const REDES = { instagram: 'https://instagram.com/Rand0mArtStudio', usuario: '@Rand0mArtStudio' };
  const PLAZOS = [['Lo antes posible', 14], ['En un mes', 30], ['En 2 o 3 meses', 75], ['Sin prisa', null]];
  const ORIGENES = ['Me recomendaron', 'Redes', 'Google o web', 'Vi un mural'];
  const ORIGEN_MICELIO = { 'Me recomendaron': 'Referido', Redes: 'Redes', 'Google o web': 'Web', 'Vi un mural': 'Otro' };
  const ARRANQUES = ['Es para mi negocio', 'Es un regalo', 'Es para mi casa', 'Es para un evento', 'Es para una marca nueva'];
  const EXTRAS = [
    ['historia', 'Historia o significado', '¿Qué hay detrás? Un recuerdo, el origen del negocio, algo que quieras contar.', 'parrafo'],
    ['imprescindible', 'Lo que debe aparecer sí o sí', 'Ej. el volcán, el nombre del café, mi perro Lucas…', 'texto'],
    ['evitar', 'Lo que NO quieres', 'Ej. nada de rojo, sin calaveras, nada muy infantil…', 'texto'],
    ['publico', 'A quién le habla', 'Ej. familias que pasean por el centro, clientes de 25 a 40…', 'texto'],
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pantalla = $('#pantalla');
  const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  let catalogo = window.CATALOGO_RESPALDO;
  const nuevo = () => ({ paso: 0, tipo: '', c: {}, b: {}, ejes: [50, 50, 50, 50, 50], vibe: [], colores: [], abiertos: [], plazo: '', factura: false, tono: 170 });
  let S = nuevo();
  let fotos = []; // { archivo, url } (no se guardan en el dispositivo)
  try { const g = JSON.parse(localStorage.getItem(GUARDADO) || 'null'); if (g && typeof g === 'object') S = { ...S, ...g }; } catch { /* sin guardado */ }
  const guardar = () => { try { localStorage.setItem(GUARDADO, JSON.stringify(S)); } catch { /* modo privado */ } };

  const PASOS = ['portada', 'servicio', 'idea', 'detalles', 'vibe', 'tu', 'listo'];
  const RUTA = ['Servicio', 'Idea', 'Detalles', 'Vibe', 'Tú'];
  let fondo = null; // galaxia viva (portada y listo)
  let quieto = false;
  let ultimoTipo = '';

  async function rpc(nombre, cuerpo) {
    const r = await fetch(`${SUPABASE}/rest/v1/rpc/${nombre}`, {
      method: 'POST', headers: { apikey: LLAVE, Authorization: `Bearer ${LLAVE}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo ?? {}),
    });
    const t = await r.text();
    let j = null; try { j = t ? JSON.parse(t) : null; } catch { /* texto */ }
    if (!r.ok) throw new Error((j && (j.message || j.hint)) || 'No pudimos conectar.');
    return j;
  }

  const tipoDe = (clave) => catalogo.tipos.find((t) => t.clave === clave);
  const icono = (clave) => `categorias/cat-${clave.replace(/_/g, '-')}.svg`;
  const camposTipo = () => catalogo.campos.filter((c) => c.tipo === S.tipo && !c.columna && !OCULTAS.has(c.clave));

  /* ---------- piezas ---------- */
  function encabezado(titulo, texto) {
    const i = S.paso - 1;
    return `<header class="b-q"><canvas class="b-textura" aria-hidden="true"></canvas>
      <div class="ra-route b-ruta" style="--n:5" aria-label="Paso ${S.paso} de 5">${RUTA.map((r, k) =>
        `<div class="ra-route__step ra-route__step--${k + 1} ${k < i ? 'is-done' : k === i ? 'is-now' : ''}" style="--v:50%"><i></i><span>${r}</span></div>`).join('')}</div>
      ${S.paso > 1 && tipoDe(S.tipo) ? `<button type="button" class="b-elegido-svc" data-cambiar style="--c:${esc(tipoDe(S.tipo).color)}"><i class="r-cat r-cat--chico" style="--c:${esc(tipoDe(S.tipo).color)}"><img src="${icono(S.tipo)}" alt=""></i>${esc(tipoDe(S.tipo).nombre)}<small>cambiar</small></button>` : ''}
      <h2>${titulo}</h2>${texto ? `<p>${texto}</p>` : ''}</header>`;
  }
  const nav = (sig = 'Siguiente', estrella = false) => `<div class="b-nav"><button type="button" class="ra-btn ra-btn--quiet" data-atras>Atrás</button>
    <button type="submit" class="ra-btn ${estrella ? 'ra-btn--estrella' : 'ra-btn--primary'}" data-sig>${sig}</button></div><div class="b-falta" id="falta" role="alert"></div>`;

  // Opciones de un toque. grupo b = brief, c = contacto. Con multi se guardan separadas por coma.
  function chips(clave, opciones, actual, { grupo = 'b', multi = false, otro = false } = {}) {
    const sel = multi ? String(actual || '').split(', ').filter(Boolean) : [actual];
    const libres = otro ? sel.filter((v) => v && !opciones.includes(v)) : [];
    return `<div class="b-ops" role="group">${opciones.map((o) =>
      `<button type="button" class="b-op" data-k="${esc(clave)}" data-grupo="${grupo}" data-v="${esc(o)}"${multi ? ' data-multi' : ''} aria-pressed="${sel.includes(o)}">${esc(o)}</button>`).join('')}
      ${otro ? `<input class="ra-input b-otro" data-otro="${esc(clave)}" data-grupo="${grupo}"${multi ? ' data-multi' : ''} placeholder="Otro…" value="${esc(libres.join(', '))}" maxlength="200">` : ''}</div>`;
  }

  function campo(f, valor, opts = {}) {
    const id = 'f-' + f.clave;
    const etiqueta = opts.etiqueta || PARA_CLIENTE[f.clave] || f.etiqueta;
    const label = `<label class="ra-field__label" for="${id}">${esc(etiqueta)}${opts.req ? ' <b>*</b>' : ''}</label>`;
    const ayuda = opts.ayuda ? `<span class="ra-field__help">${esc(opts.ayuda)}</span>` : '';
    const grupo = opts.grupo || 'b';
    const op = opts.opciones ? { o: opts.opciones } : opcionesDe(f);
    if (f.campo === 'opcion' || op) {
      let lista = op ? op.o : (f.opciones || []);
      if (!op && lista.length === 2 && lista[0] === 'Sí') lista = [...lista, 'No sé'];
      return `<div class="ra-field" ${opts.req ? 'data-req' : ''}><span class="ra-field__label">${esc(etiqueta)}</span>${chips(f.clave, lista, valor, { grupo, multi: op && op.multi, otro: op && op.otro })}${ayuda}</div>`;
    }
    const v = esc(valor ?? '');
    const data = `data-k="${esc(f.clave)}" data-grupo="${grupo}"`;
    const ejemplo = opts.ph || EJEMPLOS[f.clave];
    const ph = ejemplo ? ` placeholder="${esc(ejemplo)}"` : '';
    const ac = opts.ac ? ` autocomplete="${opts.ac}"` : '';
    const control = f.campo === 'parrafo'
      ? `<textarea class="ra-input" id="${id}" ${data}${ph} maxlength="3000" rows="${opts.filas || 4}">${v}</textarea>`
      : `<input class="ra-input" id="${id}" ${data}${ph}${ac} value="${v}" type="${opts.type || (f.campo === 'fecha' ? 'date' : 'text')}"${f.campo === 'numero' ? ' inputmode="decimal"' : ''} maxlength="${opts.max || 300}">`;
    return `<div class="ra-field" ${opts.req ? 'data-req' : ''}>${label}${control}${ayuda}</div>`;
  }

  /* ---------- pasos ---------- */
  const VISTAS = {
    portada: () => `<section class="b-portada"><div class="b-galaxia" aria-hidden="true"><canvas></canvas></div>
      <div class="b-portada__caja r-entra">
        <img class="b-portada__logo" src="marca/rndm-logotipo-estudio-creativo-blanco.svg" alt="RANDOM Estudio Creativo">
        <h1 data-baraja>Hablemos de tu proyecto</h1>
        <p>Cuéntanos tu idea en 3 minutos. Casi todo es de un toque y lo que no sepas lo vemos juntos.</p>
        <button type="submit" class="ra-btn ra-btn--estrella" data-sig>Empezar</button>
        <small>5 pasos · se guarda solo en tu dispositivo</small></div></section>`,

    servicio: () => encabezado('¿Qué necesitas?', 'Toca el servicio principal.') +
      `<div class="b-servicios r-entra" role="group" aria-label="Servicio">${catalogo.tipos.map((t) => `<button type="button" class="b-svc r-eleva" data-tipo="${esc(t.clave)}" style="--c:${esc(t.color)}" aria-pressed="${S.tipo === t.clave}">
        <i class="r-cat r-cat--chico" style="--c:${esc(t.color)}"><img src="${icono(t.clave)}" alt=""></i><span>${esc(t.nombre)}</span></button>`).join('')}</div>` + nav(),

    idea: () => encabezado(esc(perfil().idea || 'Cuéntanos la idea'), 'Con tus palabras. El artista lo va a leer tal cual.') + `<div class="b-campos r-entra">
      <div class="ra-field" data-req><label class="ra-field__label" for="f-objetivo">¿Qué tienes en mente? <b>*</b></label>
        <div class="b-ops b-ops--chico">${(perfil().arr || ARRANQUES).map((a) => `<button type="button" class="b-op" data-arranque="${esc(a)}">${esc(a)}</button>`).join('')}</div>
        <textarea class="ra-input" id="f-objetivo" data-k="objetivo" data-grupo="b" rows="5" maxlength="3000" placeholder="${esc(perfil().ph || 'Qué quieres lograr, dónde va, qué te imaginas…')}">${esc(S.b.objetivo || '')}</textarea></div>
      ${perfil().personal ? '' : campo({ clave: 'titulo', campo: 'texto' }, S.b.titulo, { etiqueta: 'Nombre del proyecto o marca (opcional)', ph: 'Ej. Café Volcánico' })}
      <div class="ra-field"><span class="ra-field__label">Suma detalles para el artista (opcional)</span>
        <div class="b-ops">${extras().map(([k, l]) => `<button type="button" class="b-op" data-extra="${k}" aria-pressed="${S.abiertos.includes(k)}">+ ${esc(l)}</button>`).join('')}</div></div>
      ${extras().filter(([k]) => S.abiertos.includes(k)).map(([k, l, ph, t]) => campo({ clave: k, campo: t }, S.b[k], { etiqueta: l, ph, filas: 3 })).join('')}
    </div>` + nav(),

    detalles: () => {
      const t = tipoDe(S.tipo);
      return encabezado(`Lo práctico${t ? ` de ${esc(t.nombre)}` : ''}`, 'Para cotizar bien. Lo que no sepas, sáltalo.') +
        `<div class="b-campos r-entra">${camposTipo().map((f) => campo(f, S.b[f.clave])).join('')}
        ${campo({ clave: 'ubicacion', campo: 'texto' }, S.c.ubicacion, { grupo: 'c', etiqueta: '¿Dónde?', ph: 'Ciudad o dirección. Si es digital, «en línea».' })}
        <div class="ra-field"><span class="ra-field__label">¿Para cuándo?</span><div class="b-ops">${[...PLAZOS.map(([p]) => p), 'Fecha exacta'].map((p) =>
          `<button type="button" class="b-op" data-plazo="${esc(p)}" aria-pressed="${S.plazo === p}">${esc(p)}</button>`).join('')}</div>
          ${S.plazo === 'Fecha exacta' ? `<input class="ra-input" type="date" data-k="fecha_deseada" data-grupo="b" value="${esc(S.b.fecha_deseada || '')}" aria-label="Fecha exacta">` : ''}</div>
        </div>` + nav();
    },

    vibe: () => encabezado('El vibe', 'Esto es oro para el artista. Mueve, toca y sube fotos.') +
      `<div class="b-campos r-entra">
      <div class="ra-field"><span class="ra-field__label">${esc((perfil().fotos || [])[0] || 'Fotos de referencia')} (hasta 5)</span>
        <label class="b-subir" id="zona"><input type="file" accept="image/jpeg,image/png,image/webp" multiple id="archivos">
        <strong>${esc((perfil().fotos || [])[1] || 'Sube imágenes que te inspiren')}</strong>JPG, PNG o WEBP</label><div class="b-fotos" id="fotos"></div></div>
      ${!vibeTiene('ejes') ? '' : EJES.map(([a, ad, b, bd], i) => `<div class="b-eje"><div class="b-eje__polos"><div>${a}<small>${ad}</small></div><div>${b}<small>${bd}</small></div></div>
        <input class="b-rango" type="range" min="0" max="100" step="5" value="${S.ejes[i]}" data-eje="${i}" aria-label="${a} a ${b}" style="--p:${S.ejes[i]}%"><div class="b-eje__valor" id="eje${i}">${textoEje(i)}</div></div>`).join('')}
      ${!vibeTiene('sensaciones') ? '' : `<div class="ra-field"><span class="ra-field__label">Si fuera una sensación… (hasta 4)</span><div class="b-ops">${SENSACIONES.map((s) =>
        `<button type="button" class="b-op" data-vibe="${esc(s)}" aria-pressed="${S.vibe.includes(s)}">${esc(s)}</button>`).join('')}</div><div class="b-contador" id="nvibe">${S.vibe.length} de 4</div></div>`}
      ${!vibeTiene('colores') ? '' : `<div class="ra-field"><span class="ra-field__label">Tu paleta (hasta 6 colores)</span>
        <div class="b-mipaleta" id="mipaleta" aria-live="polite"></div>
        <div class="b-espectro"><input type="range" class="b-tono" id="tono" min="0" max="359" value="${S.tono ?? 170}" aria-label="Tono">
          <div class="b-tonos" id="tonos"></div></div>
        <div class="b-paletas__acc"><label class="ra-btn ra-btn--chico ra-btn--quiet b-propio">+ Color exacto<input type="color" id="propio" value="#6BE3C9"></label></div>
        <span class="ra-field__help">Mueve la barra para escoger el tono y toca un color para sumarlo. Toca uno de tu paleta para quitarlo.</span></div>`}
      ${campo({ clave: 'referencias', campo: 'texto' }, S.b.referencias, { etiqueta: 'Links o cuentas que te inspiren (opcional)', ph: 'Pinterest, Instagram…' })}
      </div>` + nav(),

    tu: () => encabezado('¿A quién le contestamos?', 'Te mandamos la propuesta por WhatsApp o correo.') + `<div class="b-campos r-entra">
      ${campo({ clave: 'nombre', campo: 'texto' }, S.c.nombre, { grupo: 'c', req: true, etiqueta: 'Tu nombre', ac: 'name' })}
      ${campo({ clave: 'medio', campo: 'texto' }, S.c.medio, { grupo: 'c', req: true, etiqueta: 'WhatsApp o correo', ph: '452 123 4567 o tu@correo.com', max: 200, ayuda: 'Con uno basta.' })}
      ${campo({ clave: 'instagram', campo: 'texto' }, S.c.instagram, { grupo: 'c', etiqueta: 'Instagram del proyecto o marca (opcional)', ph: '@tucuenta', max: 120 })}
      <div class="ra-field"><button type="button" class="b-switch" data-factura aria-pressed="${S.factura}"><span class="ra-switch ${S.factura ? 'ra-switch--on' : ''}"></span>Necesito factura</button>
        <span class="ra-field__help">Con factura el IVA va aparte.</span></div>
      ${campo({ clave: 'origen', campo: 'opcion' }, S.c.origen, { grupo: 'c', etiqueta: '¿Cómo nos conociste?', opciones: ORIGENES })}
    </div>` + nav('Enviar brief', true),

    listo: () => `<section class="b-portada b-portada--listo"><div class="b-galaxia" aria-hidden="true"><canvas></canvas></div>
      <div class="b-portada__caja b-listo r-entra">
        <svg class="b-check r-traza" viewBox="0 0 64 64" aria-hidden="true"><path pathLength="1" d="M32 4 56 18v28L32 60 8 46V18Z"/><path pathLength="1" style="--i:3" d="M21 33l8 8 15-17"/></svg>
        <h1 data-baraja>Brief recibido</h1>
        <p>Gracias. Te contestamos en menos de 24 horas con los siguientes pasos. Mientras, date una vuelta por lo que hacemos.</p>
        <a class="ra-btn ra-btn--primary b-red" href="${REDES.instagram}" target="_blank" rel="noopener">Síguenos en Instagram <span class="ra-mono">${REDES.usuario}</span></a>
        <div class="b-tambien"><h2 class="b-tambien__titulo">¿Te interesa alguno otro de nuestros servicios?</h2>
          <span class="ra-field__help">Toca uno y armamos otro brief en 3 minutos.</span>
          <div class="b-tambien__lista">${catalogo.tipos.filter((t) => t.clave !== ultimoTipo && t.clave !== 'diseno_editorial').map((t) =>
            `<a class="b-tambien__svc r-eleva" href="?s=${esc(t.clave)}" data-otro-brief="${esc(t.clave)}" style="--c:${esc(t.color)}"><i class="r-cat r-cat--chico" style="--c:${esc(t.color)}"><img src="${icono(t.clave)}" alt=""></i><span>${esc(t.nombre)}</span></a>`).join('')}</div>
          <button type="button" class="ra-btn b-red" data-otra-vez>Hacer otro brief</button>
          <span class="ra-field__help">Obra original y merch de nuestros artistas: en Instagram.</span></div>
        <small>RANDOM Estudio Creativo · Uruapan, Michoacán</small></div></section>`,
  };

  function textoEje(i) {
    const v = S.ejes[i], [a, , b] = EJES[i];
    if (v <= 15) return a; if (v >= 85) return b;
    if (v < 45) return `Más ${a.toLowerCase()}`; if (v > 55) return `Más ${b.toLowerCase()}`; return 'Al centro';
  }

  /* ---------- pintar ---------- */
  function pintar() {
    const nombre = PASOS[S.paso];
    if (fondo) { fondo.detener(); fondo = null; }
    document.body.classList.toggle('en-portada', nombre === 'portada' || nombre === 'listo');
    const svc = tipoDe(S.tipo);
    if (svc && S.paso > 1 && nombre !== 'listo') pantalla.style.setProperty('--svc', svc.color); else pantalla.style.removeProperty('--svc');
    pantalla.innerHTML = VISTAS[nombre]();
    if (quieto) pantalla.querySelectorAll('.r-entra').forEach((x) => x.classList.remove('r-entra'));
    const n = RUTA.length;
    $('#paso').textContent = S.paso > 0 && S.paso <= n ? `${S.paso} / ${n}` : '';
    const g = pantalla.querySelector('.b-galaxia canvas');
    // Galaxia de marca (9B): el único ciclo de la pantalla, igual que el acceso de Proyectos.
    if (g && DS.acceso) { try { fondo = galaxia(g); } catch { /* sin canvas */ } }
    // Textura: patrón hex quieto detrás del encabezado de cada paso (cambia de combinación por paso).
    const tx = pantalla.querySelector('.b-textura');
    if (tx && DS.fondos) { try { DS.fondos.patron(tx, { combinacion: ['marea', 'glaciar', 'cobalto', 'circuito', 'colonia'][S.paso % 5], composicion: 'campo', semilla: 40 + S.paso * 13, vivo: false, densidad: 22 }); } catch { /* sin canvas */ } }
    const h = pantalla.querySelector('[data-baraja]'); if (h && DS.baraja) DS.baraja(h);
    if (nombre === 'vibe') {
      pintarFotos(); prepararSubida();
      if (vibeTiene('colores')) { pintarColores(false); $('#propio').addEventListener('change', (e) => { const c = e.target.value.toUpperCase(); if (!S.colores.includes(c)) sumarColor(c); }); }
    }
    if (quieto) return;
    window.scrollTo(0, 0);
    const t = pantalla.querySelector('h1, h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
    document.title = `${RUTA[S.paso - 1] ? RUTA[S.paso - 1] + ' · ' : ''}Brief · RANDOM Estudio Creativo`;
  }
  function galaxia(canvas) {
    const caja = canvas.parentElement;
    const env = document.createElement('div'); env.className = 'r-acceso b-galaxia__env';
    const f = document.createElement('div'); f.className = 'r-acceso__fondo'; env.appendChild(f); f.appendChild(canvas);
    caja.replaceChildren(env);
    const acc = DS.acceso(env, { semilla: 7 });
    return { detener: () => { const gx = acc.galaxia(); if (gx) gx.detener(); } };
  }

  /* ---------- paleta dinámica ---------- */
  const hex = (h, sat, l) => {
    sat /= 100; l /= 100; const k = (n) => (n + h / 30) % 12, a = sat * Math.min(l, 1 - l);
    const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
    return ('#' + f(0) + f(8) + f(4)).toUpperCase();
  };
  // Armonía de 5 colores alrededor de un tono base (como un círculo cromático de pintor).
  function pintarColores() {
    const mi = $('#mipaleta');
    mi.innerHTML = Array.from({ length: 6 }, (_, i) => S.colores[i]
      ? `<button type="button" class="b-gota" style="--c:${S.colores[i]}" data-quitar="${S.colores[i]}" aria-label="Quitar ${S.colores[i]}"><span>${S.colores[i]}</span></button>`
      : `<span class="b-gota b-gota--vacia" aria-hidden="true"></span>`).join('');
    pintarTonos();
  }
  function pintarTonos() {
    const h = S.tono ?? 170;
    $('#tonos').innerHTML = [[85, 82], [85, 62], [80, 48], [70, 32], [45, 18]].map(([sa, l]) => { const c = hex(h, sa, l);
      return `<button type="button" class="b-color" style="--c:${c}" data-color="${c}" aria-pressed="${S.colores.includes(c)}" aria-label="Sumar ${c}"></button>`; }).join('');
  }
  function sumarColor(c) {
    if (S.colores.includes(c)) { S.colores = S.colores.filter((v) => v !== c); }
    else if (S.colores.length >= 6) { aviso('Máximo 6 colores. Toca uno de tu paleta para quitarlo.'); return; }
    else S.colores = [...S.colores, c];
    guardar(); pintarColores(false);
    const nueva = pantalla.querySelector(`.b-gota[data-quitar="${c}"]`); if (nueva) nueva.classList.add('b-gota--nueva');
  }
  function pintarFotos() {
    $('#fotos').innerHTML = fotos.map((f, i) => `<div class="b-foto"><img src="${f.url}" alt="Referencia ${i + 1}"><button type="button" data-foto="${i}" aria-label="Quitar foto">×</button></div>`).join('');
    $('#zona').style.display = fotos.length >= 5 ? 'none' : '';
  }
  function prepararSubida() {
    const zona = $('#zona');
    $('#archivos').addEventListener('change', (e) => { sumarFotos(e.target.files); e.target.value = ''; });
    zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('is-arrastre'); });
    zona.addEventListener('dragleave', () => zona.classList.remove('is-arrastre'));
    zona.addEventListener('drop', (e) => { e.preventDefault(); zona.classList.remove('is-arrastre'); sumarFotos(e.dataTransfer.files); });
  }
  function sumarFotos(lista) {
    for (const a of lista) { if (fotos.length >= 5) break; if (!/^image\/(jpeg|png|webp)$/.test(a.type)) { aviso('Solo fotos JPG, PNG o WEBP.', true); continue; } fotos.push({ archivo: a, url: URL.createObjectURL(a) }); }
    pintarFotos();
  }

  // Reduce la foto a 2000 px de lado mayor en WEBP: menos de 8 MB y menos datos del cliente.
  async function comprimir(archivo) {
    try {
      const bmp = await createImageBitmap(archivo);
      const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      const b = await new Promise((r) => cv.toBlob(r, 'image/webp', 0.85));
      if (b && b.type === 'image/webp') return { blob: b, ext: 'webp' };
    } catch { /* navegador viejo: se manda como venía */ }
    return { blob: archivo, ext: archivo.type === 'image/png' ? 'png' : archivo.type === 'image/webp' ? 'webp' : 'jpg' };
  }
  async function subirFotos() {
    if (!fotos.length) return null;
    const carpeta = crypto.randomUUID();
    let i = 0;
    for (const f of fotos) {
      i += 1;
      const { blob, ext } = await comprimir(f.archivo);
      const r = await fetch(`${SUPABASE}/storage/v1/object/briefs/entrantes/${carpeta}/${i}.${ext}`, {
        method: 'POST', headers: { apikey: LLAVE, Authorization: `Bearer ${LLAVE}`, 'Content-Type': blob.type || 'image/jpeg' }, body: blob,
      });
      if (!r.ok) throw new Error('No pudimos subir tus fotos. Quítalas y mándalas por WhatsApp.');
    }
    return `briefs/entrantes/${carpeta}/`;
  }

  /* ---------- validar y mandar ---------- */
  const medio = () => {
    const v = String(S.c.medio || '').trim();
    if (!v) return {};
    if (v.includes('@')) return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? { correo: v } : { error: 'Revisa el correo' };
    return /^\d{8,15}$/.test(v.replace(/\D/g, '')) ? { telefono: v } : { error: 'Revisa el WhatsApp (10 dígitos)' };
  };
  function faltantes() {
    const nombre = PASOS[S.paso], f = [];
    if (nombre === 'servicio' && !S.tipo) f.push('Elige un servicio');
    if (nombre === 'idea' && !String(S.b.objetivo || '').trim()) f.push('Cuéntanos la idea');
    if (nombre === 'tu') {
      if (!String(S.c.nombre || '').trim()) f.push('Tu nombre');
      const m = medio();
      if (!m.correo && !m.telefono) f.push(m.error || 'Un WhatsApp o correo');
    }
    return f;
  }
  function marcarFaltantes(f) {
    pantalla.querySelectorAll('.ra-field--falta').forEach((x) => x.classList.remove('ra-field--falta'));
    if (!f.length) { if ($('#falta')) $('#falta').textContent = ''; return; }
    $('#falta').textContent = 'Falta: ' + f.join(', ') + '.';
    pantalla.querySelectorAll('.ra-field[data-req]').forEach((x) => { const inp = x.querySelector('input, textarea'); if (inp && !inp.value.trim()) x.classList.add('ra-field--falta'); });
    const p = pantalla.querySelector('.ra-field--falta .ra-input'); if (p) p.focus();
  }

  function armar(fotosRuta) {
    const permitidas = new Set(['titulo', 'objetivo', 'fecha_deseada', 'referencias', ...EXTRAS.map(([k]) => k), ...camposTipo().map((c) => c.clave)]);
    const b = {};
    for (const [k, v] of Object.entries(S.b)) if (permitidas.has(k) && String(v ?? '').trim()) b[k] = String(v).trim();
    for (const k of EXTRAS.map(([x]) => x)) if (!S.abiertos.includes(k)) delete b[k];
    if (S.plazo !== 'Fecha exacta') delete b.fecha_deseada;
    const dias = (PLAZOS.find(([t]) => t === S.plazo) || [])[1];
    if (dias) b.fecha_deseada = new Date(Date.now() + dias * 864e5).toISOString().slice(0, 10);
    if (S.plazo === 'Sin prisa') b.objetivo = `${b.objetivo || ''}\n\nPlazo: sin prisa.`.trim();
    if (vibeTiene('ejes') && S.ejes.some((v) => v !== 50)) b.ejes = EJES.map(([a, , z], i) => `${a}–${z} ${S.ejes[i]}`).join(' · ');
    if (vibeTiene('sensaciones') && S.vibe.length) b.vibe = S.vibe.join(', ');
    if (vibeTiene('colores') && S.colores.length) b.colores = S.colores.join(', ');
    b.factura = S.factura ? 'Sí' : 'No';
    if (fotosRuta) { b.fotos_ref = fotosRuta; if (S.tipo === 'muralismo') b.foto_muro = 'Sí'; }
    const m = medio();
    const c = { nombre: String(S.c.nombre || '').trim() };
    if (m.correo) c.correo = m.correo; if (m.telefono) c.telefono = m.telefono;
    for (const k of ['instagram', 'ubicacion']) if (String(S.c[k] || '').trim()) c[k] = String(S.c[k]).trim();
    if (S.c.origen) c.origen = ORIGEN_MICELIO[S.c.origen] || 'Otro';
    return { tipo: S.tipo, ...c, web: $('input[name="web"]').value, brief: b };
  }

  async function enviar(boton) {
    const caja = boton.closest('.b-nav');
    const antes = caja.innerHTML;
    caja.innerHTML = DS.cargando ? DS.cargando('Enviando tu brief…') : 'Enviando…';
    caja.classList.add('is-enviando');
    try {
      const ruta = await subirFotos();
      await rpc('brief_recibir', { p: armar(ruta) });
      localStorage.removeItem(GUARDADO);
      fotos.forEach((f) => URL.revokeObjectURL(f.url)); fotos = [];
      ultimoTipo = S.tipo;
      S = { ...nuevo(), paso: PASOS.indexOf('listo') };
      pintar();
    } catch (e) {
      caja.innerHTML = antes; caja.classList.remove('is-enviando');
      aviso((e && e.message) || 'No pudimos enviar. Tu brief sigue guardado aquí; intenta de nuevo.', true);
    }
  }

  function aviso(texto, error = false) {
    if (DS.aviso) { DS.aviso(texto, { error, ms: 4200 }); return; }
    const t = document.createElement('div'); t.className = 'ra-toast' + (error ? ' ra-toast--error' : ''); t.textContent = texto;
    $('#avisos').appendChild(t); setTimeout(() => t.remove(), 4200);
  }

  const avanzar = () => { S.paso = Math.min(S.paso + 1, PASOS.length - 1); guardar(); pintar(); };
  // Repinta el mismo paso sin la entrada en cascada (solo se anima al llegar a un paso).
  const repintarAqui = () => { const y = scrollY; quieto = true; pintar(); quieto = false; scrollTo(0, y); };

  /* ---------- eventos ---------- */
  $('#brief').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = faltantes(); marcarFaltantes(f); if (f.length) return;
    if (PASOS[S.paso] === 'tu') { enviar(e.submitter || pantalla.querySelector('[data-sig]')); return; }
    avanzar();
  });

  pantalla.addEventListener('click', (e) => {
    const otro = e.target.closest('[data-otro-brief]');
    if (otro) { e.preventDefault(); S = { ...nuevo(), tipo: otro.dataset.otroBrief, paso: 2 }; guardar(); pintar(); return; }
    if (e.target.closest('[data-otra-vez]')) { S = { ...nuevo(), paso: 1 }; guardar(); pintar(); return; }
    if (e.target.closest('[data-cambiar]')) { S.paso = 1; guardar(); pintar(); return; }
    const x = e.target.closest('button'); if (!x) return;
    const d = x.dataset;
    if ('atras' in d) { S.paso = Math.max(0, S.paso - 1); guardar(); pintar(); return; }
    if ('nuevo' in d) { S.paso = 1; guardar(); pintar(); return; }
    if (d.tipo) {
      // Un toque elige y avanza: sin botón de más.
      S.tipo = d.tipo; pantalla.querySelectorAll('[data-tipo]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tipo === S.tipo));
      guardar(); setTimeout(avanzar, reducido() ? 0 : 180); return;
    }
    if (d.arranque) {
      const ta = $('#f-objetivo'); const ya = ta.value.trim();
      ta.value = ya ? (ya.includes(d.arranque) ? ya : `${d.arranque}. ${ya}`) : `${d.arranque}. `;
      S.b.objetivo = ta.value; guardar(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); return;
    }
    if (d.extra) {
      S.abiertos = S.abiertos.includes(d.extra) ? S.abiertos.filter((k) => k !== d.extra) : [...S.abiertos, d.extra];
      guardar(); repintarAqui(); const c = $('#f-' + d.extra); if (c) c.focus(); return;
    }
    if (d.plazo) { S.plazo = S.plazo === d.plazo ? '' : d.plazo; guardar(); repintarAqui(); return; }
    if ('factura' in d) { S.factura = !S.factura; x.setAttribute('aria-pressed', S.factura); x.querySelector('.ra-switch').classList.toggle('ra-switch--on', S.factura); guardar(); return; }
    if (d.vibe) {
      if (!S.vibe.includes(d.vibe) && S.vibe.length >= 4) { aviso('Máximo 4. Quita una para elegir otra.'); return; }
      S.vibe = S.vibe.includes(d.vibe) ? S.vibe.filter((v) => v !== d.vibe) : [...S.vibe, d.vibe];
      x.setAttribute('aria-pressed', S.vibe.includes(d.vibe)); $('#nvibe').textContent = `${S.vibe.length} de 4`; guardar(); return;
    }
    if (d.color || d.quitar) { sumarColor(d.color || d.quitar); return; }
    if (d.foto) { URL.revokeObjectURL(fotos[+d.foto].url); fotos.splice(+d.foto, 1); pintarFotos(); return; }
    if (d.k && d.v !== undefined) {
      const obj = d.grupo === 'c' ? S.c : S.b;
      const caja = x.parentElement;
      if ('multi' in d) {
        const sel = String(obj[d.k] || '').split(', ').filter(Boolean);
        obj[d.k] = (sel.includes(d.v) ? sel.filter((v) => v !== d.v) : [...sel, d.v]).join(', ');
        caja.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', obj[d.k].split(', ').includes(b.dataset.v)));
      } else {
        obj[d.k] = obj[d.k] === d.v ? '' : d.v;
        caja.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === obj[d.k]));
        const otro = caja.querySelector('[data-otro]'); if (otro) otro.value = '';
      }
      guardar();
    }
  });

  pantalla.addEventListener('input', (e) => {
    const x = e.target;
    if (x.id === 'tono') { S.tono = +x.value; guardar(); pintarTonos(); return; }
    if (x.dataset.eje !== undefined) { const i = +x.dataset.eje; S.ejes[i] = +x.value; x.style.setProperty('--p', x.value + '%'); $('#eje' + i).textContent = textoEje(i); guardar(); return; }
    if (x.dataset.otro) {
      const obj = x.dataset.grupo === 'c' ? S.c : S.b, k = x.dataset.otro, caja = x.parentElement;
      const fijos = [...caja.querySelectorAll('[data-v]')].map((b) => b.dataset.v);
      if ('multi' in x.dataset) {
        const sel = String(obj[k] || '').split(', ').filter((v) => fijos.includes(v));
        obj[k] = [...sel, x.value.trim()].filter(Boolean).join(', ');
      } else { obj[k] = x.value; caja.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', 'false')); }
      guardar(); return;
    }
    if (x.dataset.k) { (x.dataset.grupo === 'c' ? S.c : S.b)[x.dataset.k] = x.value; guardar(); }
  });

  /* ---------- arranque ---------- */
  (async () => {
    try {
      const c = await rpc('brief_catalogo');
      if (c && Array.isArray(c.tipos) && c.tipos.length) catalogo = c;
    } catch { /* se queda la copia de respaldo */ }
    const pre = new URLSearchParams(location.search).get('s');
    if (pre && tipoDe(pre) && !S.tipo) S.tipo = pre;
    if (S.paso >= PASOS.indexOf('listo')) S.paso = 0;
    pintar();
  })();
})();
