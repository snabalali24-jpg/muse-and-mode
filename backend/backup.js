// node backup.js                   saves the online database into backend/backups
// node backup.js restore <folder>  puts a saved backup back (adds or replaces records)
const fs = require('fs');
const path = require('path');
const readline = require('readline/promises');
const mongoose = require('mongoose');
const { EJSON } = mongoose.mongo.BSON;

(async () => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const uri = (await rl.question('Paste the mongodb+srv line with password: ')).trim();
  rl.close();
  await mongoose.connect(uri, { dbName: 'muse_and_mode' });
  const db = mongoose.connection.db;
  if (process.argv[2] === 'restore') {
    const folder = path.resolve(process.argv[3]);
    for (const file of fs.readdirSync(folder)) {
      for (const doc of EJSON.parse(fs.readFileSync(path.join(folder, file), 'utf8'))) {
        await db.collection(path.basename(file, '.json')).replaceOne({ _id: doc._id }, doc, { upsert: true });
      }
    }
    console.log('Restore done');
  } else {
    const folder = path.join(__dirname, 'backups', new Date().toISOString().replace(/[:.]/g, '-'));
    fs.mkdirSync(folder, { recursive: true });
    for (const { name } of await db.listCollections().toArray()) {
      if (name === 'hits' || name === 'metrics') continue;
      const file = path.join(folder, name + '.json');
      fs.writeFileSync(file, EJSON.stringify(await db.collection(name).find().toArray()));
      console.log(name, EJSON.parse(fs.readFileSync(file, 'utf8')).length, 'saved and readable');
    }
    console.log('Backup folder:', folder);
  }
  await mongoose.disconnect();
})().catch((e) => { console.log('Problem:', e.message); process.exit(1); });
