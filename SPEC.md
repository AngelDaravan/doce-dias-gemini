# SPEC — La Correspondencia de Santa

## 1. Objetivo

**La Correspondencia de Santa** es una aplicación web festiva en español donde cualquier persona puede escribir y enviar una carta a Santa Claus indicando su nombre, su ciudad y su mensaje, recibir de inmediato una respuesta personalizada en formato de postal navideña y consultar las cartas enviadas recientemente.

La aplicación está diseñada desde cero para ejecutarse de forma sencilla en entorno local y desplegarse como contenedor de producción en **Google Cloud Run** (puerto `8080`, escucha en `0.0.0.0`).

---

## 2. Stack técnico

- **Framework**: Next.js `16.5.1` (App Router, Turbopack, `output: "standalone"` y `cacheComponents: true`)
- **Lenguaje**: TypeScript (`^5`)
- **UI y estilos**: React `19.3.1` y Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
- **Calidad de código**: ESLint `^10` (`eslint-config-next`)
- **Runtime y despliegue**: Node.js 22 (imagen `node:22-alpine` en `Dockerfile` multi-etapa para Google Cloud Run)

---

## 3. Funcionalidades

### Estética y ambientación
- Fondo completo con ilustración en estilo caricatura de un bosque ártico nevado (`public/bosque-artico.svg`: cielo polar, aurora boreal, montañas, cabaña iluminada, muñeco de nieve y pinos nevados), acompañado de una capa sutil de nieve animada (`.snow-layer`, que respeta `prefers-reduced-motion`).
- Encabezado degradado navideño (carmesí y verde pino) con remate de cinta festiva (`.candy-ribbon`) y paneles translúcidos (`backdrop-blur-md`) con bordes dorados para mantener el contraste y la legibilidad en escritorio y móvil.

### Formulario de envío (`Tu carta para Santa`)
- Ubicado en el panel izquierdo de [src/app/page.tsx](src/app/page.tsx).
- Incluye tres campos obligatorios con validación tanto en cliente como en servidor:
  - **Tu nombre** (máximo 80 caracteres).
  - **Tu ciudad** (máximo 80 caracteres).
  - **Tu carta para Santa** (máximo 500 caracteres, con contador en vivo `X / 500`).
- Ofrece **4 chips de sugerencias rápidas** (*Agradecer por este año*, *Preguntar por Rodolfo y los elfos*, *Contar una buena acción* y *Pedir un deseo especial*) que rellenan el área de texto con un clic.
- Botón **"Enviar carta al Polo Norte"** con manejo de errores accesible y estado deshabilitado durante la petición.

### Postal de Santa
- Ubicada en la primera pestaña (**"Postal de Santa"**) del buzón postal navideño en el panel derecho.
- Al enviar el formulario, muestra un estado de transición con el mensaje **"Los elfos están entregando tu carta..."**.
- Presenta la respuesta devuelta por `POST /api/carta` dentro de una postal con borde aéreo navideño, matasellos del Polo Norte, estampilla ilustrada, destinatario (`Para: [Nombre] · [Ciudad]`), fecha formateada y el mensaje de Santa Claus.

### Cartas recientes
- Ubicada en la segunda pestaña (**"Cartas recientes"**) del buzón postal navideño.
- Consulta `GET /api/carta` para listar las cartas almacenadas en la memoria del servidor (más recientes primero, hasta un máximo de 50 registros).
- Muestra remitente, ciudad, fecha/hora y contenido de cada carta, junto con un botón **"Ver postal de Santa"** para abrir su respuesta directamente en la pestaña **"Postal de Santa"**.

---

## 4. Estructura de archivos

```text
correspondencia-santa/
├── .dockerignore              # Exclusiones para Docker (node_modules, .next, .git, .env*)
├── .gcloudignore              # Exclusiones para despliegue desde código en Cloud Run
├── .gitignore                 # Exclusiones estándar de Next.js (incluye .env*)
├── Dockerfile                 # Build multi-etapa standalone escuchando en 0.0.0.0:8080
├── SPEC.md                    # Especificación técnica y funcional del proyecto
├── next.config.ts             # Configuración de Next.js con output: "standalone"
├── package.json               # Dependencias y scripts (dev, build, start, lint)
├── tsconfig.json              # Configuración de TypeScript y alias @/*
├── public/                    # Activos estáticos (incluye bosque-artico.svg)
└── src/
    ├── lib/
    │   ├── santa.ts           # Constantes, tipos y función generarRespuesta()
    │   └── cartas-store.ts    # Lista en memoria del servidor (máx. 50 cartas)
    └── app/
        ├── globals.css        # Fondo ártico, animación de nieve, .airmail-frame y .candy-ribbon
        ├── layout.tsx         # Layout raíz con lang="es", capa de nieve y metadatos
        ├── page.tsx           # Interfaz principal responsiva en dos paneles
        └── api/
            └── carta/
                └── route.ts   # Route Handlers GET y POST /api/carta
```

---

## 5. Cómo correr en local

### Requisitos previos
- Node.js 20 o superior (desarrollado y probado con Node.js `v26.15.0` y npm `11.21.3`).

### Modo desarrollo
```bash
npm install
npm run dev
```
Abrir `http://localhost:3000` en el navegador.

### Verificación de tipos, linter y compilación de producción
```bash
npx tsc --noEmit
npm run lint
npm run build
```

### Probar el servidor `standalone` en local (puerto `8080`)
Después de ejecutar `npm run build`, copiar los estáticos requeridos por el modo standalone e iniciar `server.js`:
```bash
cp -r public .next/standalone/public
cp -r .next/static .next/standalone/.next/static
PORT=8080 HOSTNAME=0.0.0.0 node .next/standalone/server.js
```
En Windows PowerShell:
```powershell
Copy-Item -Recurse -Force public .next/standalone/public
Copy-Item -Recurse -Force .next/static .next/standalone/.next/static
$env:PORT = "8080"
$env:HOSTNAME = "0.0.0.0"
node .next/standalone/server.js
```

---

## 6. Cómo desplegar en Cloud Run

La aplicación incluye `output: "standalone"` en `next.config.ts`, un `Dockerfile` multi-etapa listo para producción (puerto `8080`, `HOSTNAME="0.0.0.0"`, usuario no-root `nextjs`) y `.dockerignore` / `.gcloudignore` configurados.

### Opción A: Despliegue directo desde el código fuente
```bash
gcloud run deploy correspondencia-santa \
  --source . \
  --region us-central1 \
  --allow-unauthenticated
```

### Opción B: Construir imagen Docker manualmente y desplegar
```bash
docker build -t correspondencia-santa .
```
Para probar el contenedor localmente antes de subirlo:
```bash
docker run --rm -p 8080:8080 correspondencia-santa
```
Y desplegar la imagen alojada en Artifact Registry:
```bash
gcloud run deploy correspondencia-santa \
  --image REGION-docker.pkg.dev/PROJECT_ID/REPO/correspondencia-santa:latest \
  --port 8080 \
  --allow-unauthenticated
```

---

## 7. Decisiones tomadas

- **Respuestas prediseñadas sin IA por ahora**: `generarRespuesta({ nombre, ciudad, carta })` en `src/lib/santa.ts` selecciona entre 5 plantillas festivas en español que incorporan el nombre y la ciudad del remitente, agradecen la carta y mencionan a los elfos, a Rodolfo o al trineo. Se aisló en su propio módulo para poder reemplazarla por un SDK de IA sin cambiar la API ni el frontend.
- **Almacenamiento en memoria del servidor**: `src/lib/cartas-store.ts` mantiene las cartas en un arreglo en memoria (`globalThis` para conservarlas durante recargas en desarrollo) limitado a las últimas 50 cartas (`MAX_CARTAS_EN_MEMORIA = 50`). Esto evita depender de una base de datos en esta etapa inicial.
- **Compatibilidad con Next.js 16 (`cacheComponents: true`)**: en lugar de `export const dynamic = 'force-dynamic'` (no soportado cuando `cacheComponents` está activo), `GET /api/carta` invoca `await connection()` de `next/server` para garantizar ejecución dinámica por petición.
- **Tipografía sin dependencias externas en tiempo de compilación**: se definieron pilas tipográficas del sistema en `src/app/globals.css` (`Georgia` / serif para la postal y `system-ui` / sans-serif para el formulario) para que `npm run build` sea determinista y funcione también en entornos sin acceso de red hacia Google Fonts.
- **Ilustración vectorial local para el fondo (`public/bosque-artico.svg`)**: el paisaje ártico en caricatura se almacena como SVG estático en `public/` para escalar con nitidez en cualquier pantalla, cargarse rápido sin dependencias externas y poder reemplazarse fácilmente por un `.png`/`.webp` en `src/app/globals.css` si se desea.
- **Validación estricta en API**: `POST /api/carta` valida cadenas no vacías tras `.trim()` y aplica límite de 500 caracteres a la carta (y 80 a nombre y ciudad), devolviendo `400 Bad Request` con mensajes claros en español.

---

## 8. Pendientes

- **Conectar un modelo de IA para que Santa responda**: sustituir la implementación basada en plantillas dentro de `generarRespuesta()` (`src/lib/santa.ts`) por una llamada a un modelo generativo (por ejemplo, Gemini API / Vertex AI), conservando moderación, tono navideño y manejo de errores/fallback.
- **Guardar las cartas de forma permanente**: reemplazar el almacén en memoria de `src/lib/cartas-store.ts` por una base de datos persistente (como Firestore o Cloud SQL) para que el historial sobreviva entre reinicios y múltiples instancias de Cloud Run.
- **Mejoras opcionales a futuro**: paginación o filtrado en "Cartas recientes", moderación de contenido enviado por usuarios y pruebas automatizadas E2E sobre el flujo completo.
