# Servidor VPI — Puente WhatsApp ↔ n8n

Conecta el número **+34 603 44 87 65** al agente de seguros IA existente en [`agente_seguros_ai`](https://github.com/sebsv123/agente_seguros_ai).

## Arquitectura

```
WhatsApp (móvil + bot) ──► whatsapp-web.js ──► POST /webhook ──► n8n ──► DeepSeek
       ▲                                                                    │
       └─────────────────────── respuesta ◄─────────────────────────────────┘
```

- El móvil sigue funcionando en paralelo gracias al multi-device de WhatsApp.
- El túnel ya está resuelto con **cloudflared** en `agente_seguros_ai` — no hace falta ngrok.
- No reinventamos el agente — ese ya existe en el otro repo.

## Requisitos

- Windows 10/11 o AntiX Linux
- Node.js 18+ (el `setup.bat` lo instala automáticamente)
- Conexión a Internet

## Instalación (Windows — con doble clic)

1. Clona este repositorio:
   ```cmd
   git clone https://github.com/sebsv123/servidor_vpi.git
   cd servidor_vpi
   ```

2. Ejecuta `setup.bat` como Administrador (doble clic):
   - Instala Node.js si no lo tienes
   - Instala PM2 globalmente
   - Ejecuta `npm install`
   - Crea `.env` desde `.env.example`

3. Edita el archivo `.env`:
   ```
   N8N_WEBHOOK_URL=https://tudominio.cloudflared.com/webhook/whatsapp
   ```

4. Arranca el servidor:
   ```cmd
   pm2 start ecosystem.config.js
   ```

5. Escanea el código QR con tu WhatsApp:
   - Abre WhatsApp → Menú (⋮) → Dispositivos vinculados → Vincular un dispositivo
   - Apunta la cámara al QR que aparece en la terminal

6. Verifica que funciona:
   ```
   http://localhost:3000/health
   ```
   Debería responder: `{"status":"ok","whatsapp":"connected","phone":"34603448765"}`

## Instalación (AntiX Linux — backup)

```bash
# 1. Instalar Node.js 22.x
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs chromium

# 2. Clonar e instalar
git clone https://github.com/sebsv123/servidor_vpi.git
cd servidor_vpi
npm install

# 3. Configurar .env
cp .env.example .env
nano .env   # pegar N8N_WEBHOOK_URL

# 4. Instalar PM2 y arrancar
sudo npm install -g pm2
pm2 start ecosystem.config.js
pm2 save
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u $(whoami) --hp /home/$(whoami)

# 5. Escanear QR
pm2 logs servidor-vpi
```

## Gestión con PM2

| Comando | Descripción |
|---------|-------------|
| `pm2 start ecosystem.config.js` | Iniciar el servidor |
| `pm2 stop servidor-vpi` | Detener el servidor |
| `pm2 restart servidor-vpi` | Reiniciar el servidor |
| `pm2 logs servidor-vpi` | Ver logs en tiempo real |
| `pm2 save` | Guardar la lista de procesos |
| `pm2 startup` | Arranque automático al iniciar Windows/Linux |

## Variables de Entorno

| Variable | Obligatoria | Descripción |
|----------|-------------|-------------|
| `N8N_WEBHOOK_URL` | ✅ Sí | URL del webhook de n8n (ej: `https://tunel.cloudflared.com/webhook/whatsapp`) |
| `PORT` | ❌ No | Puerto para health check (default: `3000`) |

## Formato del Payload a n8n

```json
{
  "from": "34603448765@c.us",
  "body": "Hola, quiero información sobre seguros",
  "timestamp": 1712345678,
  "type": "whatsapp_incoming"
}
```

## Formato de Respuesta esperada de n8n

El webhook debe devolver JSON. El servidor acepta estos formatos:

```json
{ "reply": "Texto de respuesta" }
{ "response": "Texto de respuesta" }
{ "text": "Texto de respuesta" }
{ "message": "Texto de respuesta" }
"Texto de respuesta plano"
```

## Health Check

```
GET http://localhost:3000/health
```

Respuesta:
```json
{
  "status": "ok",
  "whatsapp": "connected",
  "phone": "34603448765"
}
```

## Sesión Persistente

La sesión de WhatsApp se guarda en `./.wwebjs_auth/`. Al reiniciar el servidor **no hará falta escanear el QR de nuevo**, siempre que no se borre esa carpeta.

## Solución de Problemas

**El QR no aparece:**
```cmd
pm2 delete servidor-vpi
rmdir /s .wwebjs_auth
pm2 start ecosystem.config.js
```

**Error de autenticación:**
- Abre WhatsApp → Dispositivos vinculados → Cierra sesión del dispositivo antiguo
- Borra `.wwebjs_auth/` y reinicia

**n8n no responde:**
- Verifica que `N8N_WEBHOOK_URL` sea correcta
- Verifica que cloudflared esté activo en `agente_seguros_ai`
- Prueba con curl: `curl -X POST <N8N_WEBHOOK_URL> -H "Content-Type: application/json" -d "{\"test\":true}"`

## Licencia

MIT
