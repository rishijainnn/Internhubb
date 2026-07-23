const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { listSkills, createSkill } = require('../controllers/skillController');

const router = express.Router();

router.get('/', listSkills);
router.post('/', authMiddleware, createSkill);

module.exports = router;
