const express = require('express');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const { getStats } = require('../controllers/statsController');

const router = express.Router();

router.get('/', authMiddleware, adminOnly, getStats);

module.exports = router;
