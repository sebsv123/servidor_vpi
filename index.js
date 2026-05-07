/**
 * servidor_vpi — Puente WhatsApp ↔ n8n
 *
 * Recibe mensajes de WhatsApp mediante whatsapp-web.js,
 * los reenvía al webhook de n8n y devuelve la respuesta al cliente.
 *
 * Variables de entorno (ver .env.example):
 *   N8N_WEBHOOK_URL   — URL del webhook de n8n (obligatorio)
 *   PORT              — Puerto HTTP para health check (opcional, default 3000)
 */

const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const http = require('http');

// ── Config ──────────────────────────────────────────────────────────────────
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL;
const PORT = process.env.PORT || 3000;

if (!N8N_WEBHOOK_URL) {
  console.error('[ERROR] Falta N8N_WEBHOOK_URL. Define la variable en .env');
  process.exit(1);
}

// ── Cliente WhatsApp ────────────────────────────────────────────────────────
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
});

client.on('qr', (qr) => {
  console.log('\n[QR] Escanea este código con tu WhatsApp:');
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
  console.log('[✓] WhatsApp conectado. Esperando mensajes...');
});

client.on('authenticated', () => {
  console.log('[✓] Sesión autenticada. No hará falta escanear QR de nuevo.');
});

client.on('auth_failure', (msg) => {
  console.error('[✗] Error de autenticación:', msg);
});

client.on('disconnected', (reason) => {
  console.log('[!] WhatsApp desconectado:', reason);
});

// ── Mensaje entrante → n8n → respuesta ──────────────────────────────────────
client.on('message', async (msg) => {
  // Ignorar mensajes del propio bot (evita loops)
  if (msg.fromMe) return;

  // Ignorar mensajes de grupos (opcional: descomentar para permitirlos)
  // if (msg.from.endsWith('@g.us')) return;

  const from = msg.from;       // número del remitente
  const body = msg.body;       // texto del mensaje
  const timestamp = msg.timestamp;

  console.log(`[→] Mensaje de ${from}: "${body}"`);

  try {
    // ── Enviar a n8n ──────────────────────────────────────────────────────
    const payload = {
      from,
      body,
      timestamp,
      type: 'whatsapp_incoming',
    };

    const response = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(`[✗] n8n respondió con status ${response.status}`);
      return;
    }

    // ── Procesar respuesta de n8n ──────────────────────────────────────────
    const data = await response.json();

    // n8n puede devolver un string plano o un objeto con { reply }
    let replyText = '';
    if (typeof data === 'string') {
      replyText = data;
    } else if (data && data.reply) {
      replyText = data.reply;
    } else if (data && data.response) {
      replyText = data.response;
    } else if (data && data.text) {
      replyText = data.text;
    } else if (data && data.message) {
      replyText = data.message;
    } else {
      replyText = JSON.stringify(data);
    }

    if (replyText.trim()) {
      await msg.reply(replyText);
      console.log(`[←] Respuesta enviada a ${from}: "${replyText.slice(0, 80)}..."`);
    }
  } catch (err) {
    console.error(`[✗] Error al procesar mensaje de ${from}:`, err.message);
  }
});

// ── Health check HTTP ───────────────────────────────────────────────────────
const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      whatsapp: client.info ? 'connected' : 'connecting',
      phone: client.info ? client.info.wid.user : null,
    }));
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(PORT, () => {
  console.log(`[✓] Health check en http://localhost:${PORT}/health`);
});

// ── Arranque ────────────────────────────────────────────────────────────────
console.log('[~] Iniciando cliente de WhatsApp...');
client.initialize();
