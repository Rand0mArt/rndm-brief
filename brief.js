/* Brief RNDM · formulario público. Lee el catálogo de Micelio (brief_catalogo) y manda el brief con brief_recibir.
   Las preguntas por servicio NO viven aquí: salen de campos_brief, igual que la ficha de la app Proyectos. */
(() => {
  'use strict';
  const SUPABASE = 'https://czdialdmmsfiguuxmojr.supabase.co';
  // Llave pública (anon): solo deja llamar brief_catalogo, brief_recibir y subir fotos a briefs/entrantes. Está hecha para ir en la página.
  const LLAVE = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6ZGlhbGRtbXNmaWd1dXhtb2pyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA1OTA0MzcsImV4cCI6MjA4NjE2NjQzN30.-_pYzLDDG5ZdLOoJ-MgfgR0hOC_McYDNUGVvy7nAI_E';
  const GUARDADO = 'rndm-brief-v2';

  // Datos comunes que esta app pregunta con su propio diseño (el resto del catálogo común se pregunta en «Detalles»).
  const COMUNES_PROPIOS = new Set(['cliente', 'contacto', 'titulo', 'objetivo', 'ubicacion', 'fecha_deseada', 'factura', 'presupuesto', 'audiencia',
    'vibe', 'colores', 'referencias', 'activos', 'origen', 'redes', 'publico', 'ejes', 'presupuesto_rango', 'otros_servicios', 'fotos_ref']);
  const EJES = [
    ['Minimalista', 'Menos es más', 'Maximalista', 'Detalle y textura'],
    ['Serio', 'Sobrio, formal', 'Divertido', 'Juguetón, expresivo'],
    ['Clásico', 'Atemporal', 'Moderno', 'De vanguardia'],
    ['Orgánico', 'Suave, natural', 'Geométrico', 'Estructurado'],
    ['Accesible', 'Cercano', 'Premium', 'Exclusivo'],
  ];
  const SENSACIONES = ['Elegante', 'Artesanal', 'Divertido', 'Natural', 'Rudo', 'Tecnológico', 'Vintage', 'Urbano', 'Futurista', 'Orgánico',
    'Poderoso', 'Delicado', 'Oscuro', 'Luminoso', 'Crudo', 'Sofisticado', 'Místico', 'Salvaje', 'Geométrico', 'Mexicano'];
  const COLORES = ['#FF3B30', '#E91E63', '#FF80AB', '#C62828', '#FF6D00', '#FFAB40', '#FFD740', '#F9E79F', '#00C853', '#2E7D32', '#A5D6A7', '#004D40',
    '#6BE3C9', '#00BCD4', '#1F8FC4', '#0026A6', '#283593', '#6200EA', '#9C27B0', '#E6FB5C', '#FFFFFF', '#C6C6C6', '#616161', '#000000',
    '#795548', '#BCAAA4', '#D7B98E', '#8D6E63'];
  const RANGOS = ['Menos de $5,000', '$5,000 a $15,000', '$15,000 a $40,000', '$40,000 a $100,000', 'Más de $100,000', 'Aún no sé'];
  const PLAZOS = [['Lo antes posible', 14], ['En un mes', 30], ['En 2 o 3 meses', 75], ['Sin prisa', null]];
  const ORIGENES = ['Referido', 'Redes', 'Web', 'Otro'];
  // El catálogo está escrito para el equipo; estas etiquetas se le dicen distinto al cliente (la clave en Micelio no cambia).
  const PARA_CLIENTE = { foto_muro: '¿Puedes mandarnos fotos del muro?', acceso: '¿Cómo es el acceso? (altura, andamio, escalera)',
    refs_obra: '¿Tienes fotos o referencias del tema?', rondas: '¿Cuántas rondas de cambios esperas?', sesiones: '¿Cuántas sesiones crees que sean?',
    negocio: '¿A qué se dedica tu negocio?', logo: '¿Ya tienes logo?', textos: '¿Ya tienes los textos?', dominio: '¿Ya tienes dominio?',
    mantenimiento: '¿Quieres mantenimiento mensual?', archivo: '¿Ya tienes el archivo listo?', multi: '¿Son varias piezas?', primero: '¿Es tu primer tattoo?' };

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const pantalla = $('#pantalla');

  let catalogo = window.CATALOGO_RESPALDO;
  let catalogoVivo = false;
  // Estado del brief: lo que se manda a Micelio. Se guarda en el dispositivo mientras la persona llena.
  let S = { paso: 0, tipo: '', otros: [], c: {}, b: {}, ejes: [50, 50, 50, 50, 50], vibe: [], colores: [] };
  let fotos = []; // { archivo, url } (no se guardan en el dispositivo)
  try { const g = JSON.parse(localStorage.getItem(GUARDADO) || 'null'); if (g && typeof g === 'object') S = { ...S, ...g }; } catch { /* sin guardado */ }
  const pre = new URLSearchParams(location.search).get('s');
  const guardar = () => { try { localStorage.setItem(GUARDADO, JSON.stringify(S)); } catch { /* modo privado */ } };

  const PASOS = ['portada', 'servicio', 'proyecto', 'detalles', 'estilo', 'referencias', 'inversion', 'contacto', 'listo'];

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
  const camposTipo = () => catalogo.campos.filter((c) => c.tipo === S.tipo && !c.columna);
  const camposComunesExtra = () => catalogo.campos.filter((c) => !c.tipo && !c.columna && !COMUNES_PROPIOS.has(c.clave));

  /* ---------- piezas ---------- */
  const encabezado = (n, titulo, texto) => `<div class="b-q"><span class="r-eyebrow">${String(n).padStart(2, '0')} · ${esc(PASOS_T[n])}</span><h2>${titulo}</h2>${texto ? `<p>${texto}</p>` : ''}</div>`;
  const PASOS_T = ['', 'Servicio', 'Proyecto', 'Detalles', 'Estilo', 'Referencias', 'Inversión', 'Contacto'];
  const nav = (sig = 'Siguiente', estrella = false) => `<div class="b-nav"><button type="button" class="ra-btn ra-btn--quiet" data-atras>Atrás</button>
    <button type="submit" class="ra-btn ${estrella ? 'ra-btn--estrella' : 'ra-btn--primary'}" data-sig>${sig}</button></div><div class="b-falta" id="falta" role="alert"></div>`;

  function campo(f, valor, opts = {}) {
    const id = 'f-' + f.clave;
    const req = opts.req ?? false;
    const label = `<label class="ra-field__label" for="${id}">${esc(opts.etiqueta || PARA_CLIENTE[f.clave] || f.etiqueta)}${req ? ' <b>*</b>' : ''}</label>`;
    const ayuda = opts.ayuda ? `<span class="ra-field__help">${esc(opts.ayuda)}</span>` : '';
    const v = esc(valor ?? '');
    const data = `data-k="${esc(f.clave)}" data-grupo="${opts.grupo || 'b'}"`;
    if (f.campo === 'opcion') {
      return `<div class="ra-field" ${req ? 'data-req' : ''}>${label}<div class="b-ops" role="group" aria-label="${esc(f.etiqueta)}">${(f.opciones || []).map((o) =>
        `<button type="button" class="b-op" ${data} data-v="${esc(o)}" aria-pressed="${valor === o}">${esc(o)}</button>`).join('')}</div>${ayuda}</div>`;
    }
    const ph = opts.ph ? ` placeholder="${esc(opts.ph)}"` : '';
    const ac = opts.ac ? ` autocomplete="${opts.ac}"` : '';
    const control = f.campo === 'parrafo'
      ? `<textarea class="ra-input" id="${id}" ${data}${ph} maxlength="3000">${v}</textarea>`
      : `<input class="ra-input" id="${id}" ${data}${ph}${ac} value="${v}" type="${opts.type || (f.campo === 'fecha' ? 'date' : 'text')}"${f.campo === 'numero' ? ' inputmode="decimal"' : ''} maxlength="${opts.max || 300}">`;
    return `<div class="ra-field" ${req ? 'data-req' : ''}>${label}${control}${ayuda}</div>`;
  }
  const valor = (grupo, k) => (grupo === 'c' ? S.c[k] : S.b[k]);

  /* ---------- pasos ---------- */
  const VISTAS = {
    portada: () => `<section class="b-portada"><div class="b-portada__caja r-aura r-aura--fino">
      <img class="b-portada__icono" src="marca/rndm-icono-blanco.svg" alt="">
      <h1>Hablemos de tu proyecto</h1>
      <p>Cuéntanos qué tienes en mente. Entre más claro, mejor la propuesta que te mandamos.</p>
      <button type="submit" class="ra-btn ra-btn--estrella" data-sig>Empezar</button>
      <small>5 minutos · se guarda solo en tu dispositivo</small></div></section>`,

    servicio: () => encabezado(1, '¿Qué necesitas?', 'Elige el servicio principal. Si te interesa algo más, márcalo abajo.') +
      `<div class="b-servicios" role="group" aria-label="Servicio">${catalogo.tipos.map((t) => `<button type="button" class="b-svc" data-tipo="${esc(t.clave)}" style="--c:${esc(t.color)}" aria-pressed="${S.tipo === t.clave}">
        <i class="r-cat r-cat--chico" style="--c:${esc(t.color)}"><img src="${icono(t.clave)}" alt=""></i><span>${esc(t.nombre)}</span></button>`).join('')}</div>
      <div class="b-sub"><div class="ra-field"><span class="ra-field__label">También me interesa (opcional)</span><div class="b-ops">${catalogo.tipos.filter((t) => t.clave !== S.tipo).map((t) =>
        `<button type="button" class="b-op" data-otro="${esc(t.nombre)}" aria-pressed="${S.otros.includes(t.nombre)}">${esc(t.nombre)}</button>`).join('')}</div></div></div>` + nav(),

    proyecto: () => encabezado(2, 'Cuéntanos del proyecto', 'Lo básico para entender qué quieres lograr.') + `<div class="b-campos">
      ${campo({ clave: 'titulo', campo: 'texto', etiqueta: 'Nombre del proyecto o marca' }, S.b.titulo, { ph: 'Ej. Mural Café Volcánico' })}
      ${campo({ clave: 'objetivo', campo: 'parrafo', etiqueta: '¿Qué necesitas lograr?' }, S.b.objetivo, { req: true, ph: 'Qué haces, qué te gustaría y para qué lo necesitas.' })}
      ${campo({ clave: 'publico', campo: 'parrafo', etiqueta: '¿A quién le habla?' }, S.b.publico, { ph: 'Quién lo va a ver o usar. Ej. familias que visitan el centro, clientes de 25 a 40…' })}
      ${campo({ clave: 'ubicacion', campo: 'texto', etiqueta: '¿Dónde?' }, S.c.ubicacion, { grupo: 'c', ph: 'Ciudad o dirección. Si es digital, escribe «en línea».' })}
      <div class="ra-field"><span class="ra-field__label">¿Para cuándo?</span><div class="b-ops">${PLAZOS.map(([t]) => `<button type="button" class="b-op" data-plazo="${esc(t)}" aria-pressed="${S.plazo === t}">${esc(t)}</button>`).join('')}</div></div>
      ${campo({ clave: 'fecha_deseada', campo: 'fecha', etiqueta: 'O una fecha exacta' }, S.b.fecha_deseada)}
    </div>` + nav(),

    detalles: () => {
      const t = tipoDe(S.tipo);
      const propios = camposTipo(), extra = camposComunesExtra();
      return encabezado(3, `Detalles de ${esc(t ? t.nombre : 'tu servicio')}`, 'Lo que necesitamos para cotizar. Lo que no sepas, déjalo en blanco y lo vemos juntos.') +
        `<div class="b-campos">${propios.map((f) => campo(f, S.b[f.clave], { req: f.obligatorio })).join('') || '<p class="ra-field__help">Para este servicio no hay preguntas extra.</p>'}
        ${extra.map((f) => campo(f, S.b[f.clave])).join('')}</div>` + nav();
    },

    estilo: () => encabezado(4, 'Define el vibe', 'Mueve cada barra hacia donde va tu proyecto. No hay respuesta incorrecta.') +
      `<div class="b-campos">${EJES.map(([a, ad, b, bd], i) => `<div class="b-eje"><div class="b-eje__polos"><div>${a}<small>${ad}</small></div><div>${b}<small>${bd}</small></div></div>
        <input class="b-rango" type="range" min="0" max="100" step="5" value="${S.ejes[i]}" data-eje="${i}" aria-label="${a} a ${b}"><div class="b-eje__valor" id="eje${i}">${textoEje(i)}</div></div>`).join('')}
      <div class="ra-field"><span class="ra-field__label">Si fuera una sensación… (hasta 4)</span><div class="b-ops">${SENSACIONES.map((s) =>
        `<button type="button" class="b-op" data-vibe="${esc(s)}" aria-pressed="${S.vibe.includes(s)}">${esc(s)}</button>`).join('')}</div><div class="b-contador" id="nvibe">${S.vibe.length} de 4</div></div>
      <div class="ra-field"><span class="ra-field__label">Colores que te laten (hasta 6)</span><div class="b-paleta">${COLORES.map((c) =>
        `<button type="button" class="b-color" style="--c:${c}" data-color="${c}" aria-pressed="${S.colores.includes(c)}" aria-label="Color ${c}"></button>`).join('')}</div>
        <div class="b-elegidos" id="elegidos"></div></div></div>` + nav(),

    referencias: () => encabezado(5, '¿Tienes referencias?', 'Fotos, links o cuentas que te inspiren. Si es mural o rótulo, sube fotos del muro.') +
      `<div class="b-campos"><label class="b-subir" id="zona"><input type="file" accept="image/jpeg,image/png,image/webp" multiple id="archivos">
        <strong>Sube hasta 5 fotos</strong>JPG, PNG o WEBP</label><div class="b-fotos" id="fotos"></div>
      ${campo({ clave: 'referencias', campo: 'parrafo', etiqueta: 'Links de referencia' }, S.b.referencias, { ph: 'Pinterest, Instagram, sitios que te gusten…' })}
      ${campo({ clave: 'activos', campo: 'texto', etiqueta: '¿Qué material ya tienes?' }, S.b.activos, { ph: 'Logo, fotos, textos, medidas…' })}</div>` + nav(),

    inversion: () => encabezado(6, '¿Cuánto quieres invertir?', 'Para proponerte algo que funcione para los dos. Es un rango, no un compromiso.') +
      `<div class="b-campos">${campo({ clave: 'presupuesto_rango', campo: 'opcion', etiqueta: 'Rango (MXN)', opciones: RANGOS }, S.b.presupuesto_rango)}
      ${campo({ clave: 'factura', campo: 'opcion', etiqueta: '¿Necesitas factura?', opciones: ['Sí', 'No'] }, S.b.factura, { ayuda: 'Con factura el IVA va aparte.' })}</div>` + nav(),

    contacto: () => encabezado(7, '¿Cómo te contactamos?', 'Te mandamos la propuesta por aquí. Con correo o WhatsApp basta.') + `<div class="b-campos">
      ${campo({ clave: 'nombre', campo: 'texto', etiqueta: 'Tu nombre' }, S.c.nombre, { grupo: 'c', req: true, ac: 'name' })}
      ${campo({ clave: 'empresa', campo: 'texto', etiqueta: 'Empresa o marca' }, S.c.empresa, { grupo: 'c', ac: 'organization' })}
      ${campo({ clave: 'telefono', campo: 'texto', etiqueta: 'WhatsApp' }, S.c.telefono, { grupo: 'c', type: 'tel', ac: 'tel', ph: '+52 452 000 0000', max: 40 })}
      ${campo({ clave: 'correo', campo: 'texto', etiqueta: 'Correo' }, S.c.correo, { grupo: 'c', type: 'email', ac: 'email', ph: 'tu@correo.com', max: 200 })}
      ${campo({ clave: 'instagram', campo: 'texto', etiqueta: 'Instagram' }, S.c.instagram, { grupo: 'c', ph: '@tucuenta', max: 120 })}
      ${campo({ clave: 'redes', campo: 'texto', etiqueta: 'Otras redes o web' }, S.b.redes, { ph: 'TikTok, Facebook, sitio web…' })}
      ${campo({ clave: 'ciudad', campo: 'texto', etiqueta: 'Ciudad' }, S.c.ciudad, { grupo: 'c', ac: 'address-level2', max: 120 })}
      ${campo({ clave: 'origen', campo: 'opcion', etiqueta: '¿Cómo nos conociste?', opciones: ORIGENES }, S.c.origen, { grupo: 'c' })}
    </div>` + nav('Enviar brief', true),

    listo: () => `<section class="b-listo"><img class="b-portada__icono" src="marca/rndm-icono-blanco.svg" alt="">
      <h1>¡Listo!</h1><p>Recibimos tu brief. Te contestamos en menos de 24 horas con los siguientes pasos.</p>
      <p style="color:var(--fg-3);font-size:13px">RANDOM Estudio Creativo · Uruapan, Michoacán</p>
      <div class="b-nav" style="justify-content:center"><button type="button" class="ra-btn ra-btn--quiet" data-nuevo>Mandar otro brief</button></div></section>`,
  };

  function textoEje(i) {
    const v = S.ejes[i], [a, , b] = EJES[i];
    if (v <= 15) return a; if (v >= 85) return b;
    if (v < 45) return `Más ${a.toLowerCase()}`; if (v > 55) return `Más ${b.toLowerCase()}`; return 'Al centro';
  }

  /* ---------- pintar ---------- */
  function pintar() {
    const nombre = PASOS[S.paso];
    pantalla.innerHTML = VISTAS[nombre]();
    const n = PASOS.length - 2;
    $('#paso').textContent = S.paso > 0 && S.paso <= n ? `${S.paso} / ${n}` : '';
    $('#barra').style.width = `${Math.min(100, (S.paso / (n + 1)) * 100)}%`;
    if (nombre === 'estilo') pintarColores();
    if (nombre === 'referencias') { pintarFotos(); prepararSubida(); }
    window.scrollTo(0, 0);
    const h = pantalla.querySelector('h1, h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    document.title = `${PASOS_T[S.paso] ? PASOS_T[S.paso] + ' · ' : ''}Brief · RANDOM Estudio Creativo`;
  }

  function pintarColores() {
    const el = $('#elegidos');
    el.innerHTML = S.colores.map((c) => `<button type="button" class="b-elegido" data-quitar="${c}" aria-label="Quitar ${c}"><i style="--c:${c}"></i>${c} ×</button>`).join('') +
      (S.colores.length < 6 ? `<label class="ra-btn ra-btn--chico b-propio">+ Otro color<input type="color" id="propio" value="#6BE3C9"></label>` : '');
    const propio = $('#propio');
    if (propio) propio.addEventListener('change', (e) => { const c = e.target.value.toUpperCase(); if (!S.colores.includes(c) && S.colores.length < 6) { S.colores.push(c); guardar(); pintarColores(); } });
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

  // Reduce la foto a 2000 px de lado mayor en WEBP para no pasar de 8 MB ni gastar datos.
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
      if (!r.ok) throw new Error('No pudimos subir tus fotos. Intenta sin fotos y mándalas por WhatsApp.');
    }
    return `briefs/entrantes/${carpeta}/`;
  }

  /* ---------- validar y mandar ---------- */
  function faltantes() {
    const nombre = PASOS[S.paso], f = [];
    if (nombre === 'servicio' && !S.tipo) f.push('Elige un servicio');
    if (nombre === 'proyecto' && !String(S.b.objetivo || '').trim()) f.push('Cuéntanos qué necesitas lograr');
    if (nombre === 'contacto') {
      if (!String(S.c.nombre || '').trim()) f.push('Tu nombre');
      const co = String(S.c.correo || '').trim(), te = String(S.c.telefono || '').trim();
      if (!co && !te) f.push('Un correo o WhatsApp');
      if (co && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(co)) f.push('Revisa el correo');
      if (te && !/^\d{8,15}$/.test(te.replace(/\D/g, ''))) f.push('Revisa el WhatsApp (10 dígitos)');
    }
    return f;
  }
  function marcarFaltantes(f) {
    pantalla.querySelectorAll('.ra-field--falta').forEach((x) => x.classList.remove('ra-field--falta'));
    if (!f.length) { $('#falta') && ($('#falta').textContent = ''); return; }
    $('#falta').textContent = 'Falta: ' + f.join(', ') + '.';
    pantalla.querySelectorAll('.ra-field[data-req]').forEach((x) => {
      const inp = x.querySelector('[data-k]'); if (!inp) return;
      const v = inp.tagName === 'BUTTON' ? valor(inp.dataset.grupo, inp.dataset.k) : inp.value;
      if (!String(v || '').trim()) x.classList.add('ra-field--falta');
    });
  }

  function armar(fotosRuta) {
    const b = {};
    const permitidas = new Set([...COMUNES_PROPIOS, ...camposTipo().map((c) => c.clave), ...camposComunesExtra().map((c) => c.clave)]);
    for (const [k, v] of Object.entries(S.b)) if (permitidas.has(k) && String(v ?? '').trim()) b[k] = String(v).trim();
    if (!b.fecha_deseada && S.plazo) {
      const dias = (PLAZOS.find(([t]) => t === S.plazo) || [])[1];
      if (dias) { const d = new Date(Date.now() + dias * 864e5); b.fecha_deseada = d.toISOString().slice(0, 10); }
    }
    if (S.ejes.some((v) => v !== 50)) b.ejes = EJES.map(([a, , z], i) => `${a}–${z} ${S.ejes[i]}`).join(' · ');
    if (S.vibe.length) b.vibe = S.vibe.join(', ');
    if (S.colores.length) b.colores = S.colores.join(', ');
    if (S.otros.length) b.otros_servicios = S.otros.join(', ');
    if (S.plazo && !b.fecha_deseada) b.objetivo = (b.objetivo || '') + `\n\nPlazo: ${S.plazo}.`;
    if (fotosRuta) b.fotos_ref = fotosRuta;
    const c = {};
    for (const k of ['nombre', 'empresa', 'correo', 'telefono', 'instagram', 'ciudad', 'ubicacion', 'origen']) if (String(S.c[k] || '').trim()) c[k] = String(S.c[k]).trim();
    return { tipo: S.tipo, ...c, web: $('input[name="web"]').value, brief: b };
  }

  async function enviar(boton) {
    boton.disabled = true; boton.textContent = 'Enviando…';
    try {
      const ruta = await subirFotos();
      await rpc('brief_recibir', { p: armar(ruta) });
      localStorage.removeItem(GUARDADO);
      fotos = []; S = { paso: PASOS.indexOf('listo'), tipo: '', otros: [], c: {}, b: {}, ejes: [50, 50, 50, 50, 50], vibe: [], colores: [] };
      pintar();
    } catch (e) {
      boton.disabled = false; boton.textContent = 'Enviar brief';
      aviso((e && e.message) || 'No pudimos enviar. Tu brief sigue guardado aquí; intenta de nuevo.', true);
    }
  }

  function aviso(texto, error = false) {
    const t = document.createElement('div');
    t.className = 'ra-toast' + (error ? ' ra-toast--error' : ''); t.textContent = texto;
    $('#avisos').appendChild(t); setTimeout(() => t.remove(), 5200);
  }

  /* ---------- eventos ---------- */
  $('#brief').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = faltantes(); marcarFaltantes(f); if (f.length) return;
    if (PASOS[S.paso] === 'contacto') { enviar(e.submitter || pantalla.querySelector('[data-sig]')); return; }
    S.paso = Math.min(S.paso + 1, PASOS.length - 1); guardar(); pintar();
  });

  pantalla.addEventListener('click', (e) => {
    const x = e.target.closest('button'); if (!x) return;
    const d = x.dataset;
    if ('atras' in d) { S.paso = Math.max(0, S.paso - 1); guardar(); pintar(); return; }
    if ('nuevo' in d) { S.paso = 1; guardar(); pintar(); return; }
    if (d.tipo) { S.tipo = d.tipo; S.otros = S.otros.filter((o) => o !== (tipoDe(d.tipo) || {}).nombre); guardar(); pintar(); return; }
    if (d.otro) { S.otros = S.otros.includes(d.otro) ? S.otros.filter((o) => o !== d.otro) : [...S.otros, d.otro]; x.setAttribute('aria-pressed', S.otros.includes(d.otro)); guardar(); return; }
    if (d.plazo) { S.plazo = S.plazo === d.plazo ? '' : d.plazo; pantalla.querySelectorAll('[data-plazo]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.plazo === S.plazo)); guardar(); return; }
    if (d.vibe) {
      if (!S.vibe.includes(d.vibe) && S.vibe.length >= 4) { aviso('Máximo 4. Quita una para elegir otra.'); return; }
      S.vibe = S.vibe.includes(d.vibe) ? S.vibe.filter((v) => v !== d.vibe) : [...S.vibe, d.vibe];
      x.setAttribute('aria-pressed', S.vibe.includes(d.vibe)); $('#nvibe').textContent = `${S.vibe.length} de 4`; guardar(); return;
    }
    if (d.color || d.quitar) {
      const c = d.color || d.quitar;
      if (!S.colores.includes(c) && S.colores.length >= 6) { aviso('Máximo 6 colores.'); return; }
      S.colores = S.colores.includes(c) ? S.colores.filter((v) => v !== c) : [...S.colores, c];
      pantalla.querySelectorAll('[data-color]').forEach((b) => b.setAttribute('aria-pressed', S.colores.includes(b.dataset.color)));
      pintarColores(); guardar(); return;
    }
    if (d.foto) { URL.revokeObjectURL(fotos[+d.foto].url); fotos.splice(+d.foto, 1); pintarFotos(); return; }
    if (d.k && d.v !== undefined) {
      const obj = d.grupo === 'c' ? S.c : S.b;
      obj[d.k] = obj[d.k] === d.v ? '' : d.v;
      x.parentElement.querySelectorAll('[data-k]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === obj[d.k]));
      guardar();
    }
  });

  pantalla.addEventListener('input', (e) => {
    const x = e.target;
    if (x.dataset.eje !== undefined) { S.ejes[+x.dataset.eje] = +x.value; $('#eje' + x.dataset.eje).textContent = textoEje(+x.dataset.eje); guardar(); return; }
    if (x.dataset.k) { (x.dataset.grupo === 'c' ? S.c : S.b)[x.dataset.k] = x.value; guardar(); }
  });

  /* ---------- arranque ---------- */
  (async () => {
    try {
      const c = await rpc('brief_catalogo');
      if (c && Array.isArray(c.tipos) && c.tipos.length) { catalogo = c; catalogoVivo = true; }
    } catch { /* se queda la copia */ }
    if (pre && tipoDe(pre) && !S.tipo) { S.tipo = pre; if (S.paso === 0) S.paso = 0; }
    if (S.paso >= PASOS.indexOf('listo')) S.paso = 0;
    document.documentElement.dataset.catalogo = catalogoVivo ? 'micelio' : 'copia';
    pintar();
  })();
})();
