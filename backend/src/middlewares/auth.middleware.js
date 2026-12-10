const ApiError = require('../utils/ApiError');
const { verifyAccessToken } = require('../utils/jwt');
const userRepository = require('../repositories/user.repository');
const { MESSAGES } = require('../constants/messages');

async function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new ApiError(401, MESSAGES.UNAUTHORIZED));
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await userRepository.findById(payload.sub);
    if (!user) return next(new ApiError(401, MESSAGES.UNAUTHORIZED));
    req.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new ApiError(401, 'Token expired'));
    }
    return next(new ApiError(401, 'Invalid token'));
  }
}

module.exports = { authenticate };
