const { db } = require('../config/db');

async function getStats(req, res) {
  try {
    const [[{ total_internships }]] = await db.query("SELECT COUNT(*) AS total_internships FROM internships WHERE status='open'");
    const [[{ total_students }]] = await db.query('SELECT COUNT(*) AS total_students FROM students');
    const [[{ total_applications }]] = await db.query('SELECT COUNT(*) AS total_applications FROM applications');
    const [[{ shortlisted }]] = await db.query("SELECT COUNT(*) AS shortlisted FROM applications WHERE status='shortlisted'");
    res.json({ total_internships, total_students, total_applications, shortlisted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getStats };
