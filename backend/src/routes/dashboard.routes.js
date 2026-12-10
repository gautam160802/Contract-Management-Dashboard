const express = require('express');
const { authenticate } = require('../middlewares/auth.middleware');
const dashboardController = require('../controllers/dashboard.controller');

const router = express.Router();

router.get('/stats', authenticate, dashboardController.stats);

module.exports = router;
