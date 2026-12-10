const ApiError = require('../utils/ApiError');
const { MESSAGES } = require('../constants/messages');

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new ApiError(422, MESSAGES.VALIDATION_FAILED, errors));
    }

    req.validated = result.data;
    return next();
  };
}

module.exports = { validate };
