const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { getGapAnalysis } = require('../controllers/gapController');

const router = express.Router();

router.get('/:internshipId', authMiddleware, getGapAnalysis);

module.exports = router;
