const express = require('express');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const {
  listInternships,
  getInternship,
  createInternship,
  updateInternship,
  deleteInternship
} = require('../controllers/internshipController');

const router = express.Router();

router.get('/', listInternships);
router.get('/:id', getInternship);
router.post('/', authMiddleware, adminOnly, createInternship);
router.put('/:id', authMiddleware, adminOnly, updateInternship);
router.delete('/:id', authMiddleware, adminOnly, deleteInternship);

module.exports = router;
