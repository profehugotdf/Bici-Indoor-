# Sala en vivo de Bici Indoor

Es el servidor que permite que varias personas pedaleen la misma ruta al mismo tiempo, cada una en su casa.
Hace de relevo: cada teléfono manda una vez por segundo su distancia, velocidad, potencia, cadencia y pulso, y la sala se lo pasa a los demás.
No guarda sesiones ni datos de nadie. Cada sala se borra sola 12 horas después de creada.

Lo arma **una sola persona, una sola vez**. Los demás entran con el link de invitación y no tienen que tocar nada.

## Publicarlo en Cloudflare (gratis)

1. Creá una cuenta en <https://dash.cloudflare.com/sign-up>. Alcanza con el plan gratis y no pide tarjeta.
2. En el panel entrá a **Workers & Pages** y tocá **Create application**.
3. Elegí **GitHub**. La primera vez te pide autorizar a Cloudflare: dale acceso al repositorio **Bici-Indoor-**.
4. Elegí el repositorio **Bici-Indoor-** y completá:
   - **Project name / Worker name:** `bici-sala`. Tiene que ser exactamente ese nombre, porque es el que figura en `wrangler.jsonc`.
   - **Root directory** (o "Path"): `sala`
   - **Build command:** dejalo vacío.
   - **Deploy command:** el que viene, `npx wrangler deploy`.
5. Tocá **Save and Deploy** y esperá un minuto a que diga que terminó.
6. Cloudflare te muestra la dirección del Worker, del estilo `https://bici-sala.TU-USUARIO.workers.dev`. Copiala.
7. Abrí esa dirección en el navegador. Tiene que decir **"Sala de Bici Indoor: funcionando"**.
8. En la app, entrá a **Más → En vivo con otros (sala) → Servidor de la sala**, pegá la dirección y tocá **Probar el servidor**.

A partir de ahí, cada vez que se suba un cambio a `sala/` en GitHub, Cloudflare lo vuelve a publicar solo.

## Cuánto cuesta

Nada. Con el plan gratis, hoy (según la [documentación de Cloudflare](https://developers.cloudflare.com/durable-objects/platform/pricing/)) entran:
- 100.000 pedidos por día; los mensajes que llegan por WebSocket cuentan 20 por pedido.
- 13.000 GB-s de tiempo por día.

Una carrera de una hora con 4 personas usa unos 720 pedidos y unos 450 GB-s. Si algún día se pasara del límite, la sala deja de responder hasta el día siguiente: no se cobra nada.

## Cómo se usa (en la app)

1. El que arma la carrera carga la ruta y entra a **Más → En vivo con otros (sala) → Crear sala**. Ahí elige si hay rebufo entre ustedes.
2. Toca **📨 Invitar** y manda el link por WhatsApp. El que lo abre pone su nombre y entra. Si no tiene la ruta, la recibe sola.
3. Cuando todos dicen "listo ✓" y tienen el rodillo conectado, el que creó la sala toca **🏁 Largar**. Todos ven la misma cuenta de 10 segundos y arrancan juntos.
4. Durante la carrera cada uno ve a los demás en la vista 3D y en la tabla de abajo. Si se corta internet, cada uno sigue pedaleando normal y su sesión se guarda igual.
5. Al final, el resumen muestra el orden de llegada. El creador puede largar otra carrera en la misma sala.

## Archivos

- `worker.js`: el Worker y la clase `Sala` (un Durable Object por sala, con WebSockets que hibernan).
- `wrangler.jsonc`: la configuración (nombre `bici-sala`, la clase `Sala` y su migración).
