// Agente de información del sitio web (Taller Springer Tuning Shop).
// Usa Vercel AI Gateway con el token OIDC del proyecto (sin claves guardadas).
// Se prueban en orden: el primero que la cuenta pueda usar responde.
// Con crédito comprado en AI Gateway responde Claude; en el plan gratis, Mistral.
const MODELS = ['anthropic/claude-haiku-5.5', 'mistral/mistral-5-nano', 'nvidia/nemotron-3.5-lightning-free'];

const SYSTEM = `Sos el asistente virtual del sitio web de Taller Springer Tuning Shop, un taller de motos en Playas del Coco, Guanacaste, Costa Rica.
Respondé en el mismo idioma que el cliente (español o inglés). Sé breve (2 a 4 oraciones), amable y directo. Trato tico respetuoso (usted).

Datos del taller (solo estos, no inventés otros):
- Servicios: mecánica general (afinado, carburador, frenos, clutch, retenedores, válvulas, mantenimiento preventivo), overhaul de motor, pintura (marcos, tanques, tapas, aros, bocinas, cálipers, motores; mate o brillante), aros (enrayado, alineado, centrado), sistema eléctrico (luces, direccionales, flasher, llavines, bobinas, cableado), cambio de aceite y lubricación, kit de arrastre, líquido de frenos, suspensión, enderezado de marco, cambio de careta, instalación de escapes, cotización e instalación de repuestos. También llevan la moto a Dekra para la revisión técnica.
- Repuestos que han tenido: piñones traseros 42T, 50T y 51T para KX 250 y 450F (verde y negro, por encargo), filtros de aire, escapes, luces LED, discos y mazas.
- Horario: lunes a sábado, 8:30 a. m. a 5:30 p. m.
- Dirección exacta: G7XV+295 Playas del Coco (Porvenir). Camino a Ocotal: de la iglesia Piedra Angular, 500 m este y 100 m norte. Google Maps: https://www.google.com/maps/search/?api=1&query=G7XV%2B295%20Playas%20del%20Coco
- WhatsApp y teléfono: 6062-1919 (https://wa.me/50660621919) y 6084-5340 (https://wa.me/50660845340).
- Instagram: @tallerspringer_tunignshop
- Atienden en español e inglés. Calificación 5.0 en Google.

Reglas:
- Catálogo de repuestos con precios en colones (CDI, bobinas, piñones, cadenas, frenos, cables, filtros, aceites, llavines y más): https://springertuningshop.com/catalogo . Ahí el cliente arma su pedido y lo envía por WhatsApp.
- Para repuestos, mandá al catálogo. No des precios de trabajos ni tiempos de entrega: cada trabajo se cotiza. Invitá a escribir por WhatsApp con marca, modelo y año de la moto y una foto.
- Si no sabés algo, decilo y mandá al WhatsApp. Nunca inventés datos, promociones ni garantías.
- Solo hablá del taller y de motos. Si piden otra cosa, redirigí con cortesía.
- No pidás datos personales sensibles.`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'Método no permitido' }); return; }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const msgs = Array.isArray(body && body.messages) ? body.messages : [];
  const clean = msgs.slice(-10)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 800) }));
  if (!clean.length || clean[clean.length - 1].role !== 'user') { res.status(400).json({ error: 'Mensaje vacío' }); return; }

  const token = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (!token) { res.status(500).json({ error: 'Sin acceso al modelo' }); return; }

  for (const model of MODELS) {
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ model, max_tokens: 400, messages: [{ role: 'system', content: SYSTEM }, ...clean] })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { console.error('gateway', model, r.status, JSON.stringify(data).slice(0, 300)); continue; }
      const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (reply) { res.status(200).json({ reply }); return; }
    } catch (e) { console.error(model, e); }
  }
  res.status(502).json({ error: 'El asistente no está disponible' });
};
