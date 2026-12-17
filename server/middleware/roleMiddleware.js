// Allows a route only for the listed roles. Must run AFTER the protect middleware,
// because it reads req.user, which protect sets.
//
// Usage: router.post('/', protect, restrictTo('organizer', 'admin'), controller)
const restrictTo = (...allowedRoles) => {
  return (req, res, next) => {
    // Safety net: if protect was forgotten on this route, refuse the request
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Please log in',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action',
      });
    }

    next();
  };
};

module.exports = { restrictTo };