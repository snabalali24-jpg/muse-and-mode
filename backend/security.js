const { Schema, model } = require('mongoose');
// counters live in MongoDB so the limit also works on serverless hosting
const Hit = model('Hit', new Schema({ _id: String, n: Number, at: { type: Date, expires: 900 } }));
const limit = (name, max) => async (req, res, next) => {
  const who = req.user?.id || String(req.headers['x-forwarded-for'] || req.ip).split(',')[0];
  const slot = Math.floor(Date.now() / 900000);
  const hit = await Hit.findByIdAndUpdate(`${name}:${who}:${slot}`, { $inc: { n: 1 }, $setOnInsert: { at: new Date() } }, { upsert: true, new: true });
  if (hit.n > max) return res.status(429).json({ message: 'Too many attempts, try again in 15 minutes' });
  next();
};
const clean = (text) => String(text || '').replace(/<[^>]*>/g, '').replace(/[<>\u0000-\u001f\u007f]/g, ' ').trim();
const strong = (p) => p.length >= 8 && p.length <= 128 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p);
const logger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => console.log(JSON.stringify({ method: req.method, path: req.originalUrl.split('?')[0], status: res.statusCode, ms: Date.now() - start })));
  next();
};
module.exports = { limit, clean, strong, logger };
