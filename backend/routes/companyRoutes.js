const express = require('express');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const { listCompanies, createCompany } = require('../controllers/companyController');

const router = express.Router();

router.get('/', listCompanies);
router.post('/', authMiddleware, adminOnly, createCompany);

module.exports = router;
