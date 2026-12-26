// node make-webp.js          makes .webp copies and updates the laptop database
// node make-webp.js online   updates the online database (run after the push is live)
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');
const mongoose = require('mongoose');
const { Product } = require('./models');
const dir = path.join(__dirname, '../frontend/public/images');

(async () => {
  const online = process.argv[2] === 'online';
  let uri = process.env.MONGO_URI;
  if (online) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    uri = (await rl.question('Paste the mongodb+srv line with password: ')).trim();
    rl.close();
  } else {
    const sharp = require('sharp');
    for (const file of fs.readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f))) {
      await sharp(path.join(dir, file)).rotate().resize({ width: 900, withoutEnlargement: true })
        .webp({ quality: 80 }).toFile(path.join(dir, file.replace(/\.\w+$/, '.webp')));
    }
  }
  await mongoose.connect(uri, online ? { dbName: 'muse_and_mode' } : {});
  let count = 0;
  for (const p of await Product.find({ image: /^\/images\/.+\.(jpe?g|png)$/i })) {
    const webp = p.image.replace(/\.\w+$/, '.webp');
    if (!fs.existsSync(path.join(dir, path.basename(webp)))) continue;
    await Product.updateOne({ _id: p._id }, { image: webp });
    count++;
  }
  console.log(`Done: ${count} products now use WebP`);
  await mongoose.disconnect();
})().catch((e) => { console.log('Problem:', e.message); process.exit(1); });
