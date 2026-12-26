require('dotenv').config();
const fs = require('fs');
const mongoose = require('mongoose');
const { Product } = require('./models');

const types = { buttondown: ['Button Down Shirt', 'Shirts', 2500], jacket: ['Jacket', 'Jackets', 5500],
  kurti: ['Kurti', 'Kurtis', 1800], pent: ['Pant', 'Pants', 2800], polo: ['Polo Shirt', 'Polos', 1900],
  suite: ['Suit', 'Suits', 6500], sweater: ['Sweater', 'Sweaters', 3200] };

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const items = fs.readdirSync('../frontend/public/images').flatMap((file) => {
    const m = file.match(/^([a-z]+)(\d)\.(jpe?g|png)$/i);
    const t = m && types[m[1].toLowerCase()];
    return t ? [{ title: `${t[0]} ${m[2]}`, brand: 'Snabal', category: t[1], price: t[2], stock: 10, image: '/images/' + file }] : [];
  });
  if (items.length) {
    await Product.deleteMany({});
    await Product.insertMany(items);
  }
  console.log(items.length + ' items added');
  await mongoose.disconnect();
})();