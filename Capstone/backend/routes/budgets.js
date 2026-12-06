const router = require('express').Router();
const mongoose = require('mongoose');
const { body } = require('express-validator');
const Budget = require('../models/Budget');
const T = require('../models/Transaction');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const monthRange = require('../utils/month');

router.use(protect);

// EXTRA FEATURE 2: each budget comes back with spent, percent and an alert status
router.get('/', async (req, res, next) => {
  try {
    const { month, start, end } = monthRange(req.query.month);
    const uid = new mongoose.Types.ObjectId(req.user.id);
    const [budgets, spent] = await Promise.all([
      Budget.find({ user: uid, month }).lean(),
      T.aggregate([{ $match: { user: uid, type: 'expense', date: { $gte: start, $lt: end } } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } }]),
    ]);
    res.json(budgets.map((b) => {
      const s = spent.find((x) => x._id === b.category)?.total || 0;
      const percent = Math.round((s / b.limit) * 100);
      return { ...b, spent: s, percent, status: percent >= 100 ? 'exceeded' : percent >= 80 ? 'warning' : 'ok' };
    }));
  } catch (e) { next(e); }
});

// CREATE or UPDATE (one budget per category per month)
router.post('/', [
  body('month').matches(/^\d{4}-\d{2}$/).withMessage('Invalid month'),
  body('category').trim().notEmpty().withMessage('Pick a category'),
  body('limit').isFloat({ gt: 0 }).withMessage('Limit must be greater than 0'),
], validate, async (req, res, next) => {
  try {
    const { month, category, limit } = req.body;
    res.status(201).json(await Budget.findOneAndUpdate({ user: req.user.id, month, category },
      { limit: Number(limit) }, { upsert: true, new: true, setDefaultsOnInsert: true }));
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const b = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    b ? res.json({ message: 'Deleted' }) : res.status(404).json({ message: 'Budget not found' });
  } catch (e) { next(e); }
});

module.exports = router;
