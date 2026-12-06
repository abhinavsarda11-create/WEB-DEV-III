const router = require('express').Router();
const { body } = require('express-validator');
const Goal = require('../models/Goal');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

router.use(protect);

const rules = [
  body('name').trim().notEmpty().withMessage('Give the goal a name'),
  body('target').isFloat({ gt: 0 }).withMessage('Target must be greater than 0'),
  body('deadline').optional({ checkFalsy: true }).isISO8601().withMessage('Invalid deadline'),
];

// EXTRA FEATURE 3: savings goals (CRUD + add or take out money)
router.get('/', async (req, res, next) => {
  try { res.json(await Goal.find({ user: req.user.id }).sort({ createdAt: -1 })); } catch (e) { next(e); }
});

router.post('/', rules, validate, async (req, res, next) => {
  try {
    const { name, target, deadline } = req.body;
    res.status(201).json(await Goal.create({ user: req.user.id, name, target: Number(target), deadline: deadline || undefined }));
  } catch (e) { next(e); }
});

router.put('/:id', rules, validate, async (req, res, next) => {
  try {
    const { name, target, deadline } = req.body;
    const g = await Goal.findOneAndUpdate({ _id: req.params.id, user: req.user.id },
      { name, target: Number(target), deadline: deadline || null }, { new: true, runValidators: true });
    g ? res.json(g) : res.status(404).json({ message: 'Goal not found' });
  } catch (e) { next(e); }
});

// amount > 0 adds money, amount < 0 takes money out (never below 0)
router.post('/:id/add', [body('amount').isFloat().custom((v) => Number(v) !== 0).withMessage('Enter an amount')],
  validate, async (req, res, next) => {
    try {
      const g = await Goal.findOne({ _id: req.params.id, user: req.user.id });
      if (!g) return res.status(404).json({ message: 'Goal not found' });
      g.saved = Math.max(0, g.saved + Number(req.body.amount));
      res.json(await g.save());
    } catch (e) { next(e); }
  });

router.delete('/:id', async (req, res, next) => {
  try {
    const g = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    g ? res.json({ message: 'Deleted' }) : res.status(404).json({ message: 'Goal not found' });
  } catch (e) { next(e); }
});

module.exports = router;
