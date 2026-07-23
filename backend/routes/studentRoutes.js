const express = require('express');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const {
  listStudents,
  getMe,
  updateMe,
  getMySkills,
  addMySkill,
  removeMySkill
} = require('../controllers/studentController');

const router = express.Router();

router.get('/', authMiddleware, adminOnly, listStudents);
router.get('/me', authMiddleware, getMe);
router.put('/me', authMiddleware, updateMe);
router.get('/me/skills', authMiddleware, getMySkills);
router.post('/me/skills', authMiddleware, addMySkill);
router.delete('/me/skills/:skillId', authMiddleware, removeMySkill);

module.exports = router;
