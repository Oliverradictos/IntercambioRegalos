# 🎁 Sobre Secreto — Intercambio de Regalos sin Trampas

Aplicación web gratuita, instantánea (**0 segundos de espera**) y **a prueba de trampas** para organizar sorteos de intercambio de regalos / amigo secreto.

## 🛡️ ¿Por qué nadie puede hacer trampa?

- **Cifrado real AES-256-GCM por sobre:** Cada participante recibe un código secreto único de 6 caracteres (más de mil millones de combinaciones) derivado con **PBKDF2-HMAC-SHA256 (150,000 iteraciones)**. Si alguien selecciona el nombre de otra persona, no podrá abrir su sobre sin la clave de esa persona.
- **Organizador en Modo Ciego:** Quien crea el sorteo también puede participar sin ver los resultados. Los códigos aparecen ocultos en el panel y se pueden **destruir del dispositivo** al terminar de enviarlos.
- **Sin filtración por tamaño ni inspección de código:** Cada sobre cifrado tiene exactamente 44 bytes (bloque de texto plano fijo con relleno aleatorio) y vincula el ID del sorteo, índice y nombre mediante **AAD (Authenticated Associated Data)** para impedir intercambios o alteraciones.
- **Sello Oficial SHA-256 (`#XXXX-XXXX`):** Todos los participantes ven la misma huella del sorteo para verificar que nadie lo alteró ni lo repitió a escondidas.
- **Escudo anti-mirones:** Botón de mantener presionado para revelar, botón rápido de ocultar y auto-ocultamiento al cambiar de pestaña.
- **Privacidad total (Zero-Server):** Los datos cifrados viajan en el fragmento `#` de la URL, que nunca se envía a ningún servidor.

## ✨ Funciones incluidas

- Asistente en 3 pasos: datos del evento, participantes (con gustos/pistas y pegado rápido en lote) y exclusiones mutuas o direccionales.
- Opción para evitar parejas recíprocas (`A ↔ B`).
- 4 temas visuales festivos.
- Reparto por **WhatsApp con 1 clic**, copia de mensaje, **código QR** generado localmente y **tarjetas recortables para imprimir**.
- Tarjeta recordatorio descargable en **PNG** y recordatorio para calendario **`.ics`**.
- **Modo demostración interactiva** para probar el sistema antes de crear tu sorteo real.

---

## 🚀 Cómo subirlo GRATIS y SIN tiempos de espera

Al ser una aplicación 100% estática (sin backend que se "duerma"), carga en menos de 1 segundo en cualquier hosting gratuito:

### Opción 1: Render Static Site (Gratis y sin tiempos de espera)
> **Importante:** En Render elige **Static Site** (NO "Web Service"). Los *Static Sites* de Render son 100% gratuitos y **nunca se duermen** (0 segundos de espera).

1. Sube esta carpeta a un repositorio en **GitHub**.
2. Entra a [render.com](https://render.com) → **New +** → **Static Site** (o usa **Blueprint** para detectar automáticamente `render.yaml`).
3. Conecta tu repositorio:
   - **Build Command:** `npm ci && npm run build`
   - **Publish Directory:** `dist`
4. Pulsa **Create Static Site**. En ~1 minuto tendrás tu enlace `https://tu-sorteo.onrender.com` funcionando para siempre y al instante.

### Opción 2: Cloudflare Pages / Vercel / Netlify (Gratis y al instante)
- **Vercel:** Importa el repo en [vercel.com](https://vercel.com) → detecta `vercel.json` automáticamente → **Deploy**.
- **Netlify:** Arrastra la carpeta `dist/` (tras correr `npm run build`) en [app.netlify.com/drop](https://app.netlify.com/drop) o conecta tu GitHub (`netlify.toml` incluido).
- **Cloudflare Pages:** Conecta tu GitHub en Cloudflare Pages → Build command `npm run build`, Output directory `dist`.

---

## 💻 Desarrollo local

```bash
npm install
npm run dev      # Servidor de desarrollo
npm test         # Pruebas criptográficas y del algoritmo de sorteo
npm run build    # Compilar versión de producción en dist/
```
