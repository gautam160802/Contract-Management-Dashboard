const bcrypt = require('bcrypt');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const userRepository = require('../repositories/user.repository');
const { ROLES } = require('../constants/roles');
const { MESSAGES } = require('../constants/messages');
const { signAccessToken } = require('../utils/jwt');

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  };
}

async function signup({ name, email, password }) {
  const existing = await userRepository.findByEmail(email);
  if (existing) throw new ApiError(409, MESSAGES.EMAIL_IN_USE);

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  const user = await userRepository.createUser({
    name,
    email,
    passwordHash,
    role: ROLES.USER,
  });
  const token = signAccessToken(user);
  return { user: publicUser(user), token };
}

async function login({ email, password }) {
  const user = await userRepository.findByEmail(email);
  if (!user) throw new ApiError(401, MESSAGES.INVALID_CREDENTIALS);

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) throw new ApiError(401, MESSAGES.INVALID_CREDENTIALS);

  const token = signAccessToken(user);
  return { user: publicUser(user), token };
}

async function me(userId) {
  const user = await userRepository.findById(userId);
  if (!user) throw new ApiError(401, MESSAGES.UNAUTHORIZED);
  return publicUser(user);
}

module.exports = { signup, login, me, publicUser };
