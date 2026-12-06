const mongoose = require('mongoose');
module.exports = mongoose.model('Transaction', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['income', 'expense'], required: true },
  amount: { type: Number, required: true, min: 0.01 },
  category: { type: String, required: true, trim: true },
  note: { type: String, trim: true, default: '' },
  date: { type: Date, default: Date.now },
  sample: { type: Boolean, default: false },
}, { timestamps: true }));
