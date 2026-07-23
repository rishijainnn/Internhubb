const { db } = require('../config/db');

async function listMyApplications(req, res) {
  try {
    const [rows] = await db.query(`
      SELECT a.*, i.title AS internship_title, i.mode, i.duration,
             c.company_name, c.logo_url
      FROM applications a
      JOIN internships i ON a.internship_id = i.internship_id
      JOIN companies c ON i.company_id = c.company_id
      WHERE a.student_id = ?
      ORDER BY a.applied_at DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function listApplications(req, res) {
  try {
    const [rows] = await db.query(`
      SELECT a.*, s.full_name AS student_name, s.email AS student_email,
             s.branch, s.year_of_study, s.cgpa,
             i.title AS internship_title, c.company_name
      FROM applications a
      JOIN students s ON a.student_id = s.student_id
      JOIN internships i ON a.internship_id = i.internship_id
      JOIN companies c ON i.company_id = c.company_id
      ORDER BY a.applied_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createApplication(req, res) {
  try {
    const { internship_id, cover_letter } = req.body;
    if (!internship_id) return res.status(400).json({ error: 'internship_id is required' });

    const [existing] = await db.query(
      'SELECT application_id FROM applications WHERE student_id=? AND internship_id=?',
      [req.user.id, internship_id]
    );
    if (existing.length > 0) return res.status(409).json({ error: 'Already applied' });

    await db.query('CALL compute_gap_score(?, ?, @score)', [req.user.id, internship_id]);
    const [[scoreRow]] = await db.query('SELECT @score AS score');
    const gap_score = scoreRow.score || 0;

    const [result] = await db.query(
      `INSERT INTO applications (student_id, internship_id, cover_letter, gap_score, status)
       VALUES (?, ?, ?, ?, 'applied')`,
      [req.user.id, internship_id, cover_letter || '', gap_score]
    );

    res.status(201).json({
      message: 'Application submitted successfully',
      application_id: result.insertId,
      gap_score
    });
  } catch (err) {
    console.error('Apply error:', err);
    res.status(500).json({ error: err.message });
  }
}

async function withdrawMyApplication(req, res) {
  try {
    const { internshipId } = req.params;
    const [rows] = await db.query(
      'SELECT application_id, status FROM applications WHERE student_id=? AND internship_id=? LIMIT 1',
      [req.user.id, internshipId]
    );

    if (!rows.length) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (rows[0].status !== 'applied') {
      return res.status(409).json({ error: 'Only newly applied applications can be withdrawn' });
    }

    await db.query('DELETE FROM applications WHERE application_id=? AND student_id=?', [rows[0].application_id, req.user.id]);
    res.json({ message: 'Application withdrawn successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function updateApplicationStatus(req, res) {
  try {
    const { status, admin_remarks } = req.body;
    const validStatuses = ['applied', 'under_review', 'shortlisted', 'rejected', 'selected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }
    await db.query(
      `UPDATE applications SET status=?, admin_remarks=?, reviewed_at=NOW(), reviewed_by=?
       WHERE application_id=?`,
      [status, admin_remarks || null, req.user.id, req.params.id]
    );
    res.json({ message: `Application ${status}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listMyApplications, listApplications, createApplication, withdrawMyApplication, updateApplicationStatus };
