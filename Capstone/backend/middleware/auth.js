const jwt = require('jsonwebtoken');
exports.protect = (req, res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return res.status(401).json({ message: 'Please log in' });
  try {
    req.user = jwt.verify(h.slice(7), process.env.JWT_SECRET); // { id, role }
    next();
  } catch {
    res.status(401).json({ message: 'Session expired, log in again' });
  }
};
exports.requireRole = (role) => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ message: 'Not allowed' });
