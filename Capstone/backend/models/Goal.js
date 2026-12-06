const mongoose = require('mongoose');
module.exports = mongoose.model('Goal', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  target: { type: Number, required: true, min: 1 },
  saved: { type: Number, default: 0, min: 0 },
  deadline: { type: Date },
  sample: { type: Boolean, default: false },
}, { timestamps: true }));
