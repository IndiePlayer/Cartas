# Colección TCG

Aplicación Next.js para administrar una colección de cartas con perfiles, sobres
canjeables y progreso guardado en Supabase.

## Preparar Supabase

1. Crea un proyecto de Supabase y prepara las tablas que aparecen en el volcado de referencia [`public_cards_rows.sql`](./public_cards_rows.sql).
2. Ejecuta [`supabase/migration_collection_experience.sql`](./supabase/migration_collection_experience.sql) en el SQL Editor.
3. Asigna cada carta al sobre correspondiente mediante `cards.pack_id`. Añade un código único por sobre en `packs.code`.
4. Sube las imágenes de las cartas a **Storage → `card-images`** y guarda su URL pública en `cards.image_url`; en `cards.franchise`, indica el nombre de la franquicia. También se aceptan otras URL públicas, pero algunos sitios bloquean la carga desde la página o eliminan sus imágenes.
5. La interfaz de cartas actual no reproduce videos. Para prepararlos para una futura integración, súbelos a un bucket de Supabase Storage y guarda su URL pública en `cards.video_url`.

`public_cards_rows.sql` es un volcado de contexto y no está pensado para
ejecutarse directamente. La migración añade el canje atómico del código,
políticas para que cada persona solo lea sus propias cartas, los buckets públicos
`avatars` y `card-images` (con sus reglas de lectura; `avatars` permite cargar la
foto propia). El canje revela todas las cartas asignadas al
sobre y un código reclamado no se puede reutilizar. No ejecutes también
`supabase/schema.sql`: representa un modelo anterior distinto (`sets` y
`user_collections`).

## Ejecutar localmente

Usa Node.js compatible con Next.js 16 e instala las dependencias:

```bash
npm install
npm run dev
```

Configura estas variables en `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=tu-clave-publicable
```

Abre [http://localhost:3000](http://localhost:3000). Para probar registro y
canje, configura también en Supabase Auth las URL de redirección locales.
Para probar desde otro dispositivo de la misma red, abre `http://<IP-LAN>:3000`
y permite `http://<IP-LAN>:3000/auth/callback` en **Supabase → Authentication →
URL Configuration → Redirect URLs**. Inicia sesión también desde esa dirección:
`localhost` y la IP son orígenes distintos y no comparten cookies de sesión.
Para que HMR funcione desde la red local, agrega la IP del equipo a
`allowedDevOrigins` en `next.config.ts` y reinicia `npm run dev`.
El servidor de desarrollo no está optimizado para medir rendimiento; para esa
prueba usa `npm run build` y `npm run start`.

## Publicar en Vercel

Importa el repositorio en Vercel, conserva el preset Next.js y añade las mismas
dos variables en **Project Settings → Environment Variables** para los entornos
que vayas a utilizar. Configura en Supabase Auth el dominio de producción de
Vercel y la URL de callback de autenticación. No uses una clave `service_role`
en variables `NEXT_PUBLIC_*`.

El mensaje de la página de cierre se configura en
[`src/config/finale.ts`](./src/config/finale.ts), en
`FINAL_COLLECTION_MESSAGE`.

Para comprobar la versión de producción antes de desplegar:

```bash
npm run lint
npm run build
```
