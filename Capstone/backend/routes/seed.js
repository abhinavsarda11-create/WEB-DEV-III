const router = require('express').Router();
const T = require('../models/Transaction');
const B = require('../models/Budget');
const G = require('../models/Goal');
const { protect } = require('../middleware/auth');

router.use(protect);
const rnd = (a, b) => Math.round((a + Math.random() * (b - a)) / 10) * 10;

// EXTRA FEATURE 4: load realistic sample data (3 months) so the app can be demoed instantly
router.post('/', async (req, res, next) => {
  try {
    const uid = req.user.id;
    if (await T.exists({ user: uid, sample: true })) return res.status(409).json({ message: 'Sample data is already loaded' });
    const now = new Date();
    const y = now.getUTCFullYear(), m = now.getUTCMonth(), today = now.getUTCDate();
    const tx = [];
    for (let back = 2; back >= 0; back--) {
      const d0 = new Date(Date.UTC(y, m - back, 1));
      const yy = d0.getUTCFullYear(), mm = d0.getUTCMonth();
      const day = (n) => new Date(Date.UTC(yy, mm, back === 0 ? Math.min(n, today) : n));
      const add = (type, category, amount, n, note) => tx.push({ user: uid, type, category, amount, note, date: day(n), sample: true });
      add('income', 'Pocket money', 15000, 1, 'Monthly allowance');
      if (back !== 1) add('income', 'Freelance', rnd(4000, 8000), 15, 'Website project');
      add('expense', 'Rent', 7000, 2, 'PG rent');
      add('expense', 'Bills', 299, 3, 'Mobile recharge');
      add('expense', 'Bills', rnd(400, 700), 5, 'WiFi share');
      for (let i = 0; i < 8; i++) add('expense', 'Food', rnd(120, 450), 2 + i * 3, ['Canteen lunch', 'Food delivery', 'Groceries', 'Chai and snacks'][i % 4]);
      for (let i = 0; i < 5; i++) add('expense', 'Transport', rnd(40, 250), 3 + i * 5, ['Metro card', 'Cab to campus', 'Auto'][i % 3]);
      add('expense', 'Shopping', rnd(600, 1800), 9, 'T-shirts');
      add('expense', 'Shopping', rnd(500, 1500), 20, 'Headphones case');
      add('expense', 'Education', rnd(450, 900), 7, 'Online course');
      add('expense', 'Entertainment', 350, 12, 'Movie night');
      add('expense', 'Entertainment', 199, 18, 'Streaming plan');
      add('expense', 'Health', rnd(150, 400), 22, 'Pharmacy');
    }
    // budgets sized from this month's spending so the demo shows a warning and an exceeded alert
    const spent = (c) => tx.filter((t) => t.type === 'expense' && t.category === c && t.date.getUTCMonth() === m && t.date.getUTCFullYear() === y)
      .reduce((s, t) => s + t.amount, 0);
    const lim = (c, f) => Math.max(500, Math.ceil((spent(c) * f) / 100) * 100);
    const month = `${y}-${String(m + 1).padStart(2, '0')}`;
    const budgets = [['Food', 1.1], ['Shopping', 0.8], ['Transport', 2], ['Entertainment', 1.3]];
    const deadline = (mo) => new Date(Date.UTC(y, m + mo, 1));
    await Promise.all([
      T.insertMany(tx),
      ...budgets.map(([category, f]) => B.updateOne({ user: uid, month, category },
        { $setOnInsert: { limit: lim(category, f), sample: true } }, { upsert: true })),
      G.insertMany([
        { user: uid, name: 'New laptop', target: 60000, saved: 18500, deadline: deadline(6), sample: true },
        { user: uid, name: 'Goa trip', target: 15000, saved: 9000, deadline: deadline(3), sample: true },
      ]),
    ]);
    res.status(201).json({ message: 'Sample data loaded', transactions: tx.length });
  } catch (e) { next(e); }
});

router.delete('/', async (req, res, next) => {
  try {
    const q = { user: req.user.id, sample: true };
    await Promise.all([T.deleteMany(q), B.deleteMany(q), G.deleteMany(q)]);
    res.json({ message: 'Sample data removed' });
  } catch (e) { next(e); }
});

module.exports = router;
