const router = require('express').Router();
const { Product } = require('./models');
const { fail } = require('./middleware');

// tries the first model, then the second one if the first is busy
const models = [process.env.GEMINI_MODEL || 'gemini-3.8-flash', 'gemini-3.5-flash-lite'];

const guide = `You are Brownie, the friendly helper of the Muse & Mode online clothing store.
Reply in the user's language (English or Roman Urdu), in 1 to 4 short sentences, plain text.
Only help with this website and choosing clothes. How it works:
- Register or log in from the top of the page.
- Shop page: search by name, filter by category, click an item to open its page.
- Choose size S, M, L or XL, then Add to cart.
- "Cart and orders": change quantity, remove items, enter address, choose Cash on Delivery or Pay in advance (demo, needs a transaction ID), then Place order. Order status is shown there.
- Reviews: log in, open an item, give 1 to 5 stars and a comment.
Never invent prices, discounts, delivery dates or return policies. If you do not know, say so.
Never ask for passwords or card details.`;

let recent = [];
router.post('/', require('./security').limit('chat', 30), async (req, res) => {
  if (!process.env.GEMINI_API_KEY) throw fail(503, 'Brownie has no API key yet (check backend .env)');
  const history = (Array.isArray(req.body?.messages) ? req.body.messages : [])
    .slice(-8)
    .map((m) => ({ role: m.from === 'bot' ? 'model' : 'user', parts: [{ text: String(m.text || '').slice(0, 500) }] }));
  while (history[0]?.role === 'model') history.shift();
  if (!history.length) throw fail(400, 'Type a question first');

  // small limit so the free quota is not used up quickly
  recent = recent.filter((t) => Date.now() - t < 60000);
  if (recent.length >= 10) throw fail(429, 'Brownie is busy, try again in a minute');
  recent.push(Date.now());

  const products = await Product.find().select('title category price stock').limit(60);
  const stock = products.map((p) => `${p.title} (${p.category}) Rs ${p.price}${p.stock ? '' : ', out of stock'}`).join('\n');

  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY.trim() },
        body: JSON.stringify({ system_instruction: { parts: [{ text: `${guide}\nItems in store:\n${stock}` }] }, contents: history }),
        signal: AbortSignal.timeout(30000),
      });
      const data = await r.json();
      const reply = data.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
      if (r.ok && reply) return res.json({ reply });
      console.log('Brownie:', model, r.status, data.error?.message || 'empty reply');
    } catch (e) {
      console.log('Brownie:', model, e.message);
    }
  }
  throw fail(503, 'Brownie could not answer right now, please try again');
});

module.exports = router;
