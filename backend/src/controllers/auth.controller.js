const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const authService = require('../services/auth.service');
const { MESSAGES } = require('../constants/messages');

const signup = asyncHandler(async (req, res) => {
  const result = await authService.signup(req.validated.body);
  return sendSuccess(res, { status: 201, message: MESSAGES.SIGNUP_SUCCESS, data: result });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.validated.body);
  return sendSuccess(res, { message: MESSAGES.LOGIN_SUCCESS, data: result });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.me(req.user.id);
  return sendSuccess(res, { data: user });
});

module.exports = { signup, login, me };
