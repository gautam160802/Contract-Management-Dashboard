const express = require('express');
const router = express.Router();

router.use('/', require('./contract.routes'));

module.exports = router;
