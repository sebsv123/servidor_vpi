# Servidor VPI — WhatsApp Bot con DeepSeek

Bot de WhatsApp para **Valentín Protección Integral** usando `whatsapp-web.js` + DeepSeek API.

## Arquitectura

```
WhatsApp (móvil + bot) ──► whatsapp-web.js ──► DeepSeek API (deepseek-chat)
       ▲                                              │
       └────────────────── respuesta ◄─────────────────┘
```

- El móvil sigue funcionando en paralelo gracias al multi-device de WhatsApp.
- No necesita n8n, ngrok ni cloudflared — la IA responde directamente.
- Sesión persistente con `LocalAuth` — no pide QR al reiniciar.

## Requisitos

- Windows 10/11 o AntiX Linux
- Node.js 18+ (el `setup.bat` lo instala automáticamente)
- API key de DeepSeek (gratis en https://platform.deepseek.com/api_keys)
- Conexión a Internet

## Instalación Rápida (Windows — doble clic)

```cmd
git clone https://github.com/sebsv123/servidor_vpi.git
cd servidor_vpi
```

Ejecuta `setup.bat` como Administrador (doble clic). Luego:

```cmd
# Editar .env con tu API key
notepad .env
# Poner: DEEPSEEK_API_KEY=sk-xxxxxxxxxxxxxxxx

# Arrancar con PM2
pm2 start ecosystem.config.js

# Escanear QR con WhatsApp
# WhatsApp > Menú > Dispositivos vinculados > Vincular dispositivo
```

## Instalación Manual (cualquier SO)

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar .env
cp .env.example .env
nano .env   # pegar DEEPSEEK_API_KEY

# 3. Arrancar
node index.js
# o con PM2: pm2 start ecosystem.config.js
```

## Comandos del Bot

| Comando | Descripción |
|---------|-------------|
| `!ping` | Verifica que el bot responde |
| `!status` | Muestra estado del servidor, WhatsApp y DeepSeek |
| `!reset` | Reinicia la conversación actual |

## Variables de Entorno

| Variable | Obligatoria | Descripción |
|----------|-------------|-------------|
| `DEEPSEEK_API_KEY` | ✅ Sí | API key de DeepSeek (https://platform.deepseek.com/api_keys) |
| `PORT` | ❌ No | Puerto para health check (default: `3000`) |

## Health Check

```
GET http://localhost:3000/health
```

Respuesta:
```json
{
  "status": "ok",
  "whatsapp": "connected",
  "phone": "34603448765",
  "deepseek": "configured",
  "conversations": 3
}
```

## Gestión con PM2

| Comando | Descripción |
|---------|-------------|
| `pm2 start ecosystem.config.js` | Iniciar el servidor |
| `pm2 stop servidor-vpi` | Detener |
| `pm2 restart servidor-vpi` | Reiniciar |
| `pm2 logs servidor-vpi` | Ver logs |
| `pm2 save` | Guardar procesos |
| `pm2 startup` | Arranque automático al iniciar sistema |

## Solución de Problemas

**El QR no aparece o error de autenticación:**
```cmd
pm2 delete servidor-vpi
rmdir /s .wwebjs_auth
pm2 start ecosystem.config.js
```

**DeepSeek no responde:**
- Verifica que `DEEPSEEK_API_KEY` sea correcta en `.env`
- Prueba con curl: `curl https://api.deepseek.com/v1/chat/completions -H "Authorization: Bearer sk-xxx" -H "Content-Type: application/json" -d "{\"model\":\"deepseek-chat\",\"messages\":[{\"role\":\"user\",\"content\":\"Hola\"}]}"`

**Error "fetch is not defined":** Usa Node.js 18+ o ejecuta `npm install node-fetch@2`

## Licencia

MIT
