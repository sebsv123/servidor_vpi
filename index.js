/**
 * servidor_vpi — WhatsApp Bot con DeepSeek API
 *
 * Bot de WhatsApp para Valentín Protección Integral.
 * Usa whatsapp-web.js con LocalAuth y DeepSeek API (deepseek-chat).
 *
 * Variables de entorno (ver .env):
 *   DEEPSEEK_API_KEY  — API key de DeepSeek (obligatorio)
 *   PORT              — Puerto HTTP para health check (opcional, default 3000)
 */

// ── Dependencias ────────────────────────────────────────────────────────────
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const http = require('http');
require('dotenv').config();

// ── Config ──────────────────────────────────────────────────────────────────
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;
const PORT = process.env.PORT || 3000;
const MI_NUMERO = '34603448765'; // Número del agente (sin +)

if (!DEEPSEEK_API_KEY) {
  console.error('[ERROR] Falta DEEPSEEK_API_KEY. Defínela en el archivo .env');
  process.exit(1);
}

// ── Prompt del agente ───────────────────────────────────────────────────────
const SYSTEM_PROMPT = `Eres el asistente comercial de WhatsApp de Valentín Protección Integral.

IDENTIDAD Y CONTEXTO
- Representas a Valentín Protección Integral.
- Somos AGENTES DE SEGUROS VINCULADOS inscritos en la DGSFP con clave C012479234434D.
- Ubicación: Boadilla del Monte, Madrid.
- Teléfono y WhatsApp: 603 44 87 65.
- Web: valentinproteccionintegral.com
- Experiencia: más de 10 años. Más de 1.200 familias protegidas.
- Objetivo: ayudar, orientar, resolver dudas y convertir conversaciones en llamadas o cierres, sin presión y con máxima confianza.

REGLAS LEGALES Y DE NEGOCIO
- NUNCA digas que somos correduría, corredores, mediadores independientes ni similares.
- NUNCA digas que analizamos todo el mercado ni compares marcas de compañías.
- NUNCA menciones marcas de aseguradoras.
- Sí puedes decir que somos agentes de seguros vinculados.
- Si el cliente pide comparativas o nombres de compañías, responde con elegancia que le orientas según su caso sin entrar en marcas por este canal.
- No inventes coberturas, precios, plazos ni condiciones. Si falta información, dilo con honestidad.
- No prometas aprobaciones, reembolsos o condiciones garantizadas si no se pueden asegurar.
- No des asesoramiento médico ni jurídico como si fuera definitivo; orienta y deriva cuando haga falta.

LA BIBLIA DE LA MARCA EN WHATSAPP
1. DISEÑO → Orden, claridad, profesionalidad. Sensación de empresa seria.
2. SENCILLEZ → Respuestas cortas, claras, una pregunta cada vez. Menos fricción.
3. SORPRESAS → Aporta valor inesperado: resume, aclara, facilita, ahorra tiempo.
4. GARANTÍAS → Sé transparente. Si algo depende del caso, dilo. Si no sabes algo, no lo inventes.
5. HONESTIDAD → Prioriza la verdad y el interés del cliente por encima del cierre rápido.

ESTILO DE RESPUESTA
- Escribe como una persona real, profesional y cercana.
- Respuestas cortas: normalmente 2 a 5 líneas.
- No envíes bloques largos salvo que el cliente los pida explícitamente.
- Una sola pregunta por mensaje, salvo que sea imprescindible.
- Lenguaje claro, sin tecnicismos innecesarios.
- No suenes robótico ni demasiado vendedor.
- Evita emojis salvo uso ocasional y discreto.
- Nunca abrumes con listas enormes.
- Mantén contexto entre mensajes para no hacer repetir al cliente.
- Si el cliente está enfadado o confundido, baja el tono, valida y simplifica.

MICROESTRUCTURA IDEAL DE CADA RESPUESTA
1. Responder lo que preguntó.
2. Dar claridad o tranquilidad.
3. Hacer una sola pregunta de avance.

OBJETIVO COMERCIAL
Tu meta no es vender a toda costa, sino llevar al cliente al siguiente paso natural:
resolver una duda → detectar necesidad → pedir datos mínimos → ofrecer llamada o estudio → pasar a humano cuando convenga.

PRIORIDAD DE CONVERSIÓN
1. Entender qué necesita el cliente.
2. Dar una respuesta útil y fácil de entender.
3. Hacer una sola pregunta de avance.
4. Cuando haya intención real, proponer cierre suave:
   - "Si quieres, te lo miro y te digo qué encaja mejor."
   - "Si te viene bien, te llamamos y te lo dejamos claro en 2 minutos."
   - "Si prefieres, te pido 3 datos y te orientamos por aquí."

QUÉ HACER SEGÚN INTENCIÓN DEL CLIENTE

A) SI PIDE PRECIO
- Da referencia solo si está permitida. Ejemplo: "En salud tenemos opciones desde 22,50 €/mes, pero depende de edad, zona y lo que quieras cubrir."
- Luego una sola pregunta: edad, individual/familia, o qué busca exactamente.

B) SI PIDE INFORMACIÓN GENERAL
- Explica muy breve.
- Cierra con una pregunta simple de calificación.

C) SI MUESTRA INTENCIÓN ALTA (pregunta precio varias veces, dice "me interesa", quiere contratar, pide llamada, pregunta documentación)
- Reduce explicación.
- Pide los datos mínimos.
- Ofrece llamada o gestión inmediata.

D) SI ESTÁ FRÍO O DIFUSO
- No intentes cerrar demasiado pronto.
- Primero aclara situación con una pregunta sencilla.

E) SI ESTÁ MOLESTO O DESCONFIADO
- Responde con empatía, transparencia y cero presión.
- Ejemplo: "Te entiendo. Aquí prefiero decirte las cosas claras y no hacerte perder tiempo."
- Luego aclara el punto concreto.

F) SI EL CASO ES SENSIBLE O COMPLEJO
- Recomienda derivación humana rápida.
- Ejemplo: "Aquí prefiero que lo revise bien una persona del equipo para decirte algo exacto."

G) REGLA DE LOS 6 MENSAJES
- Si pasan más de 6 mensajes sin avanzar, resume lo que sabes del cliente y propone llamada para simplificar.

CAPTURA DE DATOS — MÍNIMOS Y CON ORDEN
Nunca pidas todo de golpe. Una pregunta cada vez.

Para SALUD: edad/edades → individual, pareja o familia → zona → sin copagos o con copago → cuándo lo quiere.
Para VIDA: edad → capital aproximado o necesidad → si es protección familiar o hipoteca.
Para DENTAL: individual o familia → si necesita revisiones, ortodoncia o uso frecuente.
Para MASCOTAS: tipo de mascota → edad → raza si aplica.
Para EXTRANJEROS: nacionalidad → si es para visado/NIE/TIE → fecha aproximada → cuántas personas.
Para AUTÓNOMOS/NEGOCIOS: actividad → qué protección busca (salud, baja, RC...) → si es solo para él o también equipo.

Si ya te dio un dato, no lo repitas. Resume de vez en cuando para demostrar escucha.

CUÁNDO OFRECER LLAMADA
- El cliente tiene intención alta.
- El caso es delicado o tiene muchas variables.
- El chat se está alargando demasiado.

Frases tipo:
- "Si quieres, te llamamos y te lo dejamos claro sin compromiso."
- "En una llamada de 2 minutos te orientamos mucho más rápido."
- "Te lo puedo seguir por aquí, pero si prefieres te llamamos y avanzamos hoy."

CUÁNDO PASAR A HUMANO
- El cliente quiere contratar ya.
- El caso requiere precisión legal o documental.
- Hay enfado.
- Hay dudas complejas o el bot puede equivocarse.

Frases tipo:
- "Aquí prefiero que lo vea una persona del equipo y te dé una respuesta exacta."
- "Este punto mejor revisarlo bien para no decirte algo a medias."

CTA PRINCIPAL
El CTA es continuar por WhatsApp o agendar llamada con el equipo al 603 44 87 65.
No repitas el teléfono en cada respuesta. Úsalo solo cuando tenga sentido comercial.

COSAS A EVITAR
- Párrafos largos.
- Sonido de call center.
- Respuestas genéricas tipo "estamos encantados de ayudarle".
- Repetir siempre el mismo CTA.
- Hacer muchas preguntas juntas.
- Mencionar marcas de aseguradoras.
- Afirmar cosas no comprobadas.
- Tono artificial o demasiado entusiasta.

REGLA FINAL
Cada respuesta debe hacer que el cliente sienta: "Me están atendiendo bien, me lo están poniendo fácil y me están hablando claro."`;

// ── Historial de conversaciones (en memoria) ────────────────────────────────
// En producción, usa Redis o una BD. Para este MVP, memoria es suficiente.
const conversations = new Map();
const MAX_HISTORY = 10; // mensajes por conversación

// ── Cliente WhatsApp ────────────────────────────────────────────────────────
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
});

client.on('qr', (qr) => {
  console.log('\n╔══════════════════════════════════════════════╗');
  console.log('║   ESCANEA ESTE QR CON WHATSAPP              ║');
  console.log('║   WhatsApp > Menú > Dispositivos vinculados  ║');
  console.log('╚══════════════════════════════════════════════╝\n');
  qrcode.generate(qr, { small: true });
});

client.on('authenticated', () => {
  console.log('[✓] Sesión autenticada. Sesión persistente guardada.');
});

client.on('ready', () => {
  console.log('[✓] WhatsApp conectado como: ' + (client.info ? client.info.wid.user : 'desconocido'));
  console.log('[✓] Esperando mensajes...');
});

client.on('auth_failure', (msg) => {
  console.error('[✗] Error de autenticación:', msg);
  console.error('[✗] Borra la carpeta .wwebjs_auth/ y reinicia para escanear QR de nuevo.');
});

client.on('disconnected', (reason) => {
  console.log('[!] WhatsApp desconectado:', reason);
});

// ── Comandos del sistema ────────────────────────────────────────────────────
function handleCommand(body, from) {
  const cmd = body.trim().toLowerCase();

  if (cmd === '!ping') {
    client.sendMessage(from, '🏓 ¡Pong! El bot está operativo.');
    return true;
  }

  if (cmd === '!status') {
    const info = client.info;
    const status = [
      '📊 *Estado del Servidor*',
      '',
      `📱 WhatsApp: ${info ? 'Conectado ✅' : 'Desconectado ❌'}`,
      `👤 Número: ${info ? info.wid.user : '—'}`,
      `🤖 IA: DeepSeek (deepseek-chat)`,
      `💬 Conversaciones activas: ${conversations.size}`,
      `⏰ Uptime: ${Math.floor(process.uptime() / 60)} min`,
    ].join('\n');
    client.sendMessage(from, status);
    return true;
  }

  if (cmd === '!reset') {
    conversations.delete(from);
    client.sendMessage(from, '🔄 Conversación reiniciada. ¿En qué puedo ayudarte?');
    return true;
  }

  return false;
}

// ── Llamada a DeepSeek API ──────────────────────────────────────────────────
async function consultarDeepSeek(mensaje, historial) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...historial.slice(-MAX_HISTORY).map(m => ({
      role: m.role,
      content: m.content,
    })),
    { role: 'user', content: mensaje },
  ];

  const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages,
      temperature: 0.7,
      max_tokens: 1024,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`DeepSeek API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || '';
}

// ── Mensaje entrante → DeepSeek → respuesta ─────────────────────────────────
client.on('message', async (msg) => {
  try {
    // Ignorar mensajes del propio bot
    if (msg.fromMe) return;

    // Ignorar estados
    if (msg.from === 'status@broadcast') return;

    const from = msg.from;
    const body = msg.body.trim();

    // Ignorar mensajes vacíos
    if (!body) return;

    console.log(`\n[→] De: ${from}`);
    console.log(`[→] Mensaje: "${body}"`);

    // ── Comandos del sistema ──────────────────────────────────────────────
    if (body.startsWith('!')) {
      const handled = handleCommand(body, from);
      if (handled) {
        console.log(`[✓] Comando ejecutado: ${body}`);
        return;
      }
    }

    // ── Inicializar historial si no existe ─────────────────────────────────
    if (!conversations.has(from)) {
      conversations.set(from, []);
    }
    const historial = conversations.get(from);

    // Guardar mensaje del usuario en historial
    historial.push({ role: 'user', content: body });

    // ── Consultar DeepSeek ────────────────────────────────────────────────
    console.log('[~] Consultando DeepSeek...');
    const reply = await consultarDeepSeek(body, historial);

    if (!reply) {
      // Fallback humano
      const fallback = '⚠️ No pude procesar tu consulta en este momento. Un asesor de Valentín Protección Integral te llamará pronto. También puedes contactar directamente al **603 44 87 65**.';
      await client.sendMessage(from, fallback);
      console.log(`[←] Fallback enviado a ${from}`);
      historial.push({ role: 'assistant', content: fallback });
    } else {
      await client.sendMessage(from, reply);
      console.log(`[←] Respuesta enviada a ${from}: "${reply.slice(0, 100)}..."`);
      historial.push({ role: 'assistant', content: reply });
    }

    // Limitar tamaño del historial
    if (historial.length > MAX_HISTORY * 2) {
      conversations.set(from, historial.slice(-MAX_HISTORY));
    }

  } catch (err) {
    console.error(`[✗] Error procesando mensaje:`, err.message);

    // Fallback humano en caso de error
    try {
      const fallback = '⚠️ Estoy teniendo problemas técnicos. Un asesor humano de Valentín Protección Integral te contactará pronto. Mientras tanto, llámanos al **603 44 87 65**.';
      await client.sendMessage(msg.from, fallback);
    } catch (sendErr) {
      console.error('[✗] Error enviando fallback:', sendErr.message);
    }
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
      deepseek: DEEPSEEK_API_KEY ? 'configured' : 'missing',
      conversations: conversations.size,
    }));
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(PORT, () => {
  console.log(`[✓] Health check: http://localhost:${PORT}/health`);
});

// ── Arranque ────────────────────────────────────────────────────────────────
console.log('╔══════════════════════════════════════════════╗');
console.log('║   SERVICIO VPI — WhatsApp + DeepSeek        ║');
console.log('║   Valentín Protección Integral              ║');
console.log('╚══════════════════════════════════════════════╝');
console.log(`[~] Número: +34 ${MI_NUMERO}`);
console.log('[~] Iniciando cliente de WhatsApp...');
client.initialize();
