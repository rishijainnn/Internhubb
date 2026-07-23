const { db } = require('../config/db');

async function listCompanies(req, res) {
  try {
    const [rows] = await db.query('SELECT * FROM companies ORDER BY company_name');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createCompany(req, res) {
  try {
    const { company_name, industry, website, location, description } = req.body;
    if (!company_name || !company_name.trim()) {
      return res.status(400).json({ error: 'Company name is required' });
    }

    const [result] = await db.query(
      'INSERT INTO companies (company_name, industry, website, location, description, added_by) VALUES (?,?,?,?,?,?)',
      [company_name.trim(), industry || null, website || null, location || null, description || null, req.user.id]
    );
    res.status(201).json({ message: 'Company added', company_id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Company already exists' });
    }
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listCompanies, createCompany };
