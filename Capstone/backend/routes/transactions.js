const router = require('express').Router();
const mongoose = require('mongoose');
const { body } = require('express-validator');
const T = require('../models/Transaction');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const monthRange = require('../utils/month');

router.use(protect);

const rules = [
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be greater than 0'),
  body('category').trim().notEmpty().withMessage('Pick a category'),
  body('date').optional().isISO8601().withMessage('Invalid date'),
];
const pick = (b) => ({ type: b.type, amount: Number(b.amount), category: b.category, note: b.note, date: b.date });

function buildFilter(req) {
  const f = { user: req.user.id };
  const { type, category, from, to, q } = req.query;
  if (type) f.type = type;
  if (category) f.category = category;
  if (from || to) f.date = { ...(from && { $gte: new Date(from) }), ...(to && { $lte: new Date(to + 'T23:59:59Z') }) };
  if (q) f.note = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  return f;
}

// READ (list with filters)
router.get('/', async (req, res, next) => {
  try { res.json(await T.find(buildFilter(req)).sort({ date: -1, createdAt: -1 })); } catch (e) { next(e); }
});

// EXTRA FEATURE 1: export filtered transactions as CSV
router.get('/export', async (req, res, next) => {
  try {
    const rows = await T.find(buildFilter(req)).sort({ date: -1 });
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = ['Date,Type,Category,Amount,Note', ...rows.map((r) =>
      [r.date.toISOString().slice(0, 10), r.type, r.category, r.amount, r.note].map(esc).join(','))].join('\n');
    res.header('Content-Type', 'text/csv').attachment('transactions.csv').send(csv);
  } catch (e) { next(e); }
});

// Analytics: totals, expense by category, last 6 months trend
router.get('/summary', async (req, res, next) => {
  try {
    const uid = new mongoose.Types.ObjectId(req.user.id);
    const { month, y, mo, start, end } = monthRange(req.query.month);
    const from6 = new Date(Date.UTC(y, mo - 6, 1));
    const [totals, cats, trendRaw] = await Promise.all([
      T.aggregate([{ $match: { user: uid, date: { $gte: start, $lt: end } } }, { $group: { _id: '$type', total: { $sum: '$amount' } } }]),
      T.aggregate([{ $match: { user: uid, type: 'expense', date: { $gte: start, $lt: end } } },
        { $group: { _id: '$category', total: { $sum: '$amount' } } }, { $sort: { total: -1 } }]),
      T.aggregate([{ $match: { user: uid, date: { $gte: from6, $lt: end } } },
        { $group: { _id: { m: { $dateToString: { format: '%Y-%m', date: '$date' } }, t: '$type' }, total: { $sum: '$amount' } } }]),
    ]);
    const sum = (t) => totals.find((x) => x._id === t)?.total || 0;
    const trend = Array.from({ length: 6 }, (_, i) => {
      const k = new Date(Date.UTC(y, mo - 6 + i, 1)).toISOString().slice(0, 7);
      const g = (t) => trendRaw.find((x) => x._id.m === k && x._id.t === t)?.total || 0;
      return { month: k, income: g('income'), expense: g('expense') };
    });
    const income = sum('income'), expense = sum('expense');
    const now = new Date();
    const days = month === now.toISOString().slice(0, 7) ? now.getUTCDate() : new Date(Date.UTC(y, mo, 0)).getUTCDate();
    const insights = {
      savingsRate: income ? Math.round(((income - expense) / income) * 100) : 0,
      prevExpense: trend[4].expense,
      topCategory: cats[0]?._id || null,
      dailyAvg: Math.round(expense / days),
    };
    const hasSample = !!(await T.exists({ user: uid, sample: true }));
    res.json({ month, income, expense, balance: income - expense, insights, hasSample,
      byCategory: cats.map((c) => ({ category: c._id, total: c.total })), trend });
  } catch (e) { next(e); }
});

// CREATE
router.post('/', rules, validate, async (req, res, next) => {
  try { res.status(201).json(await T.create({ ...pick(req.body), user: req.user.id })); } catch (e) { next(e); }
});

// UPDATE
router.put('/:id', rules, validate, async (req, res, next) => {
  try {
    const t = await T.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, pick(req.body), { new: true, runValidators: true });
    t ? res.json(t) : res.status(404).json({ message: 'Transaction not found' });
  } catch (e) { next(e); }
});

// DELETE
router.delete('/:id', async (req, res, next) => {
  try {
    const t = await T.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    t ? res.json({ message: 'Deleted' }) : res.status(404).json({ message: 'Transaction not found' });
  } catch (e) { next(e); }
});

module.exports = router;
