require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());

// Reuse one MongoDB connection across serverless invocations (needed on Vercel)
let conn;
app.use(async (req, res, next) => {
  try { conn = conn || mongoose.connect(process.env.MONGO_URI); await conn; next(); }
  catch (e) { conn = null; next(e); }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/budgets', require('./routes/budgets'));
app.use('/api/goals', require('./routes/goals'));
app.use('/api/seed', require('./routes/seed'));
app.use('/api/admin', require('./routes/admin'));

app.use((err, req, res, next) => {
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

module.exports = app; // Vercel uses this export

if (require.main === module) { // local development
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log('API running on port ' + PORT));
}
