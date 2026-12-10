const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const dashboardService = require('../services/dashboard.service');

const stats = asyncHandler(async (req, res) => {
  const data = await dashboardService.getStats(req.user);
  return sendSuccess(res, { data });
});

module.exports = { stats };
