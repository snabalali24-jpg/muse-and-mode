require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const mongoose = require('mongoose');
const { errorHandler } = require('./middleware');

const app = express();
app.use(require('./security').logger);
app.use(express.json({ limit: '20kb' }));
app.use('/api/chat', require('./chat'));
app.use('/api', require('./routes'));

// online, this server also shows the built React website
const dist = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) return res.sendFile(path.join(dist, 'index.html'));
    next();
  });
}
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler);

const port = process.env.PORT || 8000;
mongoose.connect(process.env.MONGO_URI, { dbName: process.env.DB_NAME || undefined })
  .then(() => {
    console.log('MongoDB connected');
    app.listen(port, () => console.log('Server running on port ' + port));
  })
  .catch((e) => {
    console.error('MongoDB error:', e.message);
    process.exit(1);
  });
