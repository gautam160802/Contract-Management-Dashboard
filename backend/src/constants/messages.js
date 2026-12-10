const MESSAGES = {
  SIGNUP_SUCCESS: 'Account created',
  LOGIN_SUCCESS: 'Login successful',
  INVALID_CREDENTIALS: 'Invalid email or password',
  EMAIL_IN_USE: 'An account with this email already exists',
  UNAUTHORIZED: 'Authentication required',
  FORBIDDEN: 'You do not have permission to perform this action',
  NOT_FOUND: 'Resource not found',
  CONTRACT_NOT_FOUND: 'Contract not found',
  VALIDATION_FAILED: 'Validation failed',
  INVALID_TRANSITION: 'This status change is not allowed',
  CONFLICT: 'This contract was updated by someone else. Reload and try again.',
  CREATED: 'Contract created',
  UPDATED: 'Contract updated',
  UNCHANGED: 'No changes detected',
  DELETED: 'Contract deleted',
};

module.exports = { MESSAGES };
