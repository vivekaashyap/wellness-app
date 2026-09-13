// middleware/validateMiddleware.js
// Input validation rules using express-validator, plus a helper to run them.

const { body, validationResult } = require('express-validator');

// Call this after a set of validators to short-circuit with 400 if any failed
const runValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

const registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  runValidation,
];

const loginValidation = [
  body('email').isEmail().withMessage('Valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  runValidation,
];

const activityValidation = [
  body('challenge').notEmpty().withMessage('Challenge id is required'),
  body('value').isFloat({ min: 0 }).withMessage('Value must be a positive number'),
  body('date').optional().isISO8601().withMessage('Date must be a valid date'),
  runValidation,
];

module.exports = { registerValidation, loginValidation, activityValidation };
