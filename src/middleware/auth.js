const jwt = require('jsonwebtoken');

// authenticate: who are you?
// Reads "Authorization: Bearer <token>", verifies the JWT (signature + expiry)
// and puts the user's id and role on req.user for the next handlers.
function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing token' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: Number(payload.sub), role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// authorize: are you allowed?
// Use after authenticate, e.g. router.post('/', authenticate, authorize('admin'), ctrl.create)
const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ error: 'Forbidden: insufficient role' });
module.exports = { authenticate, authorize };
