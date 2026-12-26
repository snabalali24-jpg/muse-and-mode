// copies your products to the online database and creates a new admin password
require('dotenv').config();
const readline = require('readline/promises');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Product } = require('./models');

(async () => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  let uri = (await rl.question('Paste the mongodb+srv line: ')).trim();
  if (uri.includes('<db_password>')) {
    const pass = (await rl.question('Database password: ')).trim();
    uri = uri.replace('<db_password>', () => encodeURIComponent(pass));
  }
  const adminPass = (await rl.question('New website admin password (8+ characters): ')).trim();
  rl.close();
  if (adminPass.length < 8) throw new Error('Admin password is too short, run again');

  await mongoose.connect(process.env.MONGO_URI);
  const products = await Product.find().lean();
  await mongoose.disconnect();

  await mongoose.connect(uri, { dbName: 'muse_and_mode' });
  for (const p of products) await Product.replaceOne({ _id: p._id }, p, { upsert: true });
  await User.findOneAndUpdate(
    { email: 'admin@snabal.com' },
    { name: 'Admin', password: await bcrypt.hash(adminPass, 10), role: 'admin' },
    { upsert: true },
  );
  console.log(`Done: ${products.length} products are online`);
  await mongoose.disconnect();
})().catch(async (e) => {
  console.log('Problem:', e.message);
  await mongoose.disconnect();
});
