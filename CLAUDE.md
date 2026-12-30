# Florece — SaaS para spas y estudios de belleza

SaaS multi-inquilino: carta pública + reservas con seña para clientas, back-office
para negocios de belleza (uñas, pestañas, peluquería o spa completo). Nació como un
producto solo de uñas ("Nail Artist") — desde la Fase 3 de spa multi-servicio se
generalizó a cualquier rubro de belleza, con "Florece" como nombre nuevo. El código
(tablas, componentes, variables) sigue en español, sin spanglish. Mobile-first.

**Nota sobre el nombre**: "Florece" y la nueva categorización llegaron en la Fase 3
del plan de spa multi-servicio, elegido por Claude a pedido explícito del dueño
("ponle algún nombre que identifique spa beauty y organización") — no es una
decisión de branding definitiva, el logo/paleta final quedan pendientes de
trabajarse en claude.ai/design como se hizo la primera vez. La carpeta del
proyecto y el repo siguen llamándose "uñas" — no se renombraron (cambiar eso
rompería el link de Vercel, el remoto de git y todas las rutas absolutas
documentadas acá), es solo el nombre de archivo interno, no algo que vea nadie.

Este archivo es el checkpoint del proyecto. Antes de tocar algo, leer la sección
"Progreso" y "Decisiones y trampas" — ahorra tener que releer todo el código.

## Progreso

- [x] Esquema SQL + RLS (`supabase/esquema_inicial.sql`)
- [x] Sistema de diseño (paleta, tipografía, botones, tarjetas) → sincronizado a
      claude.ai/design, proyecto "Nail Artist SaaS — Sistema de Diseño"
      (`diseno-sistema/`)
- [x] Andamiaje Next.js 16 + Tailwind v4 + Supabase conectado (`web/`)
- [x] Landing pública multi-tenant `/[slug]` (hero, servicios, galería
      placeholder, footer con WhatsApp)
- [x] Reserva y seña: modal + RPC `crear_apartado` (valida disponibilidad,
      crea/reusa clienta, crea cita en `pendiente_seña`)
- [x] Login/registro de manicuristas con **usuario + contraseña, sin email
      real** (a pedido del dueño — no quería depender de correos). Por
      dentro Supabase Auth sigue exigiendo un "email", así que se genera uno
      sintético e invisible (`{usuario}@usuarios.uas-login.com`, ver
      `src/lib/autenticacion.ts`); nunca se manda nada ahí. Columna
      `usuario` única en `usuarios_manicuristas`, RPC `usuario_disponible`
      con chequeo en vivo (mismo patrón que `slug_disponible`). Esto además
      resuelve de raíz el problema de SMTP/Resend pendiente — sin emails
      reales no hace falta proveedor de envío para el login. El paso manual
      en el dashboard de Supabase (Authentication → Sign In / Up → Email:
      "Enable Email provider" prendido + "Confirm email" apagado) ya se
      hizo y quedó probado de punta a punta — login y registro nuevo ambos
      caen directo al panel sin pedir confirmación. Ver trampa #23 para el
      detalle de por qué hacía falta.
- [x] Back-office: nav protegida por sesión (`(interno)/layout.tsx`)
- [x] Back-office → Servicios: CRUD completo (crear/editar/activar/borrar)
- [x] Back-office → Agenda: cambiar estado de citas (confirmar seña / completar /
      no asistió / cancelar), link directo a WhatsApp de la clienta
- [x] Back-office → Clientas (CRM): lista + buscador, ficha con alergias/notas
      editables, historial de citas, **LTV automático** (trigger suma
      `monto_total` cuando una cita pasa a `completada`)
- [x] Back-office → Inventario: CRUD, ajuste rápido de stock (±), alerta
      automática de reposición cuando `cantidad_actual <= cantidad_minima_alerta`
- [x] Historial fotográfico / fórmulas de color por visita: tabla
      `notas_visita` + bucket privado de Storage `fotos-clientas` (path
      `{id_manicurista}/{id_cita}/...`), expandible desde el historial de la
      ficha de clienta. Subir, ver (URL firmada) y borrar fotos, todo probado
- [x] Facturación / recibos digitales: botón "Cobrar resto y completar" en
      Agenda (liquida `monto_seña_pagado = monto_total` + marca `completada`
      en una sola acción) → recibo elegante e imprimible en
      `/panel/recibo/[id]` (usa `window.print()`, sin librería de PDF), con
      link de WhatsApp a la clienta. No es compartible sin login todavía —
      ver nota en Decisiones y trampas
- [x] Promociones/cupones: CRUD en `/panel/promociones` (mismo patrón que
      servicios/inventario) + conectado de verdad al flujo de reserva —
      `crear_apartado` valida el código, calcula el descuento
      (`porcentaje`/`monto_fijo`, tope al precio del servicio) y descuenta un
      uso. Nueva RPC pública `validar_codigo_promocional` para la vista
      previa en vivo antes de confirmar.
- [x] **Pulido 1 (a11y/mobile/contraste)**: auditoría real con axe-core sobre
      las 13 pantallas/estados del proyecto en mobile y desktop — 0
      violaciones. Ver "Pulido 1" más abajo.
- [x] **Pulido 2 (detalle visual)**: íconos (lucide-react) en nav, botones de
      acción, formularios y estados vacíos; micro-interacciones (modal con
      animación de entrada, hover con elevación en tarjetas, spinners de
      carga); mini-dashboard con estadísticas reales en `/panel`; fix de zoom
      automático de iOS en inputs; bug real de overflow en Android
      encontrado recién al probar con perfil de dispositivo real (no solo
      ancho de viewport). Ver "Pulido 2" más abajo.
- [x] Programas de lealtad: config por manicurista (activo/visitas por
      premio/descripción del premio) en `/panel/promociones`, debajo del CRUD
      de cupones (no se sumó una 7ma sección a la nav, ver trampa #8).
      Contador `clientas.visitas_completadas` se incrementa en el mismo
      trigger que ya sumaba el LTV (ver trampa #20). Premios disponibles se
      calculan al vuelo (`floor(visitas/objetivo) - premios_canjeados`), sin
      guardar un flag aparte. Barra de progreso + botón "Canjear premio" en
      la ficha de clienta. Probado de punta a punta con citas reales
      completadas vía el botón de Agenda (no solo update directo en la base).
- [x] Fotos reales de la galería: cada manicurista sube/reordena/borra sus
      propias fotos desde `/panel/servicios` (tabla `fotos_galeria` + bucket
      público `fotos-galeria`, patrón calcado de `fotos-clientas` pero
      público en vez de privado). La landing pública (`/[slug]`) muestra
      esas fotos reales cuando existen; si la manicurista no subió ninguna,
      sigue mostrando los gradientes placeholder con el mensaje "Pronto vas
      a poder ver fotos reales…" (fallback automático por longitud de
      `urlsGaleria`, no por flag manual). Reemplaza la entrada anterior que
      esperaba fotos reales *mías* para la cuenta demo — la solución
      correcta para un SaaS multi-tenant es que cada manicurista cargue las
      suyas, no fotos fijas de una sola cuenta.
- [x] Reserva pública con horarios reales en vez de un input de hora libre:
      `modal-reserva.tsx` genera los turnos de inicio que entran completos
      en el horario de atención (09:00–20:00, pasos de 30 min) y no se
      superponen con ningún turno ya ocupado ese día — la clienta elige de
      una lista de botones, no adivina una hora a mano y se entera de si
      está libre recién al confirmar. Estrategia elegida a pedido del
      dueño en vez de automatizar WhatsApp (que necesitaría WhatsApp
      Business API — misma complejidad/costo que las campañas masivas, sin
      justificarse todavía): la clienta interactúa solo con el link
      público, sin necesitar el celular de la manicurista para nada previo
      a la reserva. Probado de punta a punta: reservar un turno de 45 min
      sacó correctamente los dos slots de 30 min que se superponían
      (09:00 y 09:30), no solo el exacto que se eligió.
- [x] Calendario visual en la reserva + bloqueos manuales de agenda:
      evolución del punto anterior — el input de fecha nativo se reemplazó
      por `calendario-disponibilidad.tsx`, un mes navegable donde los días
      sin ningún horario libre aparecen tachados y deshabilitados (la
      clienta ni puede tocarlos, no se entera recién al elegir). Usa la
      RPC nueva `horarios_ocupados_mes` (mismo shape que `horarios_ocupados`
      pero para un mes completo, una sola consulta en vez de una por día) y
      reutiliza la lógica de slots ya existente, ahora movida a
      `src/lib/disponibilidad.ts` para que la comparta el calendario y el
      selector de horario del mismo modal. Del lado de la manicurista:
      tabla `bloqueos_agenda` (día completo o rango de horas, con motivo
      opcional) editable desde `/panel/agenda` (`gestion-bloqueos.tsx`,
      debajo de `gestion-agenda.tsx`, sin ruta ni ítem de nav nuevo —
      trampa #8). `horarios_ocupados`, `horarios_ocupados_mes` y
      `crear_apartado` ahora consideran citas reales **y** bloqueos
      manuales por igual — ni la clienta ve un día bloqueado como
      disponible, ni puede reservar ahí aunque intente forzarlo por API
      directa. Probado de punta a punta: bloqueo de un día completo →
      confirmado que aparece tachado en el calendario público → reserva
      exitosa en un día distinto que sigue libre.
- [x] Aprobación de cuentas por admin: toda manicurista nueva queda
      `pendiente` al registrarse (columna `estado_cuenta` en
      `usuarios_manicuristas`) — no entra al panel ni su carta pública es
      visible hasta que el dueño de la plataforma la aprueba desde `/admin`
      (protegido por `usuarios_manicuristas.es_admin`, no es un rol de
      manicurista). El gate vive en `(interno)/layout.tsx` (muestra
      pantalla de "en revisión"/"rechazada" en vez del panel) y en la RLS
      pública de `usuarios_manicuristas` (`estado_cuenta = 'aprobada'`
      además de tener slug). `crear_apartado` también valida el estado
      como defensa en profundidad. Tarjeta de acceso a `/admin` en
      `/panel` (con contador de pendientes) solo si `es_admin`, en vez de
      sumar un 7mo ítem a la nav (trap #8). Ver trampa #24 — encontré un
      bug real de recursión infinita en RLS al construir esto, no al leer
      el código.
- [x] Personalización de marca: nombre del negocio, teléfono, biografía,
      color de marca y logo, todo editable desde `/panel` (Inicio) — la
      base ya tenía las columnas (`color_marca`, `url_avatar`) desde el
      esquema inicial, solo faltaba la pantalla. `src/components/interno/
      configuracion-negocio.tsx`, reemplaza la tarjeta estática de
      "Negocio" que había antes. El logo se sube al mismo bucket público
      `fotos-galeria` (carpeta `{id}/logo-...`, no una tabla nueva — no
      hace falta reordenar/borrar como las fotos de trabajos, un solo
      campo `url_avatar` alcanza). Dirección de página (`slug_publico`)
      también editable con el mismo chequeo de disponibilidad en vivo que
      el registro, salvo que no se vuelve a pedir si no cambió (si no,
      `slug_disponible` la marca como "ocupada" por chocar contra sí
      misma) y con aviso de que cambiar la URL rompe links viejos.
      El color de marca se aplica en la carta pública sobreescribiendo la
      variable CSS `--color-rosado` en un `<div style={...}>` que envuelve
      todo `[slug]/page.tsx` — Tailwind v4 ya generaba las clases
      (`bg-rosado`, `text-rosado`, etc.) como `var(--color-rosado)`, así
      que sobreescribir la variable en un ancestro alcanza sin tocar cada
      componente público uno por uno. Solo se pisa `--color-rosado` (el
      acento principal); los tonos `-suave` derivados quedan sin tocar por
      ahora (no hay cálculo de tinte automático desde un hex arbitrario,
      quedó fuera de alcance). El logo reemplaza el ícono de Sparkles en
      el header público si está cargado. Probado de punta a punta:
      cambiar nombre + color + subir logo, verificado en la carta pública
      real (color del botón, nombre, logo en el header).
- [x] PWA instalable para las manicuristas (no una app nativa — sin cuenta
      de Apple Developer ni Google Play, ver trampa #25 para el porqué):
      `/panel` se puede "Agregar a inicio" desde Safari (iPhone) o Chrome
      (Android) y queda con ícono propio, pantalla completa, sin la barra
      del navegador. El manifest (`/panel/manifest.webmanifest`) **no** usa
      la convención especial `manifest.ts` de Next.js — esa solo genera un
      único manifest fijo en la raíz de la app, no uno distinto por sesión
      (confirmado con un 404 real al probarlo, no leyendo la doc). Es un
      Route Handler común (`app/(interno)/panel/manifest.webmanifest/
      route.ts`) que lee la sesión activa y devuelve el nombre/logo DE ESA
      manicurista — si subió un logo propio en "Mi negocio" (ver arriba),
      se usa ese; si no, el ícono genérico de la app
      (`public/icono-app-{192,512}.png`, generado con Pillow ya que no hay
      `gh`/ImageMagick en esta máquina pero sí Python+PIL). El nombre de la
      pestaña/título y los meta tags de iOS (`apple-mobile-web-app-*`,
      `apple-touch-icon`) también son dinámicos por sesión vía
      `generateMetadata` en `(interno)/layout.tsx`. Alcance a propósito:
      solo `/panel` (lo que usa la manicurista a diario) — el portal
      público (`/[slug]`) no tiene manifest, las clientas no necesitan
      instalar nada, solo entran al link de vez en cuando.
- [x] Agregar clienta a mano: hasta ahora las clientas solo se creaban
      automáticamente al reservar por el link público (`crear_apartado`
      las crea/reusa por teléfono) — no había forma de cargar una clienta
      existente que no reserva online. Botón "Agregar" en
      `/panel/clientas` (mismo patrón que servicios/inventario), directo
      en `lista-clientas.tsx` sin componente nuevo por lo chico que es.
      Nombre + teléfono, inserta en `clientas` vía RLS normal (la política
      `manicurista_administra_sus_clientas` ya es `for all`, no hizo falta
      tocar la base). Si más tarde esa misma persona reserva online con el
      mismo teléfono, `crear_apartado` la va a reconocer y reusar la fila
      en vez de duplicarla — pero solo si el teléfono coincide texto a
      texto (sin normalización de formato todavía, ni acá ni en el flujo
      de reserva).
- [x] Generador de estados para WhatsApp/redes con QR: sección nueva en
      `/panel/promociones` (`generador-estados.tsx`) — dibuja en un
      `<canvas>` de 1080×1920 (formato historia) el logo o un ícono de
      respaldo, el nombre del negocio, un llamado a la acción, un QR
      (librería `qrcode`, nueva dependencia) que apunta a
      `{origin}/{slug_publico}` y la URL en texto plano abajo del QR para
      quien no pueda escanear. Botones de **Descargar** (`canvas.toBlob` +
      link temporal) y **Compartir** (Web Share API con archivo adjunto,
      solo se muestra si el navegador lo soporta — en el celular abre
      directo el selector nativo de "compartir a WhatsApp Status/
      Instagram"). El logo se carga con `crossOrigin="anonymous"` porque
      viene de Supabase Storage (otro origen) — sin eso el canvas queda
      "tainted" y `toBlob`/`toDataURL` tiran un error de seguridad en vez
      de exportar la imagen; probado de punta a punta con un logo real
      subido (no solo sin logo) para confirmar que el CORS de Supabase
      Storage lo permite. El texto usa las mismas fuentes que el resto de
      la app (Playfair Display + Poppins) — hay que esperar
      `document.fonts.ready` antes de dibujar o el canvas cae a una
      fuente genérica del sistema.
- [x] **Fase 1 de auditoría premium** — 5 mejoras chicas sin bloqueos,
      todas probadas de punta a punta:
      - **Recuperar contraseña**: no hay flujo self-service (no hay email
        real, ver trampa #23) — en vez de eso, un link "¿Olvidaste tu
        contraseña?" en `/ingresar` que abre WhatsApp al número de soporte
        (`src/lib/soporte.ts`, `WHATSAPP_SOPORTE`) con el usuario ya
        completado en el mensaje. El dueño resetea la contraseña a mano
        desde el dashboard de Supabase mientras el volumen sea bajo — el
        propio dueño pidió esta versión simple en vez de un flujo con
        clave `service_role`, que hubiera requerido manejar un secreto
        nuevo sin necesidad real todavía.
      - **Anti-spam en reservas**: `crear_apartado` rechaza el 4to intento
        de un mismo teléfono en 10 minutos ("Estás haciendo muchas
        reservas seguidas..."). Probado con 4 llamadas directas al RPC:
        las primeras 3 pasan, la 4ta se bloquea.
      - **Páginas legales**: `/terminos` y `/privacidad`, contenido real
        (no lorem ipsum) escrito para esta plataforma específica —
        aclaran que no se procesan pagos online y que cada negocio es
        responsable de su propio contenido. Linkeadas en el footer de
        cada carta pública y en el registro ("al crear tu cuenta
        aceptás..."). **No reemplazan una revisión legal real** — son un
        punto de partida razonable, no diseñadas por un abogado.
      - **Política de cancelación**: campo de texto libre opcional
        (`usuarios_manicuristas.politica_cancelacion`), editable en "Mi
        negocio", se muestra en el modal de reserva antes de confirmar.
      - **Exportar datos**: botón de descarga CSV en `/panel/clientas` y
        `/panel/agenda` (`src/lib/csv.ts`, sin librería nueva — separador
        `;` porque Excel en español lo autodetecta mejor que `,`, y BOM
        UTF-8 para que no rompan tildes/ñ al abrir el archivo).
- [x] **Fase 2, ítem 1 — Modo oscuro**: toggle sol/luna en la nav interna
      (`src/components/interno/toggle-tema.tsx`) que guarda la preferencia
      en `localStorage` (clave `tema`) y la aplica como `data-theme="dark"`/
      `"light"` en `<html>`. Un script bloqueante inline en el `<head>` de
      `layout.tsx` lee `localStorage` y fija el atributo ANTES del primer
      paint (sin esto, hay un flash del tema equivocado al cargar). Sin
      preferencia guardada, cae a `prefers-color-scheme` del sistema
      operativo. Paleta oscura completa en `globals.css` (fondo/superficie/
      borde/texto/acentos), aplicada también a la carta pública (hereda el
      tema del navegador de la clienta, no solo del panel de la
      manicurista). Ver trampas #26, #27 y #28 — esta feature encontró tres
      problemas reales (dos de accesibilidad, uno de datos) que no se veían
      con una sola pasada de axe-core "a ojo".
- [x] **Fase 2, ítem 2 — Reportes e ingresos**: tarjeta nueva en `/panel`
      (Inicio), debajo de los 3 tiles de estadística y antes de "Mi
      negocio" (sin ruta ni ítem de nav nuevo, trampa #8). Gráfico de
      barras de los últimos 6 meses de ingresos (`citas_apartados` con
      `estado_cita = 'completada'`) + top 5 servicios más rentables con
      barra de progreso, todo hecho a mano con CSS/flexbox — sin librería
      de gráficos nueva, dado el volumen de datos chico de un salón
      individual. Agregación (`ingresosPorMes`, `topServiciosPorIngreso`)
      en `src/lib/reportes.ts`, separada del componente de presentación
      `src/components/interno/reportes-ingresos.tsx` para poder probarla
      sin renderizar nada. Bug real encontrado al probar con Playwright
      (no leyendo el código): las barras no se veían — `items-end` en el
      contenedor `flex` hacía que cada columna de mes se encogiera a su
      contenido en vez de estirarse a la altura del gráfico, así que el
      `height: X%` de la barra se calculaba contra una altura de 0.
      Arreglado sacando `items-end` del contenedor (stretch por defecto)
      y usando `flex-1` en el envoltorio de la barra en vez de `h-full`.
      Estado vacío (ícono + mensaje) si todavía no hay ninguna cita
      completada, mismo patrón que el resto del proyecto.
- [x] **Fase 2, ítem 3 — Reseñas en la página pública**: tabla nueva
      `resenas` (nombre_clienta, calificación 1-5, comentario, `visible`)
      — la manicurista las carga a mano (por ejemplo, copiando lo que le
      mandan por WhatsApp), no hay formulario público de la clienta
      todavía. CRUD en `/panel/promociones`
      (`gestion-resenas.tsx`, debajo de "Programa de lealtad", sin ruta ni
      ítem de nav nuevo — trampa #8), con selector de estrellas y
      "Ocultar"/"Mostrar" en vez de borrar (igual patrón que
      activar/desactivar de promociones). En la carta pública
      (`seccion-resenas.tsx`) solo se muestran las que están `visible =
      true`, ordenadas por más nuevas primero; **si no hay ninguna
      reseña visible, la sección entera no se renderiza** (no se muestra
      un estado vacío ahí — a diferencia del panel, mostrarle a una
      clienta potencial "todavía no hay reseñas" en una página de
      reservas no ayuda). RLS calcada del patrón de `servicios`/
      `promociones`: `manicurista_administra_sus_resenas` (for all,
      dueña) + `publico_ve_resenas_visibles` (select, `visible = true`,
      sin chequear `estado_cuenta` porque `[slug]/page.tsx` ya filtra
      eso antes de llegar a pedir reseñas). De paso, probando esta
      feature en modo oscuro se encontró un bug real y **pre-existente**
      (no de esta feature): la insignia "Seña S/X" de `tarjeta-
      servicio.tsx` usaba `bg-white/90` fijo en vez de un token de tema,
      así que con `text-texto-primario` (casi blanco en oscuro) el
      texto quedaba casi invisible sobre un fondo casi blanco. Corregido
      a `bg-superficie/90` (sí es tema-consciente). axe-core no lo había
      marcado como violación porque el elemento es semi-transparente
      sobre un degradé — axe lo clasifica como "incompleto" en vez de
      "violación" cuando no puede resolver el color de fondo efectivo
      con certeza, así que quedó invisible a las auditorías anteriores
      hasta que se vio a simple vista en una captura.
- [x] **Fase 2, ítem 4 — Tour guiado**: modal de bienvenida de 5 pasos
      (`tour-bienvenida.tsx`) que aparece en `/panel` la primera vez que
      una manicurista entra — bienvenida, personalizar marca, cargar
      servicios, compartir el link (muestra el slug real si ya lo tiene),
      gestionar la agenda. Botones Anterior/Siguiente + "Omitir" +
      "Empezar" en el último paso, con puntitos de progreso. Columna
      nueva `usuarios_manicuristas.tour_completado` (default `false`) en
      vez de `localStorage`: a diferencia del modo oscuro (que sí es una
      preferencia de dispositivo), completar el tour es estado de
      cuenta — no tendría sentido que lo vuelva a ver si entra desde el
      celular en vez de la compu. Todas las cuentas existentes al
      momento de esta migración se marcaron `tour_completado = true` a
      mano por SQL (no tiene sentido mostrarle el tour a alguien que ya
      usa la app hace meses) — solo las cuentas nuevas lo ven. Probado
      de punta a punta: los 5 pasos, Anterior/Siguiente, "Empezar" cierra
      y persiste en la base, recargar la página no lo vuelve a mostrar.
- [x] **Fase 3 — Notificaciones push reales**: campanita en la nav
      interna (`toggle-notificaciones.tsx`, junto al toggle de tema) para
      activar/desactivar notificaciones del sistema operativo — dos
      eventos avisan: cuenta nueva por aprobar (a los admins) y reserva
      nueva (a la manicurista dueña de esa reserva). Arquitectura, de
      punta a punta:
      - **Service worker** `public/sw.js` (nuevo — antes la PWA
        instalaba sin service worker, solo con el manifest). Escucha
        `push` (muestra la notificación) y `notificationclick` (enfoca o
        abre la pestaña en la URL relevante).
      - **VAPID**: par de claves generado una sola vez con `web-push`
        (nueva dependencia npm) y cargado como secreto — `VAPID_PRIVATE_KEY`
        y `VAPID_SUBJECT` server-only, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
        pública (así tiene que ser, la usa el navegador para suscribirse) —
        en `.env.local` y en Vercel (Production/Preview/Development).
      - **Tabla `suscripciones_push`** (`endpoint`, `p256dh`, `auth`,
        `id_manicurista`): RLS normal, la dueña administra las suyas.
      - **Sin clave `service_role` nueva** (decisión deliberada, mismo
        espíritu que la de recuperar contraseña por WhatsApp en Fase 1):
        en vez de eso, tres RPC `security definer` — mismo patrón que
        `crear_apartado`/`horarios_ocupados` — `suscripciones_para_admins()`,
        `suscripciones_para_manicurista(id)` y
        `eliminar_suscripcion_push(endpoint)`, expuestas a `anon` porque
        se llaman justo después de un registro o de una reserva pública,
        antes de que exista sesión. El compromiso de seguridad es el
        mismo que ya acepta el resto del proyecto para RPCs públicas
        (`get_advisors` ya las marca WARN "anon puede ejecutar" por
        diseño): exponen endpoint/claves de suscripción push, no datos
        de clientas ni nada más sensible.
      - **Dos Route Handlers** (`/api/notificaciones/cuenta-pendiente`,
        `/api/notificaciones/nueva-reserva`) mandan la notificación real
        vía `web-push` desde el servidor (la clave privada nunca sale de
        ahí) y limpian de la base las suscripciones que devuelven
        404/410 (el navegador las dio de baja — ej. desinstaló la app).
        Se llaman con `fetch(...).catch(() => {})` (sin bloquear ni
        romper el flujo principal) justo después de un registro exitoso
        (`registro/page.tsx`) y justo después de `crear_apartado`
        (`modal-reserva.tsx`).
      - **Verificado de punta a punta lo que se puede verificar acá**:
        build y typecheck limpios, axe-core en 0 violaciones con la
        campanita en la nav (claro y oscuro), las dos rutas responden
        bien a payload inválido (400) y a "todavía nadie suscripto"
        (200, sin romper), las 3 RPC probadas directo por SQL (devuelven
        filas, borran filas), y una suscripción de prueba insertada a
        mano confirmó que la ruta intenta mandar el push y NO borra la
        fila si la falla no es un 404/410 real (solo limpia suscripciones
        genuinamente vencidas). **Lo que NO se pudo verificar acá, y
        queda para probar en un dispositivo real**: que la notificación
        realmente aparezca en el celular — ver trampa #31, Chromium sin
        cabeza no soporta la Push API real, ni con perfil persistente ni
        con permisos concedidos por Playwright.
- [x] **Tres botones sueltos, a pedido puntual del dueño**:
      - **"Instalar app"** (`boton-instalar-app.tsx`): tarjeta que aparece
        en `/panel` (Inicio), debajo de "Hola, X", solo si el navegador
        dispara `beforeinstallprompt` (Chrome/Android — en iOS Safari no
        existe esa API, ahí sigue siendo el paso manual del manual). Se
        pidió que apareciera "al terminar de registrarse" — técnicamente
        no se puede: el evento depende de que la página actual tenga un
        manifest enlazado, y `/registro` no lo tiene (el manifest es
        deliberadamente exclusivo de `/panel`, ver trampa #25). Como el
        registro redirige a `/panel` al instante, mostrarlo ahí cumple lo
        mismo en la práctica. Mismo problema de verificación que las
        notificaciones push (trampa #31): Chromium headless no dispara
        `beforeinstallprompt`, así que se confirmó que el componente
        compila, no rompe nada y se auto-oculta correctamente sin el
        evento — no que el navegador realmente lo ofrezca en un
        dispositivo real.
      - **Link público visible + botón "Copiar"** (`enlace-publico.tsx`):
        reemplaza el link de solo texto "Ver mi página pública" — ahora
        muestra la URL completa y tiene un botón que la copia al
        portapapeles con confirmación "¡Copiado!" (2 segundos). Arranca
        mostrando `/slug` (igual en servidor y cliente, evita parpadeo de
        hidratación) y recién en un `useEffect` se completa con
        `window.location.origin` — igual que ya hacía `generador-
        estados.tsx` con el mismo problema.
      - **Botón de ayuda** (`boton-ayuda.tsx`): ícono de "?" en la nav
        interna (primero de los cuatro, junto a campanita/luna/salir),
        abre WhatsApp al mismo número de soporte que ya usaba "¿Olvidaste
        tu contraseña?" (`src/lib/soporte.ts`), con el nombre del negocio
        en el mensaje. También se agregó como link de texto en la
        pantalla de cuenta pendiente/rechazada (`(interno)/layout.tsx`),
        que no tiene nav — es la pantalla donde más falta puede hacer un
        "algo no anda, escribime".
- [ ] Campañas de marketing masivo — decisión pendiente: se evaluó
      email (Resend) vs. WhatsApp Business API, quedó pausado a pedido
      del dueño para más adelante
- [~] Proveedor SMTP propio (Resend): **ya no hace falta para el login** —
      al pasar a usuario + contraseña sin email real (ver arriba), no hay
      ningún correo que mandar en el flujo de auth. Sigue pendiente
      únicamente si en el futuro se agrega algo que sí necesite mandar
      email de verdad (recuperar contraseña, recibos por correo, etc. — hoy
      nada de eso existe). Si aparece esa necesidad: cuenta en resend.com +
      dominio propio verificado, no delegable
- [x] **Spa multi-servicio, Fase 1 — modelo de datos + personal** (primer
      paso de convertir el producto en un spa con pelo/pestañas/uñas, no
      solo uñas — ver el plan completo, con las fases futuras y las
      decisiones de alcance, en `C:\Users\BLACK HOUSE\.claude\plans\
      snug-dazzling-thompson.md`). Decisión de arquitectura clave: **una
      sola cuenta de login por negocio** (la dueña del spa) — las
      empleadas son perfiles internos sin login propio, no rehace RLS en
      ninguna de las 10 tablas existentes. Se puede sumar login propio
      por empleada más adelante sin tirar este diseño.
      - Tabla nueva `personal` (`nombre`, `categoria` — cabello/pestañas/
        uñas/otro —, `url_foto`, `activo`), RLS calcada del resto
        (`auth.uid() = id_negocio`).
      - `servicios` ganó `categoria` (default `'uñas'`, no rompe datos
        viejos) y `id_empleado` (nullable) — qué empleada ofrece ese
        servicio, opcional.
      - `citas_apartados` y `bloqueos_agenda` ganaron `id_empleado`
        (nullable). Un bloqueo sin empleada bloquea todo el negocio
        (como antes); con empleada, solo bloquea a esa persona.
      - `crear_apartado` **no cambió de firma** — en vez de agregar un
        parámetro nuevo, lee `servicios.id_empleado` (ya lo consulta) y
        arma la colisión de horario con eso. Evita la trampa #12 del
        todo para esta función.
      - `horarios_ocupados`/`horarios_ocupados_mes` sí cambiaron de firma
        (`p_id_empleado uuid default null` nuevo) — se hizo `drop
        function` explícito antes de recrearlas (trampa #12), confirmado
        con `pg_get_function_identity_arguments` que no quedó ningún
        overload viejo.
      - Regla de colisión, en las tres funciones: si el servicio/consulta
        no tiene empleada asignada, se comporta **exactamente igual que
        antes** (toda la cuenta es una sola agenda compartida) — así una
        cuenta que nunca carga personal no nota ningún cambio. Con
        empleada asignada, la colisión se acota a esa persona (más los
        bloqueos de cuenta entera, que siguen aplicando a todas).
      - UI: pantalla "Personal" nueva en `/panel/servicios` (arriba de
        Servicios, sin ruta ni ítem de nav nuevo — trampa #8), CRUD con
        activar/desactivar. `gestion-servicios.tsx` suma selector de
        categoría + profesional asignada (el selector de profesional
        solo aparece si ya hay personal cargado). `gestion-agenda.tsx`
        suma tabs de filtro por empleada (solo si hay personal).
        `gestion-bloqueos.tsx` suma selector opcional de empleada.
      - Probado de punta a punta vía RPC directo (más preciso que
        clickear el calendario a ciegas): cuenta sin personal sigue
        chocando horarios exactamente igual que antes; con 2 empleadas
        de prueba y servicios distintos asignados, reservar el mismo
        horario para las dos NO choca, pero reservar dos veces para la
        misma empleada SÍ choca. `get_advisors` sin novedades más allá
        del mismo patrón ya aceptado.
- [x] **Spa multi-servicio, Fase 2 — flujo público**: la carta pública
      ahora agrupa los servicios por categoría (cabello/pestañas/uñas/
      otro) — **solo si hay más de una categoría presente**; con una
      sola (el caso de casi todas las cuentas hoy, todo por defecto
      `'uñas'`) se ve exactamente igual que antes, sin encabezados de
      categoría de más. Cada tarjeta de servicio muestra el nombre de
      la profesional asignada, si tiene una. Sección nueva "Nuestro
      equipo" (`seccion-equipo.tsx`, mismo patrón que `seccion-
      resenas.tsx`: se auto-oculta si no hay personal activo) con
      avatar/foto, nombre y categoría de cada una.
      - **Elegir empleada se infiere del servicio, no hay un selector
        aparte** — como cada `servicios.id_empleado` ya define quién lo
        ofrece (cargado en el panel, Fase 1), la clienta no elige
        empleada explícitamente: reserva el servicio y la empleada
        queda determinada sola. Si dos empleadas ofrecen "lo mismo", el
        negocio carga dos servicios separados (ej. "Manicura — Camila"
        y "Manicura — Vale") — más simple que una relación
        muchos-a-muchos servicio↔personal, suficiente para esta fase.
      - `ModalReserva`/`CalendarioDisponibilidad` ahora mandan
        `servicio.id_empleado` como `p_id_empleado` a `horarios_ocupados`/
        `horarios_ocupados_mes`. `crear_apartado` no necesitó ningún
        cambio de cliente — ya leía `servicios.id_empleado` server-side
        desde la Fase 1.
      - **RLS nueva**: `personal` solo tenía política del dueño (Fase 1,
        a propósito — en ese momento nada la consultaba desde afuera).
        Esta fase sí necesita leerla públicamente (para "Nuestro
        equipo" y resolver nombres en las tarjetas), así que se agregó
        `publico_ve_personal_activo` (select, anon, `activo = true`) —
        mismo patrón que `publico_ve_servicios_activos`.
      - Probado de punta a punta: regresión sin personal (0 cambios
        visibles, 0 violaciones axe), con 2 empleadas de prueba y
        categorías distintas (agrupación visible, tarjetas de equipo,
        nombre de profesional en la tarjeta correcta), y — interceptando
        las requests reales del navegador, no solo por RPC directo —
        confirmado que el servicio de una empleada manda su
        `p_id_empleado` real y un servicio sin asignar manda `null`
        exacto (regresión completa a nivel de UI, no solo de base).
- [x] **Spa multi-servicio, Fase 3 — rebrand parcial + tipo de negocio**:
      - **Nombre nuevo**: "Nail Artist"/"Uñas" → **"Florece"** en los 3
        lugares donde aparecía como marca (`app/layout.tsx` metadata,
        `(publico)/page.tsx` — el placeholder de portada del dominio
        raíz —, y el fallback de `[slug]/page.tsx` cuando el slug no
        existe). Elegido por Claude a pedido explícito ("que
        identifique spa beauty y organización"), **no** es la palabra
        final del dueño — el logo/paleta definitivos quedan para
        claude.ai/design, ver la nota al principio de este archivo.
      - **Texto genérico**: las ~6 strings reales que decían
        "manicurista(s)" en copy visible (`/terminos`, `/privacidad`,
        `/admin`) pasaron a "profesional"/"negocio". **No** se tocó
        ningún identificador de base de datos ni tipo TypeScript
        (`usuarios_manicuristas`, `id_manicurista`, `Manicurista`,
        `idManicurista` como prop, etc.) — eso es un refactor mucho más
        grande y riesgoso (RLS, RPCs, decenas de archivos) que
        deliberadamente quedó fuera de esta fase; ver la exploración
        completa en el plan (`snug-dazzling-thompson.md`) si algún día
        se decide encararlo.
      - **Selector de tipo de negocio al registrarse**: columna nueva
        `usuarios_manicuristas.tipo_negocio` (`cabello`/`pestañas`/
        `uñas`/`spa_completo`, default `'uñas'` para no romper cuentas
        viejas) + selector "¿A qué te dedicás?" en `/registro`, guardado
        vía metadata de Auth igual que `nombre_negocio`/`usuario`
        (`manejar_nuevo_usuario` actualizado para leerlo — mismo
        trigger, sin cambiar su firma). Es **informativo**, no
        restringe qué categorías de servicio puede cargar el negocio
        después.
      - Se usa como categoría sugerida (no forzada) al abrir "Agregar
        servicio" por primera vez: `cabello`/`pestañas`/`uñas` mapean
        directo, `spa_completo` cae en `uñas` por no tener un
        equivalente obvio en `servicios.categoria` (que no tiene un
        valor "de todo", solo `otro` como comodín genérico).
      - Probado de punta a punta: registro real con el selector
        (`tipo_negocio` guardado correcto en la base, cuenta quedó
        `pendiente` como corresponde, cuenta de prueba borrada después
        vía `delete from auth.users` — el cascade se lleva el perfil
        solo), regresión de login normal, 0 violaciones axe en
        `/terminos`/`/privacidad`/`/registro`, y confirmado que
        `manejar_nuevo_usuario` sigue sin `EXECUTE` para `anon`/
        `authenticated` después del `create or replace` (trampa #3).
      - **Manual PDF actualizado en una pasada posterior** (a pedido del
        dueño, no en esta misma sesión de Fase 3): "Guía para
        manicuristas" → "Florece · Guía para profesionales de belleza",
        20 → 22 páginas — se sumaron "Tu equipo" (cargar personal) y
        "Categorías y equipo, para tus clientas" (cómo se ve la
        agrupación por categoría + "Nuestro equipo" en la carta
        pública), más el paso del selector "¿A qué te dedicás?" en el
        registro y una pregunta nueva en el FAQ sobre tener empleadas.
        Logo y paleta definitivos siguen pendientes: arrancar en
        claude.ai/design cuando el dueño tenga tiempo para esa sesión.
        **Actualización posterior**: ver la entrada de Progreso "Marca
        Florece — isotipo + paleta sincronizada", más abajo — ya no
        está totalmente pendiente, hay un primer isotipo real.
- [x] **Renombrar identificadores: manicurista → negocio**, para terminar
      de alinear el código/base con el rebrand de Fase 3 (que a propósito
      había dejado afuera los nombres internos, ver esa entrada). Tabla
      `usuarios_manicuristas` → `usuarios_negocios`; columna
      `id_manicurista` → `id_negocio` en las 9 tablas que la tenían
      (incluida `fotos_galeria`, que se había pasado por alto en la
      primera migración y se corrigió con una segunda); 13 políticas RLS
      renombradas (`manicurista_*` → `negocio_*`); tipos TS `Manicurista`
      → `Negocio`, `SesionManicurista` → `SesionNegocio`; ~215
      reemplazos mecánicos de `idManicurista`/`obtenerManicurista`/
      `PaginaManicurista`/etc. en 35 archivos de `web/src`. Las 6
      políticas de Storage (`manicurista_sube_sus_fotos` y afines) se
      dejaron con el nombre viejo — `alter policy ... rename` sobre
      `storage.objects` tira `must be owner of table objects` con el rol
      disponible acá, y es cosmético/interno, invisible para la app.
      **Encontró un bug real de producción, no solo cosmético**: el
      cuerpo de 6 funciones (`crear_apartado`, `horarios_ocupados`,
      `horarios_ocupados_mes`, `validar_codigo_promocional`,
      `suscripciones_para_manicurista`, `manejar_nuevo_usuario`) seguía
      citando los nombres viejos después del rename de tabla/columnas —
      reservas y altas de cuenta nuevas rotas en producción hasta
      reescribir esas 6 funciones. Ver trampa #32 para el detalle
      completo (por qué pasa, cómo se detecta, y las trampas anidadas de
      grants/nombres de parámetro que salieron al arreglarlo).
      `suscripciones_para_manicurista(uuid)` → `suscripciones_para_negocio(uuid)`
      (cambio de nombre real, no solo de parámetro). Verificado de punta
      a punta con Playwright real (no solo build limpio): registro nuevo
      → cuenta `pendiente` en `usuarios_negocios` (cuenta de prueba
      borrada después), reserva pública completa con calendario real
      (`crear_apartado` interceptado a nivel de red, confirmado
      `p_id_negocio` en el payload, cita creada y borrada después), login
      + navegación de las 6 secciones del panel sin errores de consola,
      `get_advisors(type: security)` sin hallazgos nuevos más allá de los
      WARN ya aceptados de siempre (RPCs `security definer` públicas).
- [x] **Marca Florece — isotipo + paleta sincronizada**: primer isotipo
      real para la plataforma. **No es la decisión de branding definitiva
      del dueño** (ver nota al principio de este archivo) — es un punto
      de partida coherente con la paleta que ya existía, no un rediseño
      desde cero.
      - `public/icono-app.svg` + los 3 PNG (180/192/512, regenerados con
        Python + Pillow, mismo método que la vez anterior) usan el
        isotipo nuevo — es el respaldo genérico del favicon/PWA cuando
        una cuenta no subió su propio logo.
      - **Sistema de diseño sincronizado** (claude.ai/design, proyecto
        "Nail Artist SaaS — Sistema de Diseño", ver Referencia técnica):
        página nueva `fundamentos/marca.html` con el isotipo, tamaños de
        referencia (16 a 160px), la versión lineal de uso inline y guía
        de uso sobre distintos fondos. `fundamentos/paleta-color.html`
        **estaba desactualizada** — todavía mostraba los tonos pastel de
        antes del endurecido WCAG de Pulido 1 y no conocía la separación
        texto/botón del modo oscuro (trampa #28) — se reescribió entera
        para reflejar los tokens reales de `globals.css` (claro y
        oscuro, con un toggle para alternar). `fundamentos/tipografia.html`
        actualizada de "Uñas con carácter"/`$500` a "Florece"/`S/ 50`
        (moneda real del proyecto, soles, no pesos).
      - **Segunda vuelta, a pedido del dueño ("ve al punto 2" —
        profundizar el logo)**: la primera versión (flor geométrica de 5
        pétalos) se reemplazó por un **monograma**: la inicial "F" en
        trazo grueso con un pétalo dorado brotando de la esquina. Antes
        de decidir se exploraron 4 direcciones (flor simétrica, flor
        orgánica, ramita botánica de trazo lineal, monograma),
        renderizadas y comparadas **a tamaño real de favicon (16–32px)**,
        no solo a tamaño grande — ahí se vio que la flor orgánica era
        casi indistinguible de la simétrica y que la ramita de trazo
        fino perdía legibilidad. El dueño eligió el monograma vía
        `AskUserQuestion` después de ver la comparación. Detalle real
        encontrado al aplicarlo: la versión inline monocromática
        (`currentColor` para toda la "F", sin acento) se veía como una
        simple letra suelta, sin nada que la distinga como marca — el
        fix fue mantener el pétalo en el dorado fijo (`#B8935A`) incluso
        en el uso inline/monocromático, solo la "F" toma `currentColor`.
        Componente propio `src/components/icono-marca.tsx` (no un ícono
        de lucide-react — es la marca, no iconografía genérica).
        `fundamentos/marca.html` reescrita con el monograma + una
        sección "Direcciones descartadas" mostrando las 3 alternativas y
        por qué no se eligieron, para que quede el criterio documentado
        y no haya que rehacer la comparación si se retoma el tema.
      - El ícono `Sparkles` (genérico, placeholder) se reemplazó por
        `IconoMarca` en los lugares donde de verdad funciona como marca
        de la plataforma: `encabezado.tsx` (header público),
        `[slug]/page.tsx` (hero), `registro/page.tsx` e
        `ingresar/page.tsx` (pantallas de auth), `recibo/[id]/page.tsx`,
        y la portada del dominio raíz (`(publico)/page.tsx`, que antes
        era texto solo). Los usos decorativos/de categoría de `Sparkles`
        (ícono de categoría "uñas" en
        `seccion-servicios.tsx`/`seccion-equipo.tsx`, paso del tour
        guiado, estados vacíos, nav de "Servicios", generador de
        estados) **no cambiaron** — no son la marca, es iconografía de
        contenido.
      - Verificado con capturas reales (Playwright) del isotipo a varios
        tamaños (incluida la comparación de las 4 direcciones a 32px), de
        la página de marca del sistema de diseño, y de la app real con
        el mark nuevo en el header público, login y la portada del
        dominio raíz — build y typecheck limpios, desplegado a
        producción.
- [x] **"Seña" → "Abono" en todo el copy visible**: "seña" es un término
      argentino que no se usa en Perú (mercado real, moneda en soles) —
      el dueño lo marcó porque sus clientas no lo iban a reconocer.
      Cambiado en la insignia de servicio, el estado de agenda ("Pendiente
      de abono"/"Confirmar abono"), el mensaje de WhatsApp post-reserva,
      el tour guiado y Términos y condiciones. **Los identificadores
      internos no se tocaron a propósito** (`monto_seña`,
      `monto_seña_pagado`, `pendiente_seña` — columnas de la base y tipos
      TS): son invisibles para la clienta y renombrarlos tiene el mismo
      riesgo que ya costó caro en el rename manicurista→negocio (trampa
      #32), sin ningún beneficio visible para nadie.
- [x] **Redes sociales en la carta pública**: `usuarios_negocios` ganó
      `url_instagram`/`url_tiktok`/`url_facebook` (las tres opcionales),
      editables desde "Mi negocio" — acepta `@usuario` o URL completa
      (`src/lib/redes-sociales.ts` normaliza cualquiera de las dos a un
      link real). Se muestran en el footer de la carta pública con
      "¡Seguinos en redes!", solo los íconos de las redes que la dueña
      cargó (mismo patrón de auto-ocultado que reseñas/equipo). El QR
      del generador de estados ya apunta a esa página, así que las
      clientas las ven apenas escanean sin tocar ese componente.
      `src/components/iconos-redes.tsx` — Instagram y Facebook hechos a
      mano (lucide-react no trae íconos de marcas), TikTok usa el ícono
      de nota musical de lucide con label de texto. `CampoConIcono` se
      generalizó para aceptar cualquier componente de ícono, no solo
      `LucideIcon`. **Bug real encontrado al verificar** (no leyendo el
      código): `panel/page.tsx` tenía una lista explícita de columnas
      para "Mi negocio" que no incluía las 3 nuevas — el formulario
      guardaba bien pero mostraba los campos vacíos al recargar la
      página. Mismo patrón que ya pasó antes con selects explícitos que
      quedan desincronizados de un `alter table add column` — conviene
      grepear `nombre_negocio, nombre_completo` (u otro fragmento del
      select) para encontrar todos los lugares que arman el tipo
      `Negocio` completo antes de dar por terminada una columna nueva.
      0 violaciones axe-core en la carta pública con la sección nueva.
- [x] **Calendario visual para bloquear horarios** (reemplaza el
      formulario anterior de `gestion-bloqueos.tsx`, que pedía la fecha
      en un input de texto sin contexto): ahora es un calendario
      mensual navegable (mismo patrón que `calendario-disponibilidad.tsx`,
      el público) — tocás el día directo. Días bloqueados enteros se ven
      en gris; un horario puntual bloqueado (no todo el día) se marca
      con un punto dorado/alerta. Tocar un día abre un panel con los
      bloqueos que ya tiene ese día (cada uno con su botón de borrar), un
      botón de un toque "Bloquear todo el día", y "Bloquear un horario
      puntual" para cargar un rango de horas con motivo/empleada
      opcional sin volver a elegir fecha (ya está fijada por el día
      tocado). Mismas RPCs/tabla `bloqueos_agenda` de siempre, sin
      cambios de esquema.
      - **Token de color nuevo** `--color-bloqueado`/
        `--color-bloqueado-texto` (gris neutro, no cálido como el resto
        de la paleta — el pedido explícito era "gris" para que un día
        bloqueado se lea claramente distinto de cualquier acento de
        marca), definido en los tres lugares de siempre
        (`:root`, `@media (prefers-color-scheme: dark)`, `[data-theme=
        "dark"]`) + registrado en `@theme inline`. Contraste verificado
        con la fórmula de luminancia WCAG: 5.13:1 en los dos modos.
        **No se usaron las clases `dark:` de Tailwind** — este proyecto
        no tiene el variant `dark` configurado contra `[data-theme]`
        (no hay `@custom-variant` en `globals.css`), solo contra
        `prefers-color-scheme` del sistema operativo vía el `@media`
        nativo de Tailwind v4. Usar `dark:bg-gray-700` habría quedado
        atado a la preferencia del sistema operativo en vez del toggle
        manual de tema del panel — se probó, se vio el bug (el gris no
        cambiaba al togglear tema a mano), y se corrigió con un token
        propio antes de dar la feature por terminada.
      - **Bug real de contraste encontrado de paso con axe-core**, no
        relacionado al calendario: las pestañas de filtro por empleada
        en `gestion-agenda.tsx` ("Todas"/nombre de cada una) fallaban
        4.35:1 contra el 4.5:1 requerido en modo claro
        (`text-texto-secundario` sobre `bg-borde/50`). Corregido
        cambiando el texto del estado inactivo a `text-texto-primario`
        (11.67:1, de sobra). Preexistente de la Fase 1 de spa
        multi-servicio, no algo que rompiera esta sesión.
      - Verificado de punta a punta con Playwright: bloquear un día
        completo (aparece gris en el calendario), bloquear un horario
        puntual con motivo (aparece el punto, el panel del día lista
        ambos bloqueos), borrar bloqueos. 0 violaciones axe-core en
        `/panel/agenda` con el calendario abierto, claro y oscuro.
- [x] **Rubros nuevos: costura y barbería**. Costura es una categoría
      más (servicio/personal/tipo de negocio), misma lógica de siempre
      (precio + duración + abono, reserva por horario) — a pedido
      explícito del dueño, sin modelo de pedido/entrega especial.
      Barbería además activa un **tema visual propio** en la carta
      pública cuando `tipo_negocio = 'barberia'`:
      - Poste de barbero francés (rojo/blanco/azul, remates dorados) en
        vez del isotipo floral en el hero; una versión chica (bigote,
        `IconoBigote`) como marca en el header; encabezado del negocio
        en mayúsculas; una franja de bigotes como marca de agua
        decorativa debajo del hero. `src/components/iconos-barberia.tsx`
        — `IconoPosteBarbero` (SVG con `<pattern>` de rayas + `useId()`
        para que el id del pattern no choque si se renderiza más de una
        vez en la página, cosa que un contador de módulo normal no
        garantiza entre servidor y cliente).
      - Color de acento por defecto `#9c2b2b` (rojo de barbería) **solo
        si la dueña todavía no eligió su propio `color_marca`** — el
        color personalizado sigue ganando siempre, esto es nada más el
        punto de partida de una cuenta nueva. Reusa el mecanismo que ya
        existía para pisar `--color-rosado` (Personalización de marca,
        más arriba) — todos los botones/links/acentos de la carta
        pública heredan el tema solos, sin tocar componente por
        componente.
      - `costura`/`barberia` sumados a los check constraints de
        `servicios.categoria`, `personal.categoria` y
        `usuarios_negocios.tipo_negocio`. `Negocio.tipo_negocio` faltaba
        en el tipo TS y en la consulta de `[slug]/page.tsx` — se agregó
        ahí, es donde vive la lógica del tema.
      - Verificado cambiando `tipo_negocio` de la cuenta demo a
        `'barberia'` temporalmente (revertido a `'uñas'` después):
        captura real del hero/header/footer en claro y oscuro, 0
        violaciones axe-core en los dos. Selector "¿A qué te dedicás?"
        del registro muestra Barbería y Costura.
      - **Extendido al panel interno en una pasada posterior** (a pedido
        del dueño — "todo", respondiendo a si el tema debía llegar
        también al back-office): mismo mecanismo de pisar
        `--color-rosado`, esta vez en `(interno)/layout.tsx`, envolviendo
        `<NavInterno/>{children}` en un `<div className="contents"
        style={...}>` — `contents` lo saca de la caja del `flex` de
        `<body>` (no rompe el layout de nav+main como hermanos) pero
        una variable CSS personalizada igual se hereda por DOM, no por
        caja, así que el color llega a todo el panel (nav, botones,
        gráfico de ingresos, "Copiar", etc.) sin tocarlos uno por uno.
        `SesionNegocio` ganó `tipo_negocio`/`color_marca`, que faltaban
        (el layout solo pedía `estado_cuenta, es_admin, nombre_negocio`).
      - **Postres agregado de paso** ("agregas algo de postres también"):
        mismo patrón simple que costura — categoría más, sin tema visual
        propio (a diferencia de barbería). Ícono `CakeSlice` de
        lucide-react.
- [x] **Método de pago (Yape/Plin/Efectivo) en la reserva**: la clienta
      elige cómo va a pagar el abono al reservar — no es un gateway de
      pago real (la plataforma sigue sin procesar pagos en línea, ver
      `/terminos`), es metadata que le dice a la dueña qué esperar.
      `citas_apartados.metodo_pago` (nullable), `crear_apartado` ganó
      `p_metodo_pago` (cambio de firma real → drop + create explícito,
      grants reaplicados a mano, mismo criterio que trampa #12/#32).
      `src/lib/metodo-pago.ts` centraliza etiqueta/ícono/clases,
      compartido entre el modal de reserva, la agenda y el recibo.
      Tokens nuevos `--color-yape`/`--color-plin` (+ "-suave") — no hay
      violeta ni turquesa en el resto de la paleta; efectivo reusa
      `--color-exito`. Visible como insignia en la agenda, en el CSV
      exportado, y como "Pagado con X" en el recibo (el registro de
      "orden ya pagada" que ya existía).
      - **Bug real de producción encontrado en caliente, minutos
        después de este deploy**: el dueño reportó "no me sale nada" al
        intentar reservar. Los logs de Postgres estaban limpios (nada
        llegaba a fallar ahí) — el problema era que el método de pago
        es obligatorio, y si faltaba elegirlo el único indicio era un
        renglón de texto chico arriba del botón de confirmar, sin
        scroll ni resaltado. En un celular real, con el foco puesto en
        el botón, pasaba completamente desapercibido — se sentía como
        que "no pasaba nada". Reproducido en producción con Playwright
        contra la URL real (no localhost) antes de dar el diagnóstico
        por confirmado.
      - **Fix, en la misma pasada** (respondiendo también al pedido de
        que el flujo sea "más detallado" porque a los clientes les
        cuesta): pasos numerados (1 Tus datos, 2 Elegí el día, 3 Elegí
        el horario, 4 Cómo vas a pagar) en `modal-reserva.tsx`; si falta
        el horario o el método de pago, scroll suave hasta esa sección
        + anillo rojo de resaltado (se limpia solo al completarla) + el
        mensaje de error pasa a ser un cartel naranja con ícono en vez
        de una línea de texto suelta. Mismo patrón sirve para cualquier
        campo obligatorio no-nativo que se agregue después (no depender
        de un solo texto chico cerca del submit para avisar qué falta).
      - De paso se corrigió un bug preexistente menor: el botón "Enviar
        comprobante por WhatsApp" aparecía incluso cuando el servicio no
        requería abono (nada que adjuntar) — ahora el CTA y su texto se
        adaptan según si de verdad hay algo que confirmar.
- [x] **Foto por servicio + rubro odontología**. `servicios.url_foto`
      (nullable) — mismo bucket público `fotos-galeria` que ya usan el
      logo del negocio y la galería, ruta
      `{id_negocio}/servicio-{uuid}-{archivo}`, sin política de Storage
      nueva (el patrón de carpeta por dueño ya cubre esto). Subida
      inmediata al elegir el archivo en `gestion-servicios.tsx` (igual
      que el logo en `configuracion-negocio.tsx`), con miniatura en el
      formulario y en cada fila de la lista. En la carta pública,
      `tarjeta-servicio.tsx` muestra la foto real si existe; si no,
      sigue el placeholder de degradé + ícono de siempre (mismo patrón
      de fallback que fotos de galería/logo — nunca un estado roto).
      Odontología: mismo patrón simple que costura/postres, sin tema
      visual propio. `src/components/icono-diente.tsx` a mano (lucide-
      react no tiene ningún ícono de diente), mismo estilo de línea que
      el resto de íconos de categoría — no dos tonos como el poste de
      barbería, que sí es una marca. Verificado con Playwright de punta
      a punta (subida real, miniatura en las tres pantallas, agrupación
      por categoría con Odontología), 0 violaciones axe-core. Foto y
      servicio de prueba borrados de Storage vía la API después
      (`storage.objects.remove()`, no SQL directo — trampa #10).
- [x] **Lógica específica por rubro** ("investiga como profesional de
      cada materia y aplica"): en vez de tratar los 9 rubros como
      idénticos, tres piezas concretas, aditivas y de bajo riesgo —
      pensadas desde qué necesita de verdad cada oficio, no solo
      agregadas a ciegas:
      - **Notas del cliente al reservar**
        (`citas_apartados.notas_clienta`, nullable): cualquier rubro,
        pero clave para costura/postres (talla, sabor, diseño de
        referencia) — campo opcional en `modal-reserva.tsx`, visible en
        la agenda interna (`gestion-agenda.tsx`) y en el CSV exportado.
      - **Retoque sugerido** (`servicios.dias_para_retoque`, nullable):
        pestañas, color de cabello, semipermanente — rubros con ciclo
        real de mantenimiento, no todos lo tienen. Se calcula en
        `ficha-clienta.tsx` desde la última cita **completada** de ese
        servicio (el historial ya viene ordenado del más nuevo al más
        viejo, `.find()` alcanza) + los días configurados; banner
        dorado si es futuro, naranja (`--color-alerta`) si ya venció.
      - **Por encargo** (`servicios.es_por_encargo`, default `false`):
        costura y postres no reservan un horario exclusivo de X
        minutos — la clienta elige una fecha de entrega (input de
        fecha simple, sin calendario de disponibilidad ni grilla de
        horarios) y coordina el horario exacto por WhatsApp.
        `crear_apartado` saltea el chequeo de colisión de horario
        **solo** para estos servicios (envuelto en
        `if not v_servicio.es_por_encargo then ...`) — una modista
        puede tomar varios pedidos con la misma fecha de entrega, no
        son turnos que se pisen entre sí; el chequeo de bloqueos de
        agenda (día cerrado) sigue aplicando igual. `crear_apartado`
        ganó `p_notas_clienta` — mismo criterio de siempre para un
        parámetro nuevo: `drop function` + `create function` explícito
        porque cambia la lista de tipos (trampa #12/#32), grants
        reaplicados a mano (`revoke ... from public` +
        `grant ... to anon, authenticated, service_role`).
      - **Deliberadamente fuera de esta pasada, con motivo declarado al
        usuario antes de tocar código** (no se construyó a ciegas):
        historial médico completo para odontología (plan de
        tratamiento, fichas, consentimientos) — es una categoría de
        datos sensible/regulada distinta al resto, no algo para
        improvisar sin discutirlo primero; y cola de espera en tiempo
        real para walk-ins de barbería — es un tipo de funcionalidad
        distinto (tiempo real, no agenda con horario), no encaja en
        una tarde de trabajo aditivo.
      - Verificado con Playwright de punta a punta: dos pedidos "por
        encargo" para la misma fecha, confirmado en la base que
        **no** chocan (mismo `fecha_hora_inicio` exacto, dos filas
        distintas); notas del cliente visibles en la agenda con su
        insignia de método de pago al lado; retoque sugerido calculado
        y mostrado en la ficha de Camila Rodríguez (dato de demo real,
        `dias_para_retoque` seteado temporalmente y revertido después
        de la captura). 0 violaciones axe-core en las cuatro pantallas
        tocadas (modal de reserva con el flujo por encargo, agenda,
        ficha de clienta, formulario de servicios).
- [x] **Manual PDF actualizado a v4 (25 páginas)**, para reflejar todo lo
      construido en esta sesión que todavía no estaba documentado: los
      nueve rubros (se sumaron barbería/costura/postres/odontología al
      selector de registro), el tema visual automático de barbería, foto
      + "por encargo" + "retoque sugerido" en el formulario de servicios,
      el selector de método de pago (Yape/Plin/Efectivo) en la reserva, y
      el calendario de bloqueos tipo tocar-para-bloquear que reemplazó al
      formulario de fecha por texto. Tres páginas nuevas ("Tu rubro, tu
      estilo", "Cómo cobrás: Yape, Plin o efectivo", "Bloqueá tu agenda
      con un toque") más la actualización de las páginas de registro y de
      carga de servicios, cuatro capturas nuevas (`generar-manual-v4.js`,
      scratch, no vive en el repo — mismo criterio que las versiones
      anteriores), índice y FAQ actualizados, `TOTAL_PAGINAS` recalculado.
      Para la captura del tema de barbería se usó el mismo patrón ya
      establecido de cambiar `tipo_negocio` de la cuenta demo por SQL
      temporalmente y revertirlo enseguida (confirmado con un SELECT
      posterior). Las 25 páginas se revisaron una por una con capturas de
      Playwright antes de dar el PDF por terminado, no solo se generó y
      se asumió que salió bien.
- [x] **Odontología — nota de visita adaptada, versión deliberadamente
      conservadora**: la entrada de Progreso sobre servicios por
      rubro/pago (más arriba) ya había dejado esto afuera a propósito,
      con el motivo explicado antes de tocar código: un historial
      clínico completo (plan de tratamiento, fichas, consentimientos) es
      una categoría de datos sensible/regulada distinta al resto, no
      algo para improvisar. Esta pasada **no** construye eso — reutiliza
      tal cual la infraestructura de `notas_visita` que ya existía para
      uñas/pestañas (misma tabla, mismo bucket privado `fotos-clientas`,
      cero cambios de esquema) y solo cambia el copy del componente
      `NotaVisita` según `tipo_negocio` del negocio: con `'odontologia'`,
      "Fórmula de color" pasa a "Tratamiento realizado", "nota de la
      visita" a "nota de la consulta", y el ícono de paleta a uno de
      estetoscopio (`Stethoscope` de lucide-react); el resto de los
      rubros ve exactamente lo mismo que antes. El campo sigue siendo
      texto libre sin estructura clínica — es una nota de trabajo, no un
      registro médico. `tipo_negocio` se levanta en
      `/panel/clientas/[id]/page.tsx` (consulta aparte a
      `usuarios_negocios`, no se sumó a la que ya traía los datos de
      lealtad para no acoplar dos preocupaciones distintas en una sola
      query) y baja como prop opcional por `FichaClienta` →
      `NotaVisita`. El aviso de "retoque sugerido" (`servicios.
      dias_para_retoque`) no necesitó ningún cambio — ya es genérico por
      diseño y sirve igual de bien para "próximo control" dental que
      para un retoque de semipermanente. Verificado con Playwright +
      axe-core (0 violaciones, claro y oscuro) sobre la ficha de Camila
      Rodríguez con `tipo_negocio` de la cuenta demo cambiado
      temporalmente por SQL y revertido después.
- [x] **Barbería — cola de espera en vivo (walk-ins, no citas)**: la
      misma entrada que dejó afuera odontología también había dejado
      esto afuera, con el motivo explicado antes de tocar código: es un
      tipo de funcionalidad distinto (tiempo real, no agenda con
      horario). Esta pasada sí lo construye. Sección nueva "Cola de
      espera" en `/panel/agenda` (solo si `tipo_negocio` es
      `'barberia'`, debajo de "Bloquear horarios" — sin ruta ni ítem de
      nav nuevo, trampa #8), y una vista pública nueva `/[slug]/fila`
      (con un botón "Unite a la fila" en el hero de la carta pública,
      también solo para barberías) donde el cliente se suma sin
      registrarse y ve su posición en vivo.
      - **Tabla `cola_espera`** (`id_negocio`, `nombre_cliente`,
        `telefono`, `estado` — `esperando`/`atendiendo`/`atendido`/
        `cancelado` —, `creado_en`): deliberadamente **sin**
        `id_empleado` — a diferencia de `servicios`/`citas_apartados`/
        `bloqueos_agenda`, una fila de espera de barbería típica es una
        sola cola compartida ("el que sigue, con el primer barbero que
        se libera"), no una cola por profesional; sumar esa columna sin
        ninguna UI que la use hubiera sido diseñar para un futuro
        hipotético, no para lo pedido. RLS de siempre
        (`negocio_administra_su_cola`, `auth.uid() = id_negocio`) — sin
        política pública de SELECT a propósito, para no exponer
        nombres/teléfonos de toda la fila a cualquier visitante; todo
        el acceso público pasa por RPC `security definer`.
      - **Primer uso de Supabase Realtime en este proyecto** (hasta
        ahora todo era polling manual o recarga). El panel de la dueña
        se suscribe a `postgres_changes` sobre `cola_espera` filtrado
        por `id_negocio` — como es una conexión autenticada y la fila
        pertenece a su propia cuenta, la misma política RLS que ya
        protege la tabla también protege el canal en vivo, sin política
        nueva. Necesitó `alter table cola_espera replica identity full`
        + `alter publication supabase_realtime add table cola_espera`
        en la migración — sin esto el canal no manda nada.
      - **Tres RPC `security definer` nuevas**, mismo patrón que
        `crear_apartado`: `unirse_a_fila` (resuelve el negocio por
        slug, valida `estado_cuenta = 'aprobada'` y `tipo_negocio =
        'barberia'`, inserta y calcula la posición contando filas
        `esperando` con `creado_en` menor o igual), `posicion_en_fila`
        (consultada por **polling cada 5 segundos** desde la vista
        pública — a propósito no es Realtime ahí: el cliente anónimo no
        tiene ninguna política de SELECT sobre la tabla, así que un
        canal en vivo no le serviría de nada sin agregar una política
        pública que expondría la fila entera a cualquiera) y
        `cancelar_mi_turno`. Las tres con el mismo WARN aceptado de
        siempre en `get_advisors` (RPC pública por diseño).
      - El cliente guarda su `id` de turno en `localStorage` (clave
        `florece_fila_{slug}`) para sobrevivir un refresh de página —
        mismo espíritu que otros flujos públicos sin cuenta de este
        proyecto.
      - **Trampa nueva, #33** (ver más abajo): verificar Realtime con
        dos pestañas de Playwright en simultáneo dio falsos negativos
        por timing del propio script, no del producto — quedó
        documentado en detalle ahí porque puede repetirse con cualquier
        feature futura que use Realtime o canales en vivo.
      - Verificado en capas, no con un solo test de punta a punta
        (aprendizaje de la trampa #31 aplicado de nuevo): la RPC
        `unirse_a_fila` y el cálculo de posición, el canal Realtime del
        panel recibiendo altas sin recargar, el `UPDATE` de estado
        persistiendo de verdad en la base, y el polling del cliente
        recogiendo un cambio de estado hecho por fuera (por SQL directo,
        para aislar el polling del resto de la cadena) — cada pieza
        confirmada por separado antes de confiar en la cadena completa.
        0 violaciones axe-core en panel y vista pública, claro y oscuro.
        Datos de prueba (turnos de prueba, `tipo_negocio` de la cuenta
        demo) limpiados/revertidos después.
- [x] **Período de prueba gratis de 7 días**, a pedido puntual del
      dueño (precio real confirmado de paso: **S/100/mes + S/50/año de
      mantenimiento** — ver el PDF de ventas, entrada de Progreso más
      abajo, es donde vive esta info comercial, no en el código).
      `usuarios_negocios.activacion_completa` (`boolean`, default
      `false`). El reloj de la prueba corre desde `creado_en` (el
      registro), no desde la aprobación del admin — así lo pidió el
      dueño explícitamente ("usuarios creados"). **Las cuentas que ya
      existían al momento de la migración se marcaron activadas de
      una** (`update ... set activacion_completa = true` sin `where`,
      mismo criterio que `tour_completado` en su momento) — ningún
      negocio real que ya viene usando Florece se queda afuera de
      golpe.
      - A los 7 días, si nadie activó la cuenta a mano, `(interno)/
        layout.tsx` bloquea el panel con una pantalla nueva ("Tu
        período de prueba terminó") — mismo patrón visual y misma
        posición en el árbol de decisiones que las pantallas de
        `pendiente`/`rechazada` que ya existían ahí, pero sin inventar
        un estado nuevo de `estado_cuenta` (la cuenta sigue
        `aprobada`, solo que la prueba venció). Botón directo a
        WhatsApp (`urlWhatsappSoporte`, mismo número de soporte de
        siempre) con el mensaje ya armado pidiendo activación.
      - `/admin` (`gestion-cuentas.tsx`) suma una insignia por cuenta
        aprobada sin activar ("Prueba: día X/7" en dorado, "Prueba
        vencida" en alerta, calculada en el cliente a partir de
        `creado_en`) y un botón "Activar completo" que pone
        `activacion_completa = true` — mismo patrón de `cambiarEstado`
        ya existente, sin RLS nueva (`admin_actualiza_cualquier_cuenta`
        ya cubre cualquier columna de cualquier cuenta).
      - Verificado de punta a punta con Playwright, no solo por
        SQL: una cuenta de prueba registrada real con `creado_en`
        adelantado 8 días atrás por SQL (no se puede simular tiempo
        real en 8 días, así que se truquea la fecha) → login → bloqueo
        visible, 0 violaciones axe-core en claro y oscuro → un admin de
        prueba la activa desde `/admin` → recargando la misma sesión
        (sin volver a iniciar sesión) el panel entra normal. Cuentas
        reales ya existentes (demo `aurora` y otras cuentas de negocios
        reales que ya estaban en producción) confirmadas sin ningún
        cambio de comportamiento tras la migración. Cuentas y sesiones
        de prueba borradas después (`delete from auth.users`, cascada).
- [x] **Kit de ventas para el equipo comercial (PDF, 30 páginas)**, a
      pedido puntual del dueño — no es documentación de uso como el
      manual de arriba, es material de venta: pitch, 9 buyer personas
      por rubro, recorrido del producto con capturas reales, tabla
      comparativa vs. cuaderno/WhatsApp/plataformas caras, la tabla de
      precio real (**S/100/mes + S/50/año de mantenimiento**, confirmada
      por el dueño para este documento), cómo funciona la prueba de 7
      días, objeciones comunes con respuesta lista, guiones de venta
      completos (WhatsApp, en persona, demo, cierre), y estrategias de
      marketing digital (contenido en redes, prospección activa,
      alianzas con distribuidoras, plantillas de mensajes). **La
      comisión de los vendedores quedó deliberadamente afuera** — el
      dueño todavía no la definió, y el documento se lo dice explícito
      al vendedor en vez de inventar un número.
      - `C:\Users\BLACK HOUSE\Desktop\uñas\Kit de Ventas Florece.pdf`
        (raíz del proyecto, mismo `.gitignore` de `*.pdf` que el manual
        de uso — no es código fuente). Generado con el mismo método
        (HTML + Playwright `page.pdf()`, sin librería de PDF), pero con
        una plantilla y paleta de componentes propia (`plantilla-
        ventas.html`, scratch) distinta a la del manual — es material
        de venta, no una guía paso a paso: tarjetas de objeción/
        respuesta, guiones estilo diálogo, tabla comparativa, checklist
        del proceso de venta, callouts de precio grandes. Reutiliza
        íntegramente las capturas de pantalla ya tomadas para el manual
        v4 y para las features de esta sesión (cola de espera, nota de
        odontología, pantalla de prueba vencida) — no hizo falta volver
        a capturar nada.
      - Verificado página por página con Playwright antes de darlo por
        terminado (no solo generado y asumido): portada, índice,
        recorrido del producto, comparativa, precio, objeciones, guion
        y contraportada revisados uno por uno. Encontrado y corregido
        un desfasaje real de numeración en el índice (las páginas
        separadoras de cada Parte —portadillas— corren el número de
        página real, pero el índice se había escrito antes de contar
        esas portadillas) — mismo tipo de trampa que ya pasó con el
        manual, la lección de "recalcular todos los `pie()` al cambiar
        la estructura" aplica también acá.
- [x] **Cargo extra al cobrar una cita**: `citas_apartados` gana
      `cargo_extra_monto`/`cargo_extra_descripcion` (nullable). En
      "Cobrar resto y completar" (`gestion-agenda.tsx`, ahora con un
      subcomponente `TarjetaCita` con estado propio por tarjeta en vez
      de diccionarios en el padre) hay un link "Agregar cargo extra"
      que abre una mini descripción + monto — se suma a `monto_total` y
      a `monto_seña_pagado` (se liquida todo junto, igual que antes) en
      el mismo `UPDATE`. Se ve como insignia dorada en la tarjeta de la
      agenda y como línea aparte en el recibo (`recibo/[id]/page.tsx`),
      restando el cargo extra de la línea del servicio para no
      duplicar el monto. Sin cambios de RPC — es un `UPDATE` directo
      del panel, mismo patrón que ya usaba `liquidarYCompletar`.
- [x] **Selector real de profesional al reservar** (reemplaza el truco
      de duplicar el servicio por cada empleada, ver Fase 2 de spa
      multi-servicio más arriba): `servicios.id_empleado` (columna
      vieja, un solo empleado) queda sin usarse en este flujo nuevo
      pero **no se borra** — evita repetir la auditoría completa de la
      trampa #32 sobre qué funciones la referencian. La fuente de
      verdad pasa a ser `servicios.ids_empleados uuid[]` (default
      `'{}'`, migrado desde `id_empleado` una sola vez). Sin empleadas
      → sin restricción (como siempre); con una → automático, sin
      pedirle nada a la clienta (mismo comportamiento de hoy); con dos
      o más → la clienta ve un paso nuevo "¿Quién te va a atender?" en
      `modal-reserva.tsx` (entre "Tus datos" y "Elegí el día", con la
      numeración de los pasos siguientes calculada dinámicamente en vez
      de hardcodeada) y elige.
      - `crear_apartado` ganó `p_id_empleado uuid default null` —
        cambio de firma real, `drop function` + `create function`
        explícito (trampa #12/#32) porque agregar un parámetro cambia
        la lista de tipos aunque tenga default. Server-side, si el
        servicio tiene 2+ empleadas, valida que `p_id_empleado` venga y
        que sea una de las asignadas (`raise exception 'Elegí quién te
        va a atender.'` si no) — nunca confía ciegamente en lo que
        manda el cliente. `horarios_ocupados`/`horarios_ocupados_mes`
        **no cambiaron** — ya aceptaban `p_id_empleado` desde la Fase 1
        de spa multi-servicio, solo hizo falta que el frontend les
        pasara el empleado elegido en vez de `servicio.id_empleado`.
      - `gestion-servicios.tsx`: el `<select>` de "Profesional
        (opcional)" pasó a ser un grupo de chips (mismo patrón visual
        que método de pago) donde se puede tocar más de una — con 2+
        tocadas, un aviso les dice "la clienta va a poder elegir".
      - Verificado con una batería de pruebas por RPC directo (más
        preciso que clickear a ciegas) además de Playwright: mismo
        horario con dos empleadas distintas del mismo servicio → **no**
        choca; mismo horario con la misma empleada dos veces → choca;
        sin elegir empleada en un servicio que la exige → rechazado con
        el mensaje claro; un servicio sin ninguna empleada asignada
        sigue reservando exactamente igual que antes (regresión). 0
        violaciones axe-core en el paso nuevo del modal.
- [x] **Actividad por profesional en los reportes de ingresos**:
      extiende `reportes-ingresos.tsx` (Inicio) con una sección nueva
      —oculta si no hay personal cargado, mismo patrón que el resto del
      proyecto— que muestra, por cada empleada, cuántas citas completó
      y cuánto facturó en los últimos 6 meses. `actividadPorEmpleado()`
      en `reportes.ts`, calcada de `topServiciosPorIngreso()` (mismo
      archivo, mismo criterio de agregación pura sin JSX). `CitaReporte`
      ganó `id_empleado`/`personal(nombre)` en el `select` de `/panel`
      (`page.tsx`), que también empezó a traer la lista de `personal`
      completa (antes esa página no la necesitaba para nada).
- [x] **Reservar varios servicios juntos en un solo turno** (ej. uñas +
      pestañas): checkbox "Sumar a una reserva con otro servicio" en
      cada `tarjeta-servicio.tsx` (oculto para servicios "por encargo"
      — no tiene sentido combinarlos con turnos de horario fijo), una
      barra flotante abajo con el conteo/total y "Reservar", que abre
      un modal nuevo (`modal-reserva-combo.tsx`) en vez de reutilizar
      `modal-reserva.tsx` — decisión deliberada para no arriesgar el
      flujo de un solo servicio, que es el 100% del uso real hoy.
      - **Los servicios arrancan todos a la MISMA hora**, no uno atrás
        del otro — decisión del dueño tras proponer inicialmente un
        modelo secuencial (horario de inicio único, cada servicio con
        su propia duración/fin). Si dos servicios del combo requieren
        la misma empleada (o comparten agenda porque el negocio no
        tiene personal cargado), el chequeo de colisión de siempre los
        rechaza solo — una persona no puede estar en dos lados a la
        vez, y ese es el comportamiento correcto, no un bug.
      - `citas_apartados` sigue siendo una fila por servicio (no se
        tocó ese modelo — evita romper agenda/reportes/recibo
        existentes) pero las filas de una misma reserva combinada
        comparten `id_grupo_reserva uuid` nuevo (nullable, con índice
        parcial). RPC nueva `crear_apartado_multiple` (mismo patrón de
        seguridad que `crear_apartado`: valida cada servicio, resuelve
        empleada por servicio igual que la Fase del selector real de
        profesional, chequea colisión, prorratea el código
        promocional sobre el precio combinado) crea todo el grupo de
        forma atómica — si un servicio choca, no queda nada creado a
        medias (confirmado verificando que un intento fallido no deja
        ninguna fila huérfana).
      - `gestion-agenda.tsx` agrupa las citas de un mismo
        `id_grupo_reserva` en una sola tarjeta (`agruparCitas()`,
        servicios listados, total combinado) con las acciones
        —confirmar abono, cobrar y completar, cancelar— aplicadas a
        **todas** las filas del grupo a la vez (`.update().in("id",
        ids)` en vez de por fila). El cargo extra (ver entrada
        anterior) se guarda en una sola fila del grupo para no
        duplicarlo en el total.
      - `/panel/recibo/[id]` detecta si la cita tiene
        `id_grupo_reserva`: si lo tiene, trae todas las filas del
        grupo y las muestra como líneas de un solo comprobante en vez
        de uno por separado.
      - **Bug real de accesibilidad encontrado de paso**: el input
        `type="date"` del flujo "por encargo" (tanto en el modal nuevo
        como en el ya existente) no tenía ningún label accesible —
        axe-core lo marcó recién al auditar el modal combo, no antes,
        porque ninguna pasada anterior había corrido axe con ese paso
        específico abierto. Corregido con `aria-label` en los dos.
      - Verificado en capas: la RPC directa por SQL (mismo horario con
        dos empleadas distintas del combo → no choca; dos servicios
        sin empleada asignada al mismo horario → choca y no deja filas
        huérfanas) y de punta a punta con Playwright (selección de
        servicios, modal combo, agenda agrupada, recibo combinado, y
        regresión confirmada de que reservar un solo servicio sin
        tocar ningún checkbox sigue funcionando exactamente igual que
        antes). 0 violaciones axe-core en claro y oscuro tras el fix.
- [x] **Cotización de diseños personalizados desde el QR**: cuando una
      clienta entra a la carta pública vía QR y no ve un diseño que le
      guste, puede presionar "Cotizar mi diseño ✨" en la sección de
      servicios para subir su propia foto de referencia (de Pinterest,
      Instagram o su galería), elegir largo de uña (Natural a Extra XL),
      técnica sugerida (Soft Gel, Acrílicas, Semipermanente, Polygel, etc.)
      y notas especiales.
      - **Flujo público**: `modal-cotizar-diseno.tsx` con subida de imagen,
        vista previa instantánea, validación y confirmación que genera un
        link directo de WhatsApp para avisar al salón.
      - **Backend & Storage**: `api/cotizaciones/crear/route.ts` sube la
        foto a `fotos-galeria/{id_negocio}/cotizaciones/`, registra la fila
        en `cotizaciones_diseno` y dispara notificación push a la dueña si
        está suscrita.
      - **Back-office**: pantalla `/panel/cotizaciones`
        (`gestion-cotizaciones.tsx`) con filtros (Pendientes, Cotizadas,
        Agendadas, Todas), visor Lightbox para ampliar la foto y revisar
        detalles del nail art, formulario para fijar precio, duración y
        abono, y botón para enviar el presupuesto formal por WhatsApp con 1
        solo click. Métrica de cotizaciones pendientes integrada en el
        dashboard de `/panel` e ítem nuevo en la barra de navegación.
- [x] **Opción de precio inicial variable ("Desde S/ X") en servicios**:
      permite que los servicios cuyo costo final depende del diseño, largo,
      decoración o cabello puedan mostrarse como precio inicial variable.
      - **Base de datos**: columna `precio_desde boolean not null default false`
        en `servicios` (`supabase/precio_desde_servicios.sql`).
      - **Formulario de servicios (`gestion-servicios.tsx`)**: casilla
        "Es precio inicial (mostrar como Desde S/ ...)" para activar con 1
        click al crear o editar cualquier servicio.
      - **Carta pública y modales**: `tarjeta-servicio.tsx` muestra la
        etiqueta estilizada `DESDE S/ XX.00`, y tanto `modal-reserva.tsx`
        como `modal-reserva-combo.tsx` respetan el indicador.
- [x] **Alternativas cuando no quedan horarios**: en la reserva simple y
      combinada, el mensaje de día lleno ahora ofrece volver directamente
      al selector de fecha y, cuando el negocio tiene WhatsApp, consultar
      disponibilidad con el servicio y la fecha ya incluidos.
- [x] **Consulta privada de reservas e instrucciones de pago**: la
      confirmación incluye un enlace privado de solo lectura para revisar
      estado, servicios, fecha, profesionales y montos; los cambios o
      cancelaciones se siguen coordinando por WhatsApp (sin editar la cita
      desde el enlace). En "Mi negocio" se configuran por separado los datos
      de Yape y Plin, el titular común y las instrucciones para efectivo;
      se muestran en la confirmación y en la consulta privada según el
      método elegido. Los enlaces usan un UUID aleatorio como token; la
      tabla privada no tiene acceso directo para `anon`/`authenticated` y
      toda lectura se limita a ese token mediante una RPC `security definer`.
      Migración `supabase/experiencia_consulta_reservas.sql` aplicada en
      producción tras validar las firmas actuales de las RPC de reserva;
      verificado que la tabla tiene RLS, `anon` no puede leerla directamente,
      las tres RPC están ejecutables por `anon` y un token inexistente no
      devuelve datos. La consulta privada se probó con una reserva temporal
      real y mostró estado, servicio, profesional, fecha, método de pago,
      montos e instrucciones; después se borraron el enlace, la cita y la
      clienta de prueba, verificando cero filas restantes.
- [x] **Disponibilidad según el horario real del negocio**: la carta pública
      ahora consulta `horario_atencion` y genera días/turnos según la
      apertura, cierre y días laborables configurados, tanto en reserva
      simple como combinada; el calendario mensual usa la misma regla. Se
      detectó al probar en producción que el calendario ofrecía las 09:00
      de un sábado aunque la RPC solo acepta reservas desde las 10:00.
      Verificado el flujo exitoso a las 10:00 y limpiados sus datos de
      prueba, además de asegurar que un día cerrado no ofrezca turnos.

## Decisiones y trampas (leer antes de tocar auth o RPCs)

1. **GoTrue (Supabase Auth) rechaza dominios `example.com`/`.test`** con
   `email_address_invalid`. Para pruebas usar un dominio no reservado
   (ej. `@correo-demo-uas.com`).
2. **Usuarios creados a mano por SQL necesitan `confirmation_token`,
   `recovery_token`, `email_change_token_new`, `email_change` en `''`, nunca
   `NULL`** — si no, el login tira 500. También conviene insertarles una fila
   en `auth.identities` (provider `email`). Un registro real por el formulario
   no tiene este problema.
3. **Toda función nueva en Postgres recibe `EXECUTE` de `PUBLIC` por
   default.** Las funciones que son solo triggers internos (ej.
   `manejar_nuevo_usuario`, `actualizar_ltv_clienta`) necesitan
   `revoke all ... from public, anon, authenticated` explícito, si no quedan
   expuestas como endpoint RPC público sin querer. Correr
   `get_advisors(type: security)` después de cada migración lo detecta.
4. **En una función `plpgsql` con `returns table (id uuid, estado_cita text, ...)`,
   esos nombres de columna de salida hacen sombra a columnas reales de las
   tablas.** Toda referencia a `id`, `estado_cita`, etc. dentro del cuerpo debe
   ir calificada con el nombre de tabla (`servicios.id`, no `id` a secas), o
   Postgres tira "column reference is ambiguous".
5. **Next.js 16 renombró `middleware.ts` → `proxy.ts`** (función `proxy`, no
   `middleware`). Ya migrado en `web/src/proxy.ts`.
6. **`supabase-js` en `.rpc(...)` devuelve un thenable sin `.finally()`** —
   usar `.then()` con una bandera de cancelación, no encadenar `.finally`.
7. Todas las políticas RLS de "la manicurista administra lo suyo" usan
   `to authenticated` + `(select auth.uid())` (no `auth.uid()` pelado) — evita
   evaluación por fila y que se evalúen de más contra el rol `anon`. Advisor
   de performance en 0 con esto.
8. **La nav de `(interno)` (`nav-interno.tsx`) tiene 6 secciones y ya no
   entra en 390px** (Inicio/Servicios/Agenda/Clientas/Inventario/Promociones
   + "Salir"). Tiene `overflow-x-auto` + auto-scroll al link activo
   (`scrollIntoView` en un `useEffect` sobre `usePathname()`) para que la
   sección activa siempre quede visible, y gradientes en los bordes como
   pista de que se puede scrollear. Si se suma una 7ma sección, esto ya no
   va a alcanzar — ahí sí conviene un rediseño real (tabs de ícono o menú).
9. **Al probar carga de imágenes con Playwright, esperar el evento `load` real
   del `<img>`** (o `naturalWidth > 0`), no leerlo apenas el elemento aparece
   en el DOM — una imagen cross-origin (Supabase Storage) tarda más que el
   check inmediato y da falsos negativos ("no cargó") que no son bugs reales.
10. **`DELETE` directo sobre `storage.objects` por SQL está bloqueado**
    (`storage.protect_delete()`). Para borrar un archivo hay que usar la
    Storage API (`supabase.storage.from(bucket).remove([ruta])`) autenticado
    como el dueño, no una migración.
11. **`flex justify-between` sin `gap-*` no garantiza separación** — si el
    contenido de ambos lados es lo bastante largo, terminan pegados con 0px
    entre sí (pasó en el recibo con un nombre de servicio largo). Regla del
    proyecto: todo `justify-between` con texto dinámico de ambos lados lleva
    `gap-3` + `shrink-0` en el lado corto (precio, badge, botón) + `min-w-0
    truncate` en el lado que puede ser largo.
12. **`create or replace function` con un parámetro nuevo NO reemplaza la
    función vieja si cambia la lista de tipos** — Postgres la trata como un
    overload distinto y quedan las dos coexistiendo (pasó al agregarle
    `p_codigo_promocional` a `crear_apartado`, terminó habiendo dos
    versiones y ambigüedad potencial en el RPC). Si cambiás la firma de una
    función existente, hacer `drop function` explícito de la versión vieja
    en la misma migración.
13. **Usar `.maybeSingle()`, no `.single()`, para cualquier RPC/query que
    pueda devolver 0 filas** (ej. validar un código que no existe) —
    `.single()` tira un 406 (ruidoso en consola, aunque el error se maneja
    bien en JS) cuando no hay filas; `.maybeSingle()` devuelve `data: null`
    sin error.
14. **Un `record` de PL/pgSQL sin asignar rompe apenas se lee un campo suyo**,
    aunque sea solo para comparar contra `null` (`record "x" is not assigned
    yet`). Pasó en `crear_apartado`: `v_promocion` solo se asignaba adentro
    del `if` del código promocional, y **toda reserva sin código rompía con
    500** — bug real que llegó a producción (la base) porque solo probé los
    caminos "con código válido" y "con código inválido", nunca "sin código".
    Corregido declarando el record adentro de un bloque `declare/begin/end`
    propio del `if`, y usando una variable `uuid` simple (`v_id_promocion`)
    para lo que se necesita fuera de ese bloque. **Lección**: al agregar un
    parámetro opcional a una función que ya andaba, probar explícitamente el
    camino sin ese parámetro, no solo los casos nuevos.
15. **`opacity-50` en todo un contenedor destruye el contraste de todo el
    texto de adentro**, incluso texto que ya tenía contraste alto (bajaba de
    ~10:1 a ~3:1). Se usaba para marcar servicios/promociones inactivos —
    axe-core lo detectó. Reemplazado por: fondo apenas distinto y opaco
    (`bg-borde/30`, sin tocar la opacidad del texto) + una insignia explícita
    "Inactivo"/"Inactiva" (además ayuda a no depender solo del color/opacidad
    para transmitir el estado).
16. **Los inputs nativos `type="date"`/`type="time"` no se achican con
    `flex-1` tanto como los demás campos** (tienen un ancho mínimo de
    contenido que ignora flex-shrink) y ya traen su propio ícono de selector
    del sistema operativo. Sumarles el patrón `CampoConIcono` (ícono propio +
    padding izquierdo) los hizo desbordar el viewport en Chrome de Android
    —**medido con Playwright + perfil de dispositivo real (`devices['Pixel 7']`),
    no se veía probando por ancho de viewport en Chromium normal**: el campo
    terminaba 19px afuera de la pantalla, inalcanzable. Fix: esos dos campos
    van con `<input>` simple (sin `CampoConIcono`) y `min-w-0` en el label
    contenedor. Lección: probar con perfiles de dispositivo reales
    (`playwright.devices`, WebKit para iOS) además de anchos de viewport —
    hay bugs que uno no ve de otra forma.
17. **axe-core puede dar falsos positivos de contraste si se lo corre
    mientras una animación de entrada (`opacity: 0→1`) todavía está a mitad
    de camino** — el color efectivo renderizado está mezclado con el fondo
    en ese instante, aunque el color en reposo cumpla de sobra. Antes de
    auditar tras un click que revele contenido animado, esperar a que
    termine la transición (los `animar-*` de este proyecto duran ≤0.3s).
18. **El servidor de desarrollo a veces sirve CSS viejo tras varias ediciones
    seguidas de `globals.css`** (ya pasó dos veces en el proyecto). Si un
    resultado de contraste/estilo no coincide con lo que dice el código
    fuente, reiniciar `npm run dev` antes de asumir que hay un bug real —
    confirmar con `getComputedStyle` directo en vez de confiar en una sola
    lectura.
19. **Los contadores incrementados a mano (`promociones.usos_actuales`) no
    se ajustan solos si se borra la cita/clienta que los generó** — quedan
    inflados. Pasó al limpiar clientas de prueba que habían usado un código.
    No es un bug del flujo normal (nadie borra clientas que ya usaron un
    cupón en el día a día), pero si hay que limpiar datos a mano, recalcular
    el contador contra `citas_apartados` real de paso.
20. **Al agregar una métrica nueva que se dispara con el mismo evento que una
    ya existente (visitas de lealtad + LTV, ambas en "cita → completada"),
    extender el trigger existente en vez de crear uno nuevo sobre la misma
    fila/evento.** `actualizar_ltv_clienta` se renombró a
    `actualizar_metricas_clienta` y ahora hace las dos sumas en el mismo
    `UPDATE`. Evita un segundo trigger redundante y una segunda pasada de
    escritura sobre `clientas` por cada cita completada.
21. **Un link de Next roto en un test de Playwright no siempre es un bug de
    la app** — durante la prueba de lealtad, `enlaceCamila.click()` no
    navegaba (URL no cambiaba, sin error de consola ni de página) mientras
    el dev server seguía recompilando por Fast Refresh a causa de ediciones
    en curso en otros archivos del proyecto. Un `page.goto()` directo a la
    misma URL cargó todo perfecto. Antes de reportar un bug de navegación
    encontrado por Playwright, confirmar que no haya Fast Refresh corriendo
    en simultáneo (dejar de editar archivos mientras corre la prueba, o
    esperar a que el log del dev server esté en silencio).
22. **`storage.objects.remove()` de supabase-js resuelve los archivos a
    borrar con un SELECT interno sujeto a RLS antes de borrarlos** — si el
    rol no tiene ninguna política de SELECT sobre esa fila, `remove()`
    devuelve `data: []` y `error: null` (éxito silencioso, cero archivos
    borrados de verdad). Pasó en el bucket `fotos-galeria`: saqué la única
    política de SELECT porque el advisor de seguridad marcaba que era
    "amplia" y permitía listar el bucket entero (`public_bucket_allows_listing`)
    — pero un bucket público no necesita política de SELECT para *servir*
    archivos por URL pública, así que pareció seguro sacarla del todo. El
    bug (3 archivos huérfanos en Storage sin fila en `fotos_galeria`, nunca
    aparecieron en la UI de errores) solo se vio corriendo el flujo de borrado
    real y comparando contra `storage.objects` por SQL, no leyendo el código.
    Fix: agregar una política de SELECT acotada a la propia carpeta
    (`to authenticated using (bucket_id = '...' and foldername[1] =
    auth.uid())`), ni pública ni ausente — necesaria para que la dueña
    encuentre sus propios archivos al listar/borrar, sin exponer el listado
    completo del bucket a terceros. **Lección**: en buckets públicos, "sacar
    la política de SELECT" para resolver un advisor de "listado público"
    rompe el borrado/listado de la propia dueña — la política correcta es
    acotarla al dueño, no eliminarla.
23. **Con "Confirm email" activo en Supabase Auth, GoTrue valida la
    entregabilidad real del email al mandar la confirmación** — no es solo
    un chequeo de formato. Al mover el login a usuario + contraseña con un
    email interno inventado (`{usuario}@usuarios.uas-login.com`, ningún
    dominio real), todo `signUp` real fallaba con `email_address_invalid`
    ("Email address ... is invalid") o, tras varios intentos seguidos,
    `email rate limit exceeded` (el mailer gratuito de Supabase se quedó sin
    cupo de envíos). Confirmado leyendo los logs reales de Auth
    (`get_logs(service: "auth")`) en vez de solo el mensaje que llega al
    cliente: el evento `user_confirmation_requested` se dispara ANTES del
    error, o sea que GoTrue ya creó el usuario y recién falla al intentar
    mandarle el correo de confirmación — con `.internal`, con un dominio
    inventado sin MX, y hasta con `gmail.com` en pruebas directas contra la
    API si el rate limit ya estaba gastado. La transacción se revierte
    entera en ambos casos (no quedan usuarios fantasma en `auth.users`).
    Ningún dominio "arregla" esto — la única solución real es apagar
    "Confirm email" (Authentication → Sign In / Up → Email en el dashboard
    de Supabase), y ahí GoTrue nunca intenta mandar nada. El login de una
    cuenta ya confirmada de antes (la demo) sigue funcionando sin este paso,
    porque no depende del mailer — solo los `signUp` nuevos lo necesitan.
    **Ojo con el toggle equivocado**: esa misma pantalla tiene un switch
    separado "Enable Email provider" (arriba de "Confirm email") — apagarlo
    por error rompe login Y registro por igual, con un error distinto
    (`email_provider_disabled`, "Email logins/signups are disabled") que
    tampoco se arregla con ningún dominio. Pasó una vez en este proyecto
    (se apagó el provider entero en vez de solo "Confirm email") y se
    detectó de nuevo leyendo `get_logs(service: "auth")` — los dos errores
    se ven distintos en los logs, así que si algo similar vuelve a fallar,
    revisar el `error_code` exacto ahí antes de asumir cuál toggle es.
24. **Una política RLS de SELECT que vuelve a consultar su propia tabla
    (`exists (select 1 from usuarios_manicuristas where ...)`) causa
    recursión infinita real en Postgres** (`42P17: infinite recursion
    detected in policy`), no solo lentitud — pasó al armar el gate de
    admin: la política `admin_ve_todas_las_cuentas` necesitaba saber si
    `auth.uid()` es admin consultando la misma tabla. El bug fue invisible
    en el navegador: la cuenta pendiente veía el panel normal en vez de la
    pantalla de "en revisión", porque el código hacía
    `const { data: cuenta } = await supabase.from(...).maybeSingle()` sin
    mirar `error` — la query fallaba con 42P17, `data` quedaba `null`, y el
    `if (cuenta && ...)` simplemente no entraba, fallback silencioso al
    panel normal. Se encontró recién armando un script aparte que sí
    imprimía `error`, no leyendo el código ni mirando la UI. **Fix
    estándar**: una función `security definer` (`es_admin_actual()`) que
    hace la consulta — como corre con los privilegios del dueño de la
    función (`postgres`, que tiene `BYPASSRLS` en Supabase, mismo motivo
    por el que `crear_apartado` puede escribir en tablas con RLS), no
    dispara la re-evaluación de políticas y no recursiona. Las políticas
    llaman a la función en vez de repetir la subconsulta inline.
    **Lección**: cualquier política "¿este usuario es admin/tiene rol X?"
    que necesite mirar la propia tabla que protege tiene que pasar por una
    función `security definer`, nunca una subconsulta directa a esa misma
    tabla — y todo `.maybeSingle()`/`.single()` de una query que alimenta
    un `if` de control de acceso tiene que revisar `error`, no solo `data`,
    porque un fallo silencioso ahí se disfraza de "fila no encontrada" en
    vez de "la base tiró un error".
25. **La convención especial `manifest.ts` de Next.js (como `sitemap.ts` o
    `robots.ts`) solo genera un manifest único y estático para toda la
    app, en la raíz** — ponerla en una subcarpeta tipo `app/(interno)/
    panel/manifest.ts` esperando un manifest distinto ahí no funciona: la
    ruta ni se registra, `/panel/manifest.webmanifest` devuelve 404 posta
    (confirmado con `curl`, no asumido leyendo la doc). Como el manifest
    de este proyecto necesita ser distinto por sesión (nombre/logo de cada
    manicurista), la solución fue un Route Handler común en
    `app/(interno)/panel/manifest.webmanifest/route.ts` (carpeta con
    punto en el nombre, Next.js la soporta) devolviendo el JSON a mano con
    `Content-Type: application/manifest+json`. Un Route Handler bajo una
    carpeta con `layout.tsx` **no** pasa por ese layout (los layouts solo
    envuelven páginas React, no rutas HTTP crudas) — por eso el gate de
    aprobación de cuentas en `(interno)/layout.tsx` no bloquea ni redirige
    el manifest, que se sigue pudiendo pedir igual (con fallback genérico
    si no hay sesión). Lección: para cualquier archivo "especial" de
    metadata que necesite variar por request (no solo por build estático),
    usar un Route Handler normal, no la convención de archivo especial.
26. **Un `Edit` con `replace_all: true` no garantiza tocar dos bloques
    "idénticos" si su indentación difiere** — al armar el modo oscuro, el
    bloque `@media (prefers-color-scheme: dark) { :root:not(...) { ... } }`
    y el bloque `:root[data-theme="dark"] { ... }` tenían originalmente los
    mismos valores de color, pero uno estaba anidado (más indentación) y
    el otro no. Un `replace_all` con el `old_string` copiado de un bloque
    solo emparejó ese bloque; el otro quedó con los valores viejos sin
    ningún error ni aviso. Se malinterpretó primero como el bug ya conocido
    de "CSS viejo servido por el dev server" (trampa #18) — se mató el
    proceso, se borró `.next`, se reinició limpio, y el valor incorrecto
    siguió igual, lo cual en realidad **descartó** la teoría del caché en
    vez de confirmarla. Recién leyendo el archivo en disco con `Read` se
    vio que el segundo bloque nunca se había tocado. **Lección**: si un
    valor no cambia después de un `replace_all` que debería haber tocado
    varios lugares "iguales", releer el archivo entero antes de asumir
    caché — pueden no ser tan iguales como parecen (indentación,
    espacios, un carácter distinto rompen el match silenciosamente).
27. **Una variable CSS que se pisa por tenant (`--color-rosado` vía
    `style={{ "--color-rosado": manicurista.color_marca }}`, ver
    Personalización de marca) puede quedar seteada sin que la manicurista
    lo haya pedido**, si el formulario que la guarda manda el campo
    siempre, incluso con su valor por defecto. Pasó en `configuracion-
    negocio.tsx`: `colorMarca` arrancaba en `COLOR_POR_DEFECTO` cuando
    `manicurista.color_marca` era `null`, y `guardar()` mandaba
    `color_marca: colorMarca` sin condición — cualquier guardado del
    formulario (aunque solo se tocara "Política de cancelación", por
    ejemplo) dejaba a la cuenta "pegada" a ese color para siempre, incluso
    sin que la manicurista supiera que lo había elegido. Se encontró
    recién al auditar el modo oscuro: la carta pública de la cuenta demo
    mostraba el rosado claro fijo en vez del rosado oscuro adaptado al
    tema, porque `color_marca` tenía el valor por defecto guardado de una
    prueba anterior de Fase 1. **Fix**: un booleano `colorTocado`
    (arranca en `manicurista.color_marca !== null`, pasa a `true` solo en
    el `onChange` del selector de color) — el `update` solo manda
    `color_marca` si `colorTocado` es `true`, si no manda `null` explícito.
    **Lección**: cualquier campo de formulario con un valor por defecto
    visual (no vacío) necesita distinguir "el usuario nunca tocó esto" de
    "el usuario lo dejó en el valor por defecto a propósito" antes de
    persistirlo — si no, un guardado no relacionado pisa silenciosamente
    ese campo.
28. **Un solo token de color no puede cumplir 4.5:1 a la vez como texto
    sobre un fondo casi negro Y como fondo de botón sólido con texto
    blanco encima** — son requisitos matemáticamente opuestos (texto sobre
    fondo oscuro necesita ser CLARO; fondo de botón con texto blanco
    necesita ser OSCURO), confirmado con un script de luminancia relativa
    WCAG, no a ojo. `--color-rosado` en modo oscuro se probó una vez
    "verificado" (ver comentario viejo en `globals.css`) pero en realidad
    fallaba los dos usos a la vez (4.06 y 4.30, ninguno llega a 4.5).
    **Fix real**: separar en dos tokens en vez de buscar un compromiso —
    `--color-rosado` se dejó afinado para fondo de botón (usado en ~19
    archivos, la mayoría), y se agregó `--color-rosado-texto` más claro
    para texto/íconos/links sueltos (usado en ~20 archivos, con un script
    de reemplazo mecánico en vez de editar uno por uno). `--color-dorado`
    y `--color-alerta` tenían el problema al revés (buenos como texto,
    malos como botón con texto blanco) pero solo se usan así en un lugar
    cada uno (botón "Canjear premio" y la insignia "Reponer") — ahí se
    agregó `--color-dorado-boton`/`--color-alerta-boton` en vez de tocar
    el token principal, mucho más barato que duplicar todo el patrón de
    "-texto". En modo claro los tokens nuevos son iguales al original
    (no hay conflicto en esa dirección — texto y botón necesitan la misma
    oscuridad contra un fondo claro), así que no cambia nada visualmente
    ahí. **Lección**: antes de dar por buena una paleta de modo oscuro
    "porque el texto blanco se ve bien arriba", medir el contraste real de
    cada combinación fondo/primer-plano por separado — texto suelto y
    botón sólido son dos problemas de contraste distintos, no el mismo.
29. **Un contenedor `flex` con `items-end` NO le da altura completa a sus
    hijos** — los encoge a su contenido antes de alinearlos al final, así
    que un `height: X%` adentro de un hijo así se calcula contra una
    altura de 0 (o `auto`), no contra la altura del contenedor. Pasó en el
    gráfico de barras de `reportes-ingresos.tsx`: cada columna de mes
    (`flex-col`) estaba dentro de un contenedor con `items-end`, y la
    barra interna (`height: {porcentaje}%`) simplemente no se veía —
    0 errores en consola, el bug era 100% visual. Se encontró recién con
    una captura de Playwright, no leyendo el código (el JSX "se veía bien"
    a simple vista). **Fix**: sacar `items-end` del contenedor (dejar el
    `stretch` por defecto de flexbox, que sí da altura completa a los
    hijos) y usar `flex-1` en el envoltorio directo de la barra en vez de
    `h-full` — `h-full` necesita que el padre tenga una altura explícita
    resuelta, cosa que un hijo de `flex-col` sin `flex-1`/`flex-grow` no
    tiene aunque el abuelo sí mida `7rem`. **Lección**: para cualquier
    barra/gráfico hecho a mano con `height: %` dentro de flexbox, la
    cadena completa de contenedores desde la altura fija hasta la barra
    tiene que propagar altura real (`stretch` o `flex-1`/`h-full`
    encadenados) — un `items-end`/`items-center` en el medio la corta
    silenciosamente. Verificar con una captura, no solo leyendo las
    clases.
30. **axe-core no marca como "violación" un contraste que no puede
    calcular con certeza** — si el texto está sobre un fondo
    semi-transparente encima de un degradé/imagen (`bg-white/90` sobre
    `bg-gradient-to-br`, por ejemplo), axe no sabe qué color efectivo
    hay detrás y lo clasifica como "incompleto", no como violación. El
    resultado: `resultado.violations.length` puede dar 0 aunque haya
    texto realmente invisible a simple vista (pasó con la insignia
    "Seña S/X" de `tarjeta-servicio.tsx`, que usaba `bg-white/90` fijo
    en vez de un token de tema — en modo oscuro el texto quedaba casi
    blanco sobre un fondo casi blanco, y ninguna auditoría anterior lo
    había marcado). Se encontró recién mirando una captura de pantalla a
    simple vista, no corriendo axe. **Lección**: `violations.length ===
    0` no es sinónimo de "sin problemas de contraste" cuando hay
    elementos semi-transparentes sobre fondos dinámicos (degradés,
    imágenes, otro color de tema) — conviene revisar también
    `resultado.incomplete` y, sobre todo, mirar capturas reales en
    ambos temas, no confiar solo en el conteo de violaciones.
31. **Chromium sin cabeza (headless) no soporta la Push API real, bajo
    ninguna configuración probada** — ni un contexto normal (ahí Chrome
    directamente tira "Push API no soportada en modo incógnito", porque
    un contexto efímero de Playwright cuenta como incógnito), ni un
    perfil persistente (`launchPersistentContext`) con
    `context.grantPermissions(['notifications'], {origin})` llamado
    antes de la primera navegación: `Notification.permission` seguía
    devolviendo `"denied"` incluso con perfil nuevo. Es una limitación
    de la plataforma (falta la integración real con el servicio de
    notificaciones del sistema operativo en modo headless), no un bug
    de la app ni de la suscripción. **Cómo se verificó la feature de
    notificaciones push sin poder hacer el flujo 100% real**: se probó
    cada capa por separado — las RPC `security definer` directo por
    SQL (devuelven/borran filas bien), los Route Handlers con `curl`
    (400 en payload inválido, 200 sin romper cuando no hay
    suscriptores, y con una suscripción de prueba insertada a mano por
    SQL confirmar que intenta mandar el push vía `web-push` y solo
    borra la fila si la respuesta es un 404/410 real, no ante
    cualquier error de red) — y la UI del botón (aria-label, ambos
    temas, axe-core). Lo único que quedó sin poder probarse acá es el
    paso final: que el toast realmente aparezca en un navegador de
    verdad. **Lección**: para cualquier feature que dependa de permisos
    del navegador ligados al sistema operativo real (push, geolocation
    con GPS real, cámara/micrófono con hardware real), diseñar la
    verificación en capas desde el principio — probar cada pieza
    server-side/RPC por separado con datos de prueba en vez de asumir
    que un solo test end-to-end con Playwright va a poder cubrir todo,
    porque puede que estructuralmente no pueda.
32. **`ALTER TABLE ... RENAME` (tabla o columna) NO actualiza el texto de
    ninguna función `plpgsql`/`sql` que la referencie** — a diferencia de
    las políticas RLS (que Postgres guarda como árbol de expresión atado
    al OID de la columna, y por eso sobreviven un rename solas), el cuerpo
    de una función es texto plano que se resuelve por nombre recién en
    tiempo de ejecución. Al renombrar `usuarios_manicuristas` →
    `usuarios_negocios` e `id_manicurista` → `id_negocio` en toda la base
    (ver Progreso, "Renombrar identificadores: manicurista → negocio"),
    las 10 políticas RLS siguieron andando solas, pero `crear_apartado`,
    `horarios_ocupados`, `horarios_ocupados_mes`,
    `validar_codigo_promocional`, `suscripciones_para_manicurista` y hasta
    el trigger `manejar_nuevo_usuario` (¡el de cada registro nuevo!)
    quedaron citando nombres que ya no existían — **producción rota**
    (reservas y altas de cuenta ambas fallando con `relation ... does not
    exist`) hasta que se reescribió el cuerpo de las 10 funciones que
    tocaban esas tablas/columnas. Se detectó llamando a `crear_apartado`
    por SQL directo inmediatamente después del rename, no leyendo el
    código. **Fix**: tras cualquier `rename table`/`rename column`, buscar
    con `select proname from pg_proc where prosrc ~* '<nombre_viejo>'`
    (join a `pg_namespace` por `public`) para encontrar TODAS las
    funciones afectadas, sin confiar en memoria ni en grep del repo — la
    lógica de negocio de este proyecto vive tanto en `.sql` versionado
    como en funciones aplicadas directo por migración, y solo la base
    tiene la verdad de lo que hay ahora mismo. **Segunda trampa dentro de
    la misma**: Postgres no permite cambiar el NOMBRE de un parámetro con
    `create or replace function` si el resto de la firma (tipos/orden) no
    cambia — tira `cannot change name of input parameter`, hay que hacer
    `drop function` explícito primero (mismo criterio que la trampa #12,
    pero disparado por un rename de parámetro, no de tipo). Y como
    `supabase-js` manda los parámetros de un `.rpc()` como objeto JSON
    por NOMBRE (no por posición), cualquier `p_id_manicurista` →
    `p_id_negocio` en la base tiene que cambiar en el mismo commit que el
    `.rpc("...", { p_id_negocio: ... })` del frontend — no hay forma de
    hacerlo gradual sin romper la app en el medio. **Tercera**: `drop
    function` + `create function` (a diferencia de `create or replace`)
    resetea los `GRANT`/`REVOKE` al default de Postgres (`EXECUTE` a
    `PUBLIC`), perdiendo cualquier `revoke ... from public` aplicado antes
    (trampa #3) — hay que reaplicar los grants explícitos a mano después,
    y `get_advisors(type: security)` es la forma de confirmar que no
    quedó una función más permisiva de lo que estaba.
33. **Probar Supabase Realtime con dos pestañas de Playwright en
    simultáneo puede dar falsos negativos por timing del propio script,
    no del producto.** Al verificar la cola de espera de barbería (ver
    Progreso), un script que hacía "cliente se suma → dueña hace clic
    en Atender casi enseguida (800ms de espera) → cliente revisa su
    posición" mostraba que el cliente nunca se enteraba del cambio de
    estado. Se sospechó primero *throttling* de temporizadores de
    Chrome en pestañas no enfocadas (`setInterval` se frena en tabs de
    fondo) — se descartó con `page.bringToFront()` antes de cada
    espera, sin cambiar el resultado. La causa real: el evento
    `postgres_changes` de alta (INSERT) tarda un instante en propagarse
    del cliente que se suma hasta el canal suscripto del panel de la
    dueña, y el script hacía clic en "Empezar a atender" **antes** de
    que esa fila apareciera de verdad — el `UPDATE` que disparaba el
    clic simplemente no encontraba nada nuevo que actualizar a tiempo.
    Se aisló el problema en tres pasos separados en vez de seguir
    depurando el flujo completo: (1) confirmar por SQL directo que el
    `UPDATE` desde el panel sí persiste cuando se le da tiempo de sobra
    (funcionó), (2) confirmar que el polling del cliente (cada 5s) por
    sí solo detecta un cambio de estado hecho por fuera —
    actualizando la fila directo por SQL mientras la página del cliente
    dormía, sin ningún panel de por medio— (funcionó, capturado con
    marcas de tiempo en consola), con lo cual la única pieza que fallaba
    era la ventana de tiempo del script de prueba, no la app. **Lección**:
    frente a un resultado "no funciona" en una feature de tiempo real,
    aislar cada eslabón de la cadena (escritura → propagación del canal →
    lectura) en pruebas separadas antes de asumir un bug de producto —
    y en cualquier prueba con dos actores de Realtime, dejar pasar al
    menos 1-2 segundos después de la acción que dispara el evento antes
    de que el otro actor reaccione, no encadenar acciones inmediatas.
34. **Un modal tipo "bottom sheet" (`fixed inset-0` + `items-end`, sin
    `max-height` ni `overflow-y-auto` en la tarjeta) no se recorta
    visualmente cuando el contenido no entra en la pantalla — se
    desborda por ARRIBA, fuera del viewport, sin scrollbar y sin que la
    página de atrás pueda scrollear (está `fixed`).** Le pasó a
    `modal-reserva.tsx`: el formulario fue creciendo con cada fase de
    esta sesión (notas del cliente, calendario, horario, método de
    pago, código promocional, política de cancelación) hasta no entrar
    en pantallas cortas — y como el modal está anclado abajo
    (`items-end`, para que se sienta como una hoja que sube desde el
    borde inferior en mobile), el exceso de altura empujaba el
    encabezado y "Tus datos" (nombre, teléfono) completamente fuera de
    la pantalla, sin ninguna forma de volver arriba. Reportado por el
    dueño ("se ve de la hora para abajo pero la parte alta donde va el
    nombre ya no se ve"), reproducido con Playwright + `devices['iPhone
    SE']` (320×568) y `devices['Galaxy S5']` (360×640) antes de tocar
    código — en `devices['iPhone 13']`/`Pixel 7` (pantallas más altas)
    no se notaba, por eso pasó inadvertido en las verificaciones
    anteriores de esta sesión. **Fix**: `max-h-[90dvh] overflow-y-auto
    overscroll-contain` en la tarjeta del modal (no en el overlay) —
    `dvh` en vez de `vh` porque en mobile el navegador cambia la altura
    visible según se muestre u oculte la barra de direcciones, y `vh`
    se calcula contra la altura máxima, dejando margen de más que en la
    práctica no existe. **Lección**: cualquier modal fijo de este
    proyecto que pueda crecer con más campos en el futuro necesita este
    mismo `max-h` + `overflow-y-auto` desde el principio, no solo
    cuando ya se nota el corte — `tour-bienvenida.tsx` usa el mismo
    patrón de overlay pero su contenido es corto y fijo (5 pasos, un
    ícono y dos líneas de texto cada uno), así que no corre el mismo
    riesgo y se dejó sin tocar.
35. **Tres políticas RLS de "lectura pública" (`usuarios_negocios`,
    `servicios`, `fotos_galeria`) estaban otorgadas solo al rol `anon`,
    sin incluir `authenticated`** — un bug real en producción, no
    cosmético: cualquier persona con sesión activa en la plataforma
    (la dueña de cualquier negocio, incluida la suya propia en el mismo
    navegador donde ya estaba logueada, o un admin) que visitara una
    carta pública se quedaba sin ver el negocio, sus servicios o sus
    fotos — porque Postgres evalúa el rol real de la conexión, y
    `authenticated` no coincidía con ninguna política de esas tres.
    Un visitante sin cuenta (rol `anon`) nunca lo notaba, lo cual hizo
    que pasara inadvertido durante toda la sesión: cada verificación de
    "carta pública" de este proyecto se hizo con Playwright en un
    contexto de navegador limpio (sin sesión), el equivalente exacto al
    caso que sí funcionaba. `personal` y `resenas` sí tenían el rol
    `authenticated` incluido desde que se crearon — es decir, el patrón
    correcto ya existía en el proyecto, solo que no se aplicó parejo a
    las tres tablas más viejas. Reportado por el dueño como "a mí no me
    carga desde el celular pero a otra persona sí" — la pista real
    (que ese "otra persona" no tenía cuenta, y él sí estaba logueado)
    tardó dos mensajes en aparecer. **Fix**: `alter policy <nombre> on
    <tabla> to anon, authenticated;` — no hace falta recrear la
    política, solo ampliar a qué roles aplica. **Cómo se verificó**:
    no alcanza con probar en una pestaña anónima — hay que loguearse
    con una cuenta real (Playwright, sesión completa) y, sin cerrarla,
    visitar la carta pública de OTRO negocio; recién ahí se reproduce
    el bug. **Lección**: toda política "público ve X" nueva tiene que
    declararse `to anon, authenticated` desde el vamos (aun si hoy
    nadie logueado visita esa carta pública, alguien lo va a hacer
    tarde o temprano), y toda auditoría de cartas públicas de acá en
    adelante debería incluir al menos una pasada con sesión activa, no
    solo en modo anónimo.

## Pulido 1 — accesibilidad, mobile, contraste

Pasada de accesibilidad + mobile + textos sobre todo el proyecto, con
axe-core (no solo revisión visual). Antes de esto, **casi toda la paleta
fallaba WCAG AA** (contraste < 4.5:1 en texto secundario, rosado, dorado,
éxito y alerta) — se detectó recién acá porque nunca se había corrido un
auditor automático, solo capturas de pantalla.

- **Paleta oscurecida** en `globals.css` (los `-suave` NO cambiaron, siguen
  livianos, son solo decorativos):
  - `texto-secundario` `#8c7871` → `#7a6a63`
  - `rosado` `#d9a6a6` → `#935060` (el cambio más grande — pasa de rosa
    pastel a un tono vino/berenjena; se ve más premium, no más "roto")
  - `dorado` `#b8935a` → `#735426`
  - `exito` `#7c9473` → `#4f6b49`
  - `alerta` `#c97b5a` → `#9b4a2a`
  - Los valores nuevos tienen margen (≥4.5:1) contra blanco, `fondo` **y**
    contra sus propios `-suave` (para las insignias tipo `bg-X-suave
    text-X`), no solo el mínimo justo.
  - Sombras de botones (`shadow-[...rgba(...)]`) actualizadas para que
    combinen con el nuevo rosado.
- **Bug crítico encontrado en la regresión, no en la auditoría de a11y**:
  toda reserva pública sin código promocional estaba rota (500). Ver trampa
  #14. Esto es la prueba de por qué correr los flujos reales importa más que
  confiar en que "el código compila".
- Nav con auto-scroll al link activo (trampa #8).
- `<h1>` faltante en `/panel/recibo/[id]`.
- Patrón `opacity-50` para ítems inactivos reemplazado (trampa #15).
- Botones +/− de inventario de 28px → 40px (mejor blanco de toque en mobile)
  + `aria-label` descriptivo.
- Textos: singular/plural en "1 uso" vs "N usos", fecha de vencimiento de
  promoción formateada en vez de mostrar el ISO crudo.
- Verificado en 375px, 390px, 768px y 1280px sin overflow ni layout roto.

## Pulido 2 — íconos, micro-interacciones, mobile real

El pedido: "se ve el contenido/colores/letras bien pero le falta detalle", más
la preocupación de que la mayoría va a comprar desde el celular (iOS o
Android). Se atacó en dos frentes.

**Mobile real, no solo viewport:**
- Fix de zoom automático de iOS: Safari agranda la pantalla solo al enfocar
  un input con `font-size` menor a 16px. Los inputs heredaban `text-sm`
  (14px) del label. Ahora hay una regla global en `globals.css`
  (`input, select, textarea { font-size: 16px }`). Verificado con el motor
  real de Safari (WebKit de Playwright, `devices['iPhone 13']`).
- Bug real de overflow en Android encontrado recién con
  `devices['Pixel 7']` (Chromium normal por ancho de viewport NO lo mostraba)
  — ver trampa #16.
- Instalado `webkit` de Playwright en el scratchpad para poder probar con el
  motor de Safari cuando haga falta (`npx playwright install webkit`).

**Detalle visual** (lucide-react, instalado en `web/`):
- Íconos en toda la nav interna, botones de acción (Editar/Borrar/Agregar/
  Activar-Desactivar/WhatsApp/Ver recibo/Imprimir), estados vacíos (antes
  eran una línea de texto gris, ahora tienen ícono + mensaje), y en todos los
  inputs de los formularios públicos y de auth (`CampoConIcono`, componente
  compartido en `src/components/campo-con-icono.tsx` — **no usarlo en
  inputs `date`/`time`**, ver trampa #16).
- Micro-interacciones: el modal de reserva entra con una animación
  (`animar-fondo-modal` + `animar-hoja-modal`/`animar-tarjeta-modal`,
  keyframes en `globals.css`), tarjetas con `hover:-translate-y-*` +
  sombra creciente, spinners (`Loader2` + `animate-spin`) en vez de texto
  seco tipo "Guardando…" a secas.
- `/panel` (antes casi vacío) ahora tiene 3 tiles de estadística reales
  (clientas, próximas citas, insumos para reponer) que linkean a su sección.
- Galería pública: sigue siendo gradiente placeholder (no hay fotos reales
  todavía), pero ahora con un ícono decorativo + mensaje honesto
  ("Pronto vas a poder ver fotos reales…") en vez de bloques de color vacíos
  sin explicación.
- Landing con alternancia de fondo por sección (fondo → superficie en
  Galería → fondo en el footer) para dar ritmo, algo que antes era un único
  tono liso de arriba a abajo.

**Verificación real, no solo mirar el código:**
- Auditoría axe-core re-corrida completa después de todos los cambios: 26/26
  combinaciones en 0 violaciones (con espera de 400ms para que asienten las
  animaciones antes de medir — ver trampa #17).
- Regresión funcional completa (toggle de servicios, stepper de inventario,
  editar promoción, reserva pública con y sin código) — sin errores de
  consola.
- Se encontró y corrigió el bug de Android (trampa #16) que no aparecía en
  ninguna prueba anterior por ancho de viewport.
- Datos de prueba acumulados durante toda la sesión (clientas
  "Regresion Final", "Verificacion Promo Final", etc.) limpiados de la base
  al terminar, dejando solo Camila Rodríguez y Valentina Suárez como demo.

## Cómo probar

Cuenta demo real (con datos ya cargados, incluida una cita completada para
probar el LTV):

```
usuario: aurora
password: DemoPass123!
slug público: aurora-nails
local: http://localhost:3000/aurora-nails · http://localhost:3000/panel
producción: https://unas-nail-saas.vercel.app/aurora-nails · /panel
```

(Antes se ingresaba con `demo.aurora@nailartist.test` — se migró a login por
usuario, ver trampa #23. El email interno real de esta cuenta ahora es
`aurora@usuarios.uas-login.com`, pero eso ya no hace falta escribirlo en
ningún lado.)

Personal de demo (permanente, igual criterio que las clientas Camila
Rodríguez/Valentina Suárez — no es data de prueba para borrar): **Sofía**
(uñas, asignada a "Semipermanente + Diseño") y **Fernanda** (pestañas,
asignada a "Lifting de pestañas" — este servicio también se agregó de
forma permanente). Sirven para que la carta pública muestre algo real en
"Nuestro equipo" y en la agrupación por categoría sin tener que explicarle
al dueño que arme datos de prueba él mismo.

Ya existe una cuenta admin (`usuario: admin`) en producción. Para crear
otra: registrarse normal por `/registro` (cualquier usuario/negocio sirve,
es una cuenta del dueño de la plataforma, no de un negocio real de la
plataforma) y despues correr
`update usuarios_negocios set es_admin = true, estado_cuenta = 'aprobada' where usuario = '<lo que eligió>';`
por SQL una sola vez. De ahí en más esa cuenta ve la tarjeta de
"Administración" en `/panel` y puede aprobar el resto desde `/admin`.

Levantar todo:
```bash
cd "web" && npm run dev
```
Build de verificación antes de dar algo por terminado:
```bash
cd "web" && npm run build
```

Deploy a producción (CLI de Vercel ya logueado en esta máquina como
`rafitox32-source`, equipo `black-house-os`):
```bash
cd "web" && vercel --prod
```

**`Manual para Manicuristas.pdf`** (raíz del proyecto, `*.pdf` en
`.gitignore` — es contenido generado, no código fuente): **25 páginas**
(v4, 2026-08-05), HTML + Playwright `page.pdf()`, no una librería de
PDF. **No se regenera solo** cuando se agrega una feature — hay que
acordarse de actualizarlo a mano. El script y la plantilla NO viven en
el repo (son scratch, se recrean fácil si hace falta): plantilla
HTML/CSS + `generar-manual-v4.js` arma las páginas a partir de capturas
de pantalla reales (viewport 390×844, ocultando el overlay de dev tools
de Next.js con `nextjs-portal { display: none }` antes de cada
captura). Para agregar una sección nueva: tomar la captura, sumar una
página al array `paginas`, actualizar el índice (página 2), la lista de
`pie(N, ...)` de las páginas siguientes y el `TOTAL_PAGINAS`.

## Referencia técnica

- **Vercel**: proyecto `unas-nail-saas`, equipo `black-house-os` (mismo
  equipo que los otros proyectos del dueño, no es nada especial de este
  SaaS). Directorio raíz del proyecto en Vercel: `web/` (el repo tiene
  `supabase/` y `diseno-sistema/` como hermanos, no todo vive en la raíz).
  Variables de entorno (`NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`) cargadas en Production/Preview/
  Development vía `vercel env add`. URL de producción:
  `https://unas-nail-saas.vercel.app` — este es el link real para pasarle
  a negocios nuevos (`/registro`) y a sus clientas (`/<slug>`).
- **GitHub**: `https://github.com/rafitox32-source/unas-nail-saas`, rama
  `main`. El repo se creó recién en esta sesión — antes el proyecto no
  tenía control de versiones. `web/` tenía su propio `.git` suelto (residuo
  de `create-next-app`) que se eliminó para que todo viva en un solo repo.
- **Supabase**: proyecto `nail-artist-saas`, id `iaqubsplqtlhzalodnlk`, región
  `sa-east-1`, org `rafitox32-source's Org`. Plan free ($0/mes).
  URL: `https://iaqubsplqtlhzalodnlk.supabase.co`
- **Tablas** (`supabase/esquema_inicial.sql`): `usuarios_negocios`,
  `clientas`, `servicios`, `promociones`, `citas_apartados`, `inventario`.
  Todas con RLS: la dueña del negocio solo ve/edita lo suyo
  (`auth.uid() = id_negocio`); hay políticas públicas de solo lectura para
  el portal (`usuarios_negocios` por slug **y** `estado_cuenta =
  'aprobada'`, `servicios` activos, `promociones` vigentes).
- **`bloqueos_agenda`**: `fecha_hora_inicio`/`fecha_hora_fin` (un día
  completo o un rango de horas) + `motivo` opcional. RLS igual que el
  resto (`negocio_administra_sus_bloqueos`, `for all`). No es pública
  — la clienta nunca la consulta directo, solo indirectamente a través de
  `horarios_ocupados`/`horarios_ocupados_mes`, que ya mezclan bloqueos con
  citas reales.
- **`usuarios_negocios.estado_cuenta`** (`pendiente`/`aprobada`/
  `rechazada`) y **`.es_admin`**: ver la entrada de Progreso sobre
  aprobación de cuentas y trampa #24. Función `es_admin_actual()`
  (security definer) es la única forma correcta de chequear el admin
  desde una política RLS sobre esta misma tabla — nunca una subconsulta
  directa (recursión infinita, trampa #24).
- **`usuarios_negocios.activacion_completa`** (`boolean`, default
  `false`): período de prueba de 7 días desde `creado_en`, ver Progreso
  "Período de prueba gratis de 7 días". `true` = cuenta ya activada
  (paga) o grandfathered por la migración; `false` + más de 7 días
  desde `creado_en` = panel bloqueado en `(interno)/layout.tsx` hasta
  que un admin la active desde `/admin`. Precio real: S/100/mes + S/50/
  año de mantenimiento — vive en el PDF de ventas, no hace falta
  repetirlo en código ni cobrarlo automáticamente todavía (no hay
  gateway de pago, ver `/terminos`).
- **`resenas`**: `nombre_clienta`, `calificacion` (1-5), `comentario`,
  `visible`. Sin formulario público todavía — la dueña del negocio las carga a
  mano en `/panel/promociones`. RLS calcada de `servicios`/`promociones`:
  dueña administra todo, público solo ve `visible = true` (sin re-chequear
  `estado_cuenta`, ver Progreso y trampa #30 sobre el bug de contraste que
  se encontró de paso construyendo esto).
- **`personal`**: `id_negocio` (FK a `usuarios_negocios`), `nombre`,
  `categoria` (`cabello`/`pestañas`/`uñas`/`otro`), `url_foto`, `activo`.
  RLS: `negocio_administra_su_personal` (dueña, `auth.uid() =
  id_negocio`) **y** `publico_ve_personal_activo` (select, anon,
  `activo = true` — agregada en la Fase 2, no en la 1). `servicios.
  id_empleado`, `citas_apartados.id_empleado` y `bloqueos_agenda.
  id_empleado` (los tres nullable) referencian esta tabla — ver Progreso
  "Spa multi-servicio, Fase 1" y "Fase 2", y el plan completo en
  `C:\Users\BLACK HOUSE\.claude\plans\snug-dazzling-thompson.md`.
- **`suscripciones_push`**: `endpoint` (único), `p256dh`, `auth`,
  `id_negocio`. RLS normal (dueña administra las suyas). Leídas desde
  el servidor sin clave `service_role` vía 3 RPC `security definer`
  expuestas a `anon`: `suscripciones_para_admins()`,
  `suscripciones_para_negocio(uuid)`, `eliminar_suscripcion_push(text)`
  — ver Progreso "Fase 3" y trampa #31.
- **`cola_espera`**: `id_negocio`, `nombre_cliente`, `telefono`,
  `estado` (`esperando`/`atendiendo`/`atendido`/`cancelado`),
  `creado_en`. RLS normal (`negocio_administra_su_cola`, dueña). Sin
  `id_empleado` a propósito (cola única por negocio, no por
  profesional) y sin política pública de SELECT (todo acceso anónimo
  pasa por RPC). Primera tabla del proyecto con Supabase Realtime
  habilitado (`replica identity full` + alta en la publicación
  `supabase_realtime`). Tres RPC `security definer` públicas:
  `unirse_a_fila(slug, nombre, telefono)`, `posicion_en_fila(id)`
  (consultada por polling, no por Realtime, desde la vista pública) y
  `cancelar_mi_turno(id)`. Ver Progreso "Barbería — cola de espera en
  vivo" y trampa #33.
- **`notas_visita`** (`supabase/historial_fotografico.sql`): una fila por
  cita (`id_cita` unique), `formula_color` + `notas` + `rutas_fotos text[]`.
  Bucket privado `fotos-clientas` en Storage, políticas por carpeta
  (`{id_negocio}/{id_cita}/...`).
- **`fotos_galeria`**: una fila por foto de la galería pública, `ruta_archivo`
  + `orden` (reordenable desde el panel). Bucket **público** `fotos-galeria`
  en Storage (a diferencia de `fotos-clientas`, que es privado), ruta
  `{id_negocio}/{archivo}`. Tres políticas de Storage: insert/delete
  acotadas a la propia carpeta (`to authenticated`), **y una de select
  también acotada a la propia carpeta** — necesaria para que `remove()`
  encuentre el archivo a borrar, ver trampa #22 (no confundir con una
  política de select pública/amplia, que el advisor marca como
  `public_bucket_allows_listing` y además no hace falta: las URLs públicas
  se sirven sin RLS en un bucket público).
- **Funciones RPC públicas** (`supabase/funciones_reserva.sql` +
  migraciones aplicadas directo): `horarios_ocupados`, `horarios_ocupados_mes`
  (mismo shape, un mes entero en una sola consulta — pinta el calendario sin
  pedir día por día; ambas aceptan `p_id_empleado` opcional desde la Fase 1
  de spa multi-servicio), `crear_apartado` (reserva sin exponer INSERT
  directo a `anon`; acepta `p_codigo_promocional` opcional; valida contra
  citas reales **y** `bloqueos_agenda`; desde la entrada de Progreso
  "Selector real de profesional al reservar" también acepta
  `p_id_empleado uuid default null` — la colisión de horario se resuelve
  contra `servicios.ids_empleados`, no contra la vieja `servicios.
  id_empleado`, que quedó sin usar en este flujo pero no se borró),
  `crear_apartado_multiple` (reserva de varios servicios juntos a la
  misma hora — ver Progreso "Reservar varios servicios juntos en un
  solo turno" —, recibe `p_items jsonb` con `[{id_servicio,
  id_empleado}, ...]`, crea todas las filas de `citas_apartados` del
  grupo de forma atómica bajo un `id_grupo_reserva` compartido),
  `crear_apartado_con_consulta`, `crear_apartado_multiple_con_consulta`
  (envoltorios transaccionales que generan el token de consulta) y
  `detalle_reserva_publica(token)` (devuelve solo los campos necesarios
  para la página privada; ver `supabase/experiencia_consulta_reservas.sql`),
  `slug_disponible`, `validar_codigo_promocional`,
  `usuario_disponible` (chequeo en vivo del nombre de usuario de login,
  mismo patrón que `slug_disponible`).
- **Datos públicos para pagar**: `usuarios_negocios.yape_numero`,
  `plin_numero`, `titular_pago` e `instrucciones_efectivo` se configuran
  desde `/panel` y son visibles en la carta/consulta de reservas para que
  las clientas puedan pagar; no almacenar aquí credenciales bancarias ni
  información de acceso.
- **`enlaces_consulta_reserva`** (`supabase/experiencia_consulta_reservas.sql`):
  token UUID impredecible y relación con la primera cita del grupo (si es
  una reserva combinada, la RPC consulta todas las filas del mismo
  `id_grupo_reserva`). RLS activa y sin grants directos a `anon`/
  `authenticated`; lectura pública únicamente por `detalle_reserva_publica`
  con el token como credencial de acceso. Cambios/cancelaciones no se
  hacen por esta página, solo vía WhatsApp.
- **`usuarios_negocios.usuario`**: columna única, es el nombre de
  usuario de login (no confundir con `slug_publico`, que es la URL pública
  — pueden ser distintos). Ver trampa #23 y la entrada de Progreso sobre
  login sin email.
- **`usuarios_negocios.tipo_negocio`**: `cabello`/`pestañas`/`uñas`/
  `costura`/`barberia`/`postres`/`spa_completo`, default `'uñas'`,
  declarado al registrarse (ver Progreso "Spa multi-servicio, Fase 3" y
  "Rubros nuevos: costura y barbería"). Informativo para el resto de
  las cuentas — no restringe categorías de servicio, solo sugiere la
  categoría por defecto al cargar el primer servicio
  (`gestion-servicios.tsx`, función `categoriaSugerida()`). **Excepción:
  `'barberia'` sí tiene efecto real** — activa el tema visual propio en
  `[slug]/page.tsx` **y** en `(interno)/layout.tsx` (poste de barbero,
  encabezado en mayúsculas, marca de agua de bigotes, color de acento
  por defecto — en el panel llega vía un wrapper `display:contents`
  que hereda `--color-rosado` sin romper el layout), ver esa entrada de
  Progreso. `servicios.categoria`/`personal.categoria` tienen el mismo
  enum menos `spa_completo`, más `otro`.
- **Triggers**: `actualizar_marca_de_tiempo` (todas las tablas con
  `actualizado_en`), `manejar_nuevo_usuario` (crea perfil al registrarse,
  ahora también lee `tipo_negocio` de la metadata de Auth),
  `actualizar_metricas_clienta` (antes `actualizar_ltv_clienta`; al completar
  una cita suma LTV **y** incrementa `clientas.visitas_completadas` en el
  mismo `UPDATE`, ver trampa #20).
- **Columnas de lealtad**: `usuarios_negocios.lealtad_activo` /
  `lealtad_visitas_objetivo` / `lealtad_premio_descripcion` (config, una fila
  por negocio); `clientas.visitas_completadas` / `premios_canjeados`
  (contadores). Premios disponibles = `floor(visitas_completadas /
  lealtad_visitas_objetivo) - premios_canjeados`, calculado en el frontend,
  no guardado.
- **Frontend** (`web/`, Next.js 16 App Router + Tailwind v4):
  - `(publico)/[slug]` — carta pública por negocio
  - `(publico)/reserva/[token]` — consulta privada de una reserva; dinámica
    y con `noindex` para evitar almacenar/enumerar enlaces de acceso
  - `(auth)/registro`, `(auth)/ingresar` — alta y login
  - `(interno)/panel`, `/panel/servicios`, `/panel/agenda`, `/panel/clientas`,
    `/panel/clientas/[id]`, `/panel/inventario`, `/panel/recibo/[id]`,
    `/panel/promociones` — back-office, protegido en `(interno)/layout.tsx`
    (que también bloquea el acceso si `estado_cuenta != 'aprobada'`)
  - `/admin` (fuera de `(interno)`, sin la nav interna) —
    aprobar/rechazar cuentas nuevas, protegido por `es_admin` en el propio
    `page.tsx`. `src/components/admin/gestion-cuentas.tsx` es la única
    pieza de UI ahí.
  - `src/lib/supabase/{cliente,servidor}.ts` — clientes browser/server
  - `src/lib/tipos.ts` — tipos TS de las entidades
  - `src/lib/autenticacion.ts` — `emailInternoDesdeUsuario()`, construye el
    email sintético que Supabase Auth exige por dentro a partir del
    "usuario" que la dueña del negocio escribe (ver trampa #23)
  - `src/components/interno/nota-visita.tsx` — fórmula/notas/fotos por cita,
    se integra dentro de `ficha-clienta.tsx` (historial expandible)
  - `src/components/interno/configuracion-lealtad.tsx` — toggle + config del
    programa de lealtad, se renderiza debajo de `gestion-promociones.tsx` en
    `/panel/promociones` (mismo componente de página, no ruta nueva)
  - `src/components/interno/gestion-galeria.tsx` — subir/reordenar/borrar
    fotos de la galería pública, se renderiza debajo de
    `gestion-servicios.tsx` en `/panel/servicios` (mismo patrón: sin ruta ni
    ítem de nav nuevo, ver trampa #8)
  - `src/components/interno/configuracion-negocio.tsx` — nombre, teléfono,
    biografía, color de marca, logo e instrucciones de pago Yape/Plin/
    efectivo, se renderiza en `/panel` (Inicio) en
    vez de la vieja tarjeta estática de "Negocio". El color se aplica en
    la carta pública pisando `--color-rosado` en un wrapper de
    `[slug]/page.tsx` (Tailwind v4 ya usa esa variable en sus clases, no
    hace falta tocar componente por componente). Solo se persiste
    `color_marca` si la dueña del negocio tocó el selector de color en esta
    sesión o ya tenía uno guardado (`colorTocado`, ver trampa #27) — si
    no, guardar cualquier otro campo del formulario dejaría un color por
    defecto fijo sin que lo haya elegido, pisando el acento adaptado al
    tema (claro/oscuro) de quien visite su página.
  - `app/(interno)/panel/manifest.webmanifest/route.ts` — manifest de PWA
    dinámico por sesión, ver Progreso y trampa #25. `public/icono-app.svg`
    + `icono-app-{180,192,512}.png` son el ícono genérico de respaldo
    cuando la dueña del negocio no subió logo propio.
  - `src/lib/disponibilidad.ts` — `generarHorariosDisponibles()` usa el
    horario de atención semanal del negocio y se comparte entre
    `calendario-disponibilidad.tsx` (calendario del mes) y el selector de
    horario dentro de `modal-reserva.tsx` (mismo modal, dos vistas).
  - `src/components/publico/calendario-disponibilidad.tsx` — calendario
    navegable por mes en la reserva pública, días sin horarios libres
    tachados y deshabilitados.
  - `src/components/interno/gestion-bloqueos.tsx` — bloqueos manuales de
    agenda (día completo o rango de horas), se renderiza debajo de
    `gestion-agenda.tsx` en `/panel/agenda` (sin ruta ni ítem de nav
    nuevo, trampa #8).
  - `src/components/campo-con-icono.tsx` — input con ícono a la izquierda,
    compartido entre `modal-reserva.tsx`, `registro/page.tsx` e
    `ingresar/page.tsx`. **No usar en `type="date"`/`type="time"`** (trampa #16).
  - `src/components/icono-marca.tsx` — el monograma "F" de Florece
    (componente propio, no un ícono de lucide-react), usado donde el
    ícono funciona como marca de la plataforma: `encabezado.tsx`,
    `[slug]/page.tsx`, `registro/page.tsx`, `ingresar/page.tsx`,
    `recibo/[id]/page.tsx`, `(publico)/page.tsx`. El pétalo va siempre
    en dorado fijo (no `currentColor`) — ver Progreso, "Marca Florece".
  - `src/lib/formato.ts` — `formateadorPrecio` compartido (`Intl.NumberFormat`
    es-PE / soles, símbolo `S/`). Estaba duplicado igual en 9 archivos; se
    extrajo acá al cambiar de ARS a PEN para no tener que tocar los 9 de
    nuevo la próxima vez. Los formateadores de *fecha* siguen en `es-AR` en
    cada archivo (formato de fecha idéntico entre países, no hacía falta
    tocarlos ni vale la pena unificarlos todavía).
  - Paleta y tipografía como tokens de Tailwind en `src/app/globals.css`
    (`bg-fondo`, `text-texto-primario`, `font-titulo`, `font-cuerpo`, etc.) —
    mismos nombres que `diseno-sistema/`. Ahí mismo viven las animaciones
    compartidas (`animar-aparecer`, `animar-hoja-modal`, etc.) y la regla de
    `font-size: 16px` en inputs (fix de zoom de iOS).
  - Modo oscuro: `src/components/interno/toggle-tema.tsx` (toggle sol/luna
    en la nav), script bloqueante inline en `layout.tsx` (fija `data-theme`
    antes del primer paint), y en `globals.css` un `@media
    (prefers-color-scheme: dark)` + `:root[data-theme="dark"]` con los
    mismos valores en los dos (ver trampa #26 sobre por qué mantenerlos
    sincronizados a mano es frágil). `--color-rosado`/`--color-dorado`/
    `--color-alerta` están afinados para uso de BOTÓN sólido con texto
    blanco; `--color-rosado-texto` (más claro) es el que hay que usar para
    texto/íconos/links sueltos, y `--color-dorado-boton`/`--color-alerta-
    boton` (más oscuros) para los pocos botones sólidos de esos dos
    colores — ver trampa #28 antes de agregar un uso nuevo de cualquiera
    de estos tres colores como fondo sólido o como texto suelto.
  - Íconos: `lucide-react` (instalado en `web/`).
  - `src/components/interno/generador-estados.tsx` — canvas + QR para
    estados de WhatsApp/redes, ver Progreso. Dependencia `qrcode` (+
    `@types/qrcode`) nueva en `package.json`.
  - `src/lib/soporte.ts` — número de WhatsApp de soporte de la
    plataforma (`WHATSAPP_SOPORTE`, hoy `+51912382709`) y
    `urlWhatsappSoporte()`. No confundir con el teléfono de cada
    negocio registrado, que es el suyo propio.
  - `src/lib/instrucciones-pago.ts` — presenta el dato de pago y el texto
    de ayuda según el método elegido (Yape, Plin o efectivo), compartido
    por la confirmación y `/reserva/[token]`.
  - `src/lib/csv.ts` — `descargarCSV()`, exportación genérica usada por
    Clientas y Agenda (ver Progreso, "Fase 1 de auditoría premium").
  - `(publico)/terminos`, `(publico)/privacidad` — páginas legales
    estáticas, contenido real específico de esta plataforma (ver
    Progreso).
  - `src/components/interno/boton-instalar-app.tsx`,
    `src/components/interno/enlace-publico.tsx`,
    `src/components/interno/boton-ayuda.tsx` — los tres botones sueltos
    de la entrada de Progreso "Tres botones sueltos".
  - `src/lib/reportes.ts` — `ingresosPorMes()`/`topServiciosPorIngreso()`,
    agregación pura (sin datos, sin JSX) para la tarjeta de "Ingresos" en
    `/panel`. `src/components/interno/reportes-ingresos.tsx` es la parte
    de presentación, ver trampa #29 sobre el bug de altura en el gráfico
    de barras hecho con flexbox.
  - `src/components/interno/gestion-resenas.tsx` — CRUD de reseñas en
    `/panel/promociones`. `src/components/publico/seccion-resenas.tsx` —
    la muestra en la carta pública, se auto-oculta si no hay ninguna
    reseña visible (ver Progreso, Fase 2 ítem 3).
  - `src/components/interno/gestion-personal.tsx` — CRUD de personal en
    `/panel/servicios`, arriba de `gestion-servicios.tsx` (que ahora
    recibe `personal` como prop para el selector de profesional
    asignada). `gestion-agenda.tsx` y `gestion-bloqueos.tsx` también
    reciben `personal` para el filtro/selector — todos ocultan la UI de
    personal por completo si la cuenta no cargó a nadie (trampa #8, y
    ver Progreso "Spa multi-servicio, Fase 1").
  - `src/components/publico/seccion-equipo.tsx` — "Nuestro equipo" en la
    carta pública, mismo patrón de auto-ocultarse que `seccion-
    resenas.tsx`. `seccion-servicios.tsx` agrupa por categoría (solo si
    hay más de una presente) y resuelve el nombre de la profesional
    para `tarjeta-servicio.tsx`. `modal-reserva.tsx` y `calendario-
    disponibilidad.tsx` mandan `servicio.id_empleado` como
    `p_id_empleado` a las RPC de disponibilidad — ver Progreso "Spa
    multi-servicio, Fase 2".
  - `src/components/interno/tour-bienvenida.tsx` — modal de bienvenida de
    5 pasos en `/panel`, ver Progreso Fase 2 ítem 4. Se muestra solo si
    `usuarios_negocios.tour_completado` es `false` (estado de cuenta
    en la base, no `localStorage` — a propósito, ver esa misma entrada de
    Progreso).
  - Notificaciones push (Fase 3): `public/sw.js` (service worker, nuevo),
    `src/lib/notificaciones-push.ts` (suscribir/desuscribir desde el
    navegador), `src/components/interno/toggle-notificaciones.tsx`
    (campanita en la nav), `src/lib/enviar-push.ts` (envío server-side
    con `web-push`, nueva dependencia), `src/app/api/notificaciones/
    {cuenta-pendiente,nueva-reserva}/route.ts` (Route Handlers que
    mandan el push real y limpian suscripciones vencidas). Variables de
    entorno `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` /
    `VAPID_SUBJECT` en `.env.local` y Vercel (las tres). Ver Progreso
    "Fase 3" y trampa #31 (limitación de Playwright/Chromium headless
    para probar el flujo 100% real).
  - `src/components/interno/cola-espera.tsx` — cola de espera de
    barbería en `/panel/agenda`, suscripta a Supabase Realtime.
    `src/components/publico/unirse-fila.tsx` — vista del cliente en
    `(publico)/[slug]/fila/page.tsx`, con polling cada 5s en vez de
    Realtime (ver por qué en la entrada de `cola_espera` de arriba).
    Ver Progreso "Barbería — cola de espera en vivo" y trampa #33.
- **.env.local** de `web/` ya apunta al proyecto real (`NEXT_PUBLIC_SUPABASE_URL`
  + clave pública `sb_publishable_...`, no es secreta).
