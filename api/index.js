// the backend as it runs on Vercel
const express = require('express');
const mongoose = require('mongoose');
const { errorHandler } = require('../backend/middleware');

let connection;
const connect = () => {
  connection ||= mongoose
    .connect(process.env.MONGO_URI, { dbName: process.env.DB_NAME || 'muse_and_mode', serverSelectionTimeoutMS: 8000 })
    .catch((e) => { connection = null; throw e; });
  return connection;
};

const app = express();
app.use(require('../backend/security').logger);
app.use(express.json({ limit: '20kb' }));
app.use(async (req, res, next) => { await connect(); next(); });
app.use('/api/chat', require('../backend/chat'));
app.use('/api', require('../backend/routes'));
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler);
module.exports = app;
