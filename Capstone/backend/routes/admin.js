const router = require('express').Router();
const User = require('../models/User');
const T = require('../models/Transaction');
const { protect, requireRole } = require('../middleware/auth');

// Role-based access: admin only
router.get('/stats', protect, requireRole('admin'), async (req, res, next) => {
  try {
    const [users, transactions, recent] = await Promise.all([
      User.countDocuments(), T.countDocuments(),
      User.find().select('name email role createdAt').sort({ createdAt: -1 }).limit(10),
    ]);
    res.json({ users, transactions, recent });
  } catch (e) { next(e); }
});

module.exports = router;
