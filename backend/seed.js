require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Product } = require('./models');
const rows = [
  ['Embroidered Lawn Suit', 'Snabal', 'Unstitched', 4500], ['Chiffon Party Frock', 'Noor', 'Frocks', 6200],
  ['Printed Cotton Kurti', 'Zari', 'Kurtis', 1800], ['Velvet Winter Shawl', 'Snabal', 'Shawls', 2900],
  ['Silk Maxi Dress', 'Noor', 'Maxi', 7500], ['Khaddar Two Piece', 'Zari', 'Unstitched', 3400],
];
const pics = { 'Embroidered Lawn Suit': 'lawn', 'Chiffon Party Frock': 'frock', 'Printed Cotton Kurti': 'kurti', 'Velvet Winter Shawl': 'shawl', 'Silk Maxi Dress': 'maxi', 'Khaddar Two Piece': 'khaddar' };
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  if (!(await Product.countDocuments()))
    await Product.insertMany(rows.map(([title, brand, category, price]) => ({ title, brand, category, price, stock: 10, image: `/images/${pics[title]}.svg` })));
  if (!(await User.findOne({ email: 'admin@snabal.com' })))
    await User.create({ name: 'Admin', email: 'admin@snabal.com', password: await bcrypt.hash('admin123', 10), role: 'admin' });
  console.log('Seed done. Admin: admin@snabal.com / admin123');
  await mongoose.disconnect();
})();
