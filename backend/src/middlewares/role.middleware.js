const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants/messages');

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new ApiError(401, MESSAGES.UNAUTHORIZED));
    if (!roles.includes(req.user.role)) return next(new ApiError(403, MESSAGES.FORBIDDEN));
    return next();
  };
}

module.exports = { requireRole };
