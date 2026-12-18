# InvitaEventGT — Invitaciones digitales + CRM

Plataforma Angular 17 para vender y gestionar invitaciones digitales para **bodas, cumpleaños y otros eventos**. Incluye:

- **Landing page bilingüe** (Español → Quetzales · Inglés → Dólares) con paquetes/combos y todo lo que incluye el servicio.
- **Motor de plantillas temático** con **30 presets** (10 bodas · 10 cumpleaños · 10 otros eventos) en colores pastel (beige/blanco/negro) y tipografías curvas.
- **Invitación interactiva**: cuenta regresiva, itinerario, mapa, galería con lightbox, mesa de regalos y **RSVP en línea**.
- **CRM interno con login** (Supabase Auth) para crear eventos, gestionar invitados y ver confirmaciones.
- **Base de datos Postgres (Supabase)** con seguridad por filas (RLS).

---

## 1. Instalar y correr

```bash
npm install
npm start          # http://localhost:4200
npm run build      # build de producción -> dist/invitaeventgt
```

## 2. Rutas

| Ruta | Descripción |
|------|-------------|
| `/` | Landing page (público) |
| `/plantillas` | Galería de las 30 plantillas |
| `/p/:presetId` | Vista previa de una plantilla (datos de muestra) |
| `/i/:slug` | Invitación real de un cliente (datos de Supabase) |
| `/admin/login` | Login del CRM |
| `/admin` | Panel: lista de eventos |
| `/admin/evento/:id` | Editar evento, invitados y confirmaciones (`new` para crear) |

## 3. Configurar Supabase

1. El proyecto ya está vinculado en `src/environments/environment.ts`
   (URL + **publishable key**, segura para el navegador).
   > ⚠️ Nunca pongas la *secret key* en el frontend: omite las reglas de seguridad (RLS).
2. En Supabase abre **SQL Editor → New query**, pega el contenido de
   [`supabase/schema.sql`](supabase/schema.sql) y ejecútalo. Crea las tablas
   `events`, `guests`, `rsvps` con sus políticas RLS.
3. Crea tu usuario administrador en **Authentication → Users → Add user**
   (email + contraseña). Con esas credenciales ingresas en `/admin/login`.

### Cómo funciona la seguridad (RLS)
- Cualquiera puede **leer** una invitación solo si su evento está en estado `active`.
- Cualquiera puede **enviar un RSVP** a un evento activo.
- Solo el **dueño autenticado** ve/edita sus eventos, invitados y confirmaciones.

## 4. Flujo de trabajo típico

1. Entra a `/admin/login`.
2. **Nuevo evento** → elige plantilla, llena datos, pon estado **Activo**, guarda.
3. Copia el link `/i/tu-slug` y compártelo por WhatsApp.
4. Las confirmaciones llegan a la pestaña **Confirmaciones** del evento.

## 5. Personalizar precios e idioma

- Paquetes y precios (GTQ/USD): `src/app/core/i18n.service.ts` → `PACKAGES`.
- Textos ES/EN: mismo archivo (`ES` / `EN`).
- WhatsApp y marca: `src/environments/environment.ts`.

## 6. Plantillas (presets)

Definidas en `src/app/core/presets.ts`. Cada preset controla colores, fuentes,
layout e imagen. Para añadir o ajustar estilos, edita ese arreglo. El render es
único y temático mediante CSS variables (`InvitationComponent`).

## 7. Deploy (Vercel)

El repo incluye `vercel.json` con rewrite SPA. Build command: `npm run build`,
output: `dist/invitaeventgt`. Recuerda configurar las variables en
`environment.ts` antes de desplegar.

---

## Estructura

```
src/app/
  core/           modelos, presets, i18n, supabase, auth.guard
  pages/
    landing/      landing bilingüe + precios
    templates/    galería de 30 plantillas
    invitation/   motor temático (preview y en vivo) + RSVP
  admin/          login, layout, dashboard, editor de evento
supabase/schema.sql   esquema Postgres + RLS
```

---

## 8. Álbum de fotos de invitados

Los invitados escanean un QR en la mesa y suben fotos (máximo 15 por carga) desde `/f/:slug`. Cada foto va **directo** a la carpeta de Google Drive u OneDrive de los novios: la Edge Function `photos-upload` abre una sesión de subida reanudable con la cuenta de los novios y reenvía la foto por partes de 3.75 MB; no se guarda en Supabase Storage.

| Ruta | Descripción |
|------|-------------|
| `/admin/fotos` | Crear álbumes y generar el código de 6 dígitos (vale un mes exacto) |
| `/admin/restablecer` | Crear contraseña nueva desde el enlace de recuperación |
| `/fotos` | Portal de los novios: ingreso con código |
| `/fotos/panel` | Conectar Drive/OneDrive, link, QR (PNG/SVG), conteo de fotos |
| `/fotos/tarjeta` | Tarjeta de mesa para imprimir (carta, doblar a la mitad) |
| `/f/:slug` | Página de subida para invitados |

### Backend

1. SQL Editor: ejecutar `supabase/photos.sql` (después de `schema.sql`) y luego `supabase/photos-cron.sql`. Si ya habías corrido una versión anterior de `photos.sql`, ejecutá también `supabase/photos-fecha.sql`.
2. Desplegar las funciones sin verificación JWT:
   ```bash
   supabase functions deploy photos-oauth --no-verify-jwt --project-ref vabjytlxjbvgktnzhybo
   supabase functions deploy photos-upload --no-verify-jwt --project-ref vabjytlxjbvgktnzhybo
   ```
3. Secretos de las funciones:
   ```bash
   supabase secrets set --project-ref vabjytlxjbvgktnzhybo APP_URL=https://invitaeventgt.vercel.app
   supabase secrets set --project-ref vabjytlxjbvgktnzhybo GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=...
   supabase secrets set --project-ref vabjytlxjbvgktnzhybo MS_CLIENT_ID=... MS_CLIENT_SECRET=...
   ```
   Redirect URI a registrar en Google Cloud (OAuth client tipo Web, scope `drive.file`) y en Microsoft Entra:
   `https://vabjytlxjbvgktnzhybo.supabase.co/functions/v1/photos-oauth/callback`
4. Authentication → URL Configuration → Redirect URLs: agregar
   `https://invitaeventgt.vercel.app/admin/restablecer` y `http://localhost:4200/admin/restablecer`.

Mientras los novios no conecten su cuenta, la página de invitados muestra que el álbum está por abrir y no acepta fotos.
