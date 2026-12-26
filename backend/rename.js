require('dotenv').config();
const mongoose = require('mongoose');
const { Product } = require('./models');
(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Product.updateMany({ brand: 'Snabal' }, { brand: 'Muse & Mode' });
  console.log('Brand renamed');
  await mongoose.disconnect();
})();
