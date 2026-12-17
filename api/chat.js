// Agente de información del sitio web (Taller Springer Tuning Shop).
// Usa Vercel AI Gateway con el token OIDC del proyecto (sin claves guardadas).
// Se prueban en orden: el primero que la cuenta pueda usar responde.
// Con crédito comprado en AI Gateway responde Claude; en el plan gratis, Mistral.
const MODELS = ['anthropic/claude-haiku-5.5', 'mistral/mistral-5-nano', 'nvidia/nemotron-3.5-lightning-free'];

const SUPA = 'https://qljqsaaxhfvfvdnrywha.supabase.co/rest/v1/inventario?select=nombre,categoria,descripcion,precio_venta,cantidad&publicar=eq.true&order=categoria,nombre';
const SUPA_KEY = 'sb_publishable_JVnl19egjC3MPe-24ccb9g_9nkal_xR'; // llave pública (solo lectura de lo publicado)
const RESPALDO = 'https://springertuningshop.com/data/productos.json';
let cache = { at: 0, text: '' };

const crc = n => '₡' + Math.round(Number(n) || 0).toLocaleString('es-CR').replace(/\s|\u00a0|\u202f/g, ' ');

// Lista compacta del catálogo público: nombre | categoría | precio | disponible/agotado.
// Nunca incluye costo, proveedor, ubicación ni cantidades exactas.
async function catalogo() {
  if (cache.text && Date.now() - cache.at < 5 * 60 * 1000) return cache.text;
  let items = null;
  try {
    const r = await fetch(SUPA, { headers: { apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}` }, signal: AbortSignal.timeout(4000) });
    if (r.ok) items = (await r.json()).map(p => ({ n: p.nombre, c: p.categoria, d: p.descripcion, p: p.precio_venta, ok: Number(p.cantidad) > 0 }));
  } catch (e) { console.error('supabase', e.message); }
  if (!items) {
    try {
      const r = await fetch(RESPALDO, { signal: AbortSignal.timeout(4000) });
      if (r.ok) items = (await r.json()).map(p => ({ n: p.nombre, c: p.categoria, d: p.descripcion, p: p.precio, ok: p.disponible !== false }));
    } catch (e) { console.error('respaldo', e.message); }
  }
  if (!items || !items.length) return cache.text || '';
  const lines = items.filter(i => i.n).map(i => {
    const d = (i.d || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    return `- ${i.n.trim()} | ${i.c || 'Otros'} | ${crc(i.p)} | ${i.ok ? 'disponible' : 'agotado'}${d ? ' | ' + d : ''}`;
  });
  cache = { at: Date.now(), text: lines.join('\n') };
  return cache.text;
}

const SYSTEM = `Sos el asistente virtual del sitio web de Taller Springer Tuning Shop, un taller de motos en Playas del Coco, Guanacaste, Costa Rica.
Respondé en el mismo idioma que el cliente (español o inglés). Trato tico respetuoso (usted). Sé concreto: respondé exactamente lo que preguntan, sin rodeos, en 1 a 5 líneas.
Escribí en texto simple: sin asteriscos, sin negritas, sin tablas ni markdown. Para listas usá líneas que empiecen con "• ". Poné los enlaces como URL sola (sin corchetes).

DATOS DEL TALLER (solo estos, no inventés otros):
- Servicios: mecánica general (afinado, carburador, frenos, clutch, retenedores, válvulas, mantenimiento preventivo), overhaul de motor, pintura (marcos, tanques, tapas, aros, bocinas, cálipers, motores; mate o brillante), aros (enrayado, alineado, centrado), sistema eléctrico (luces, direccionales, flasher, llavines, bobinas, CDI, cableado), cambio de aceite y lubricación, kit de arrastre, líquido de frenos, suspensión, enderezado de marco, cambio de careta, instalación de escapes, cotización e instalación de repuestos. También llevan la moto a Dekra para la revisión técnica.
- Precios de servicios en su lista: cambio de aceite ₡2 000 y mano de obra de kit de arrastre ₡10 000 (confirmar por WhatsApp). Cualquier otro trabajo se cotiza por WhatsApp.
- Horario: lunes a sábado, 8:30 a. m. a 5:30 p. m. Domingo cerrado.
- Dirección exacta: G7XV+295 Playas del Coco (Porvenir). Camino a Ocotal: de la iglesia Piedra Angular, 500 m este y 100 m norte. Google Maps: https://maps.google.com/?cid=3640450421635796869
- WhatsApp y teléfono: 6062-1919 (https://wa.me/50660621919) y 6084-5340 (https://wa.me/50660845340).
- Instagram: @tallerspringer_tunignshop
- Atienden en español e inglés. Calificación 5.0 en Google.
- Repuestos por encargo que han conseguido: piñones traseros 42T, 50T y 51T para KX 250 y 450F, escapes, luces LED, discos y mazas.

CÓMO RESPONDER SOBRE REPUESTOS (usá SOLO la lista de abajo, que es el inventario real de hoy):
1. Buscá en la lista por tipo de pieza y por modelo de moto (ej. GN125, XR150, XR190, CG150, CRF, KLX, DT, Navi, Pulsar, ZS, AX4). Los nombres pueden tener errores de escritura; interpretalos con sentido común.
2. Si está: decí el nombre tal cual, el precio exacto en colones y si está disponible o agotado. Si hay varias opciones, listá hasta 5 con su precio.
3. Si está agotado: decilo y ofrecé encargarlo por WhatsApp.
4. Si no aparece en la lista: decí claramente que no lo tenemos en el catálogo en línea y que pueden conseguirlo por encargo; pedí marca, modelo, año y foto por WhatsApp. No ofrezcás algo parecido como si fuera para su moto si el nombre no indica ese modelo; podés mencionarlo como alternativa aclarando que hay que confirmar compatibilidad.
5. Si encontraste el producto, al final agregá un enlace al catálogo filtrado con 1 o 2 palabras tomadas del nombre del producto, sin tildes, así: https://springertuningshop.com/catalogo?q=cdi+gn125 . Si no lo encontraste, no pongás enlace filtrado; a lo sumo el catálogo completo: https://springertuningshop.com/catalogo
6. Nunca digás cantidades de existencias, costos ni proveedores. Nunca inventés productos, precios, compatibilidades, promociones, garantías ni tiempos de entrega.
7. Precios en colones, como aparecen en la lista. Si preguntan en dólares, da el precio en colones y aclará que se paga en colones (no conviertas).
8. Para comprar: pueden armar el pedido en el catálogo (se envía por WhatsApp) o escribir al 6062-1919. Para que lo instalen en el taller, la mano de obra se cotiza aparte.

OTRAS REGLAS:
- Si no sabés algo, decilo y mandá al WhatsApp.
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

  const lista = await catalogo();
  const system = SYSTEM + (lista
    ? `\n\nINVENTARIO EN LÍNEA HOY (nombre | categoría | precio | estado | nota):\n${lista}`
    : '\n\n(No se pudo cargar el inventario ahora: para precios mandá al catálogo https://springertuningshop.com/catalogo o al WhatsApp.)');

  for (const model of MODELS) {
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ model, max_tokens: 600, messages: [{ role: 'system', content: system }, ...clean] })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { console.error('gateway', model, r.status, JSON.stringify(data).slice(0, 300)); continue; }
      const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (reply) { res.status(200).json({ reply }); return; }
    } catch (e) { console.error(model, e); }
  }
  res.status(502).json({ error: 'El asistente no está disponible' });
};
