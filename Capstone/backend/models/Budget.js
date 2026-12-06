const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: String, required: true, match: /^\d{4}-\d{2}$/ }, // e.g. 2026-12
  category: { type: String, required: true, trim: true },
  limit: { type: Number, required: true, min: 1 },
  sample: { type: Boolean, default: false },
}, { timestamps: true });
schema.index({ user: 1, month: 1, category: 1 }, { unique: true });
module.exports = mongoose.model('Budget', schema);
