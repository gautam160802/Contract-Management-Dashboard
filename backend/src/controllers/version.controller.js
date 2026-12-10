const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const versionService = require('../services/version.service');
const activityService = require('../services/activity.service');

const list = asyncHandler(async (req, res) => {
  const versions = await versionService.listVersions(req.user, req.validated.params.id);
  return sendSuccess(res, { data: versions });
});

const getOne = asyncHandler(async (req, res) => {
  const version = await versionService.getVersion(
    req.user,
    req.validated.params.id,
    req.validated.params.version
  );
  return sendSuccess(res, { data: version });
});

const compare = asyncHandler(async (req, res) => {
  const result = await versionService.compare(
    req.user,
    req.validated.params.id,
    req.validated.query.from,
    req.validated.query.to
  );
  return sendSuccess(res, { data: result });
});

const activity = asyncHandler(async (req, res) => {
  const events = await activityService.listActivity(req.user, req.validated.params.id);
  return sendSuccess(res, { data: events });
});

module.exports = { list, getOne, compare, activity };
