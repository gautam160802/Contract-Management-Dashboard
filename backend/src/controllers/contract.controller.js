const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');
const contractService = require('../services/contract.service');
const { MESSAGES } = require('../constants/messages');

const create = asyncHandler(async (req, res) => {
  const contract = await contractService.create(req.user, req.validated.body);
  return sendSuccess(res, { status: 201, message: MESSAGES.CREATED, data: contract });
});

const list = asyncHandler(async (req, res) => {
  const result = await contractService.list(req.user, req.validated.query);
  return sendSuccess(res, { data: result.data, pagination: result.pagination });
});

const getById = asyncHandler(async (req, res) => {
  const contract = await contractService.getById(req.user, req.validated.params.id);
  return sendSuccess(res, { data: contract });
});

const update = asyncHandler(async (req, res) => {
  const result = await contractService.update(req.user, req.validated.params.id, req.validated.body);
  return sendSuccess(res, {
    message: result.unchanged ? MESSAGES.UNCHANGED : MESSAGES.UPDATED,
    data: result.contract,
  });
});

const remove = asyncHandler(async (req, res) => {
  await contractService.remove(req.user, req.validated.params.id);
  return sendSuccess(res, { message: MESSAGES.DELETED, data: null });
});

module.exports = { create, list, getById, update, remove };
