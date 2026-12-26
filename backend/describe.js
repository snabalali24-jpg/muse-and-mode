require('dotenv').config();
const mongoose = require('mongoose');
const { Product } = require('./models');
const text = {
  Pants: 'Relaxed pants that pair easily with shirts, polos and sweaters.',
  Shirts: 'A classic button-down shirt for university, work or weekends.',
  Sweaters: 'A warm layer for cool days, easy to wear over a shirt.',
  Polos: 'A smart casual top with a clean, simple look.',
  Jackets: 'An everyday jacket to finish your winter outfit.',
  Kurtis: 'A comfortable kurti with a simple, graceful style.',
  Suits: 'An elegant suit for gatherings and special days.',
  'T-Shirts': 'A casual tee that goes well with jeans or wide pants.',
  Dresses: 'A stylish dress for outings and occasions.',
};
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  let count = 0;
  for (const p of await Product.find()) {
    if (p.description) continue;
    p.description = text[p.category] || 'A versatile piece from the Muse & Mode collection.';
    await p.save();
    count++;
  }
  console.log(count + ' descriptions added');
  await mongoose.disconnect();
})();
