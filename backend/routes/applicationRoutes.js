const express = require('express');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const {
  listMyApplications,
  listApplications,
  createApplication,
  withdrawMyApplication,
  updateApplicationStatus
} = require('../controllers/applicationController');

const router = express.Router();

router.get('/mine', authMiddleware, listMyApplications);
router.get('/', authMiddleware, adminOnly, listApplications);
router.post('/', authMiddleware, createApplication);
router.delete('/mine/:internshipId', authMiddleware, withdrawMyApplication);
router.put('/:id/status', authMiddleware, adminOnly, updateApplicationStatus);

module.exports = router;
