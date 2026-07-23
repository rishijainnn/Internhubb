const { db } = require('../config/db');

async function listStudents(req, res) {
  try {
    const [rows] = await db.query(`
      SELECT s.student_id, s.full_name, s.email, s.college, s.branch,
             s.year_of_study, s.cgpa, s.created_at,
             COUNT(DISTINCT ss.skill_id) AS skill_count,
             COUNT(DISTINCT a.application_id) AS app_count
      FROM students s
      LEFT JOIN student_skills ss ON s.student_id = ss.student_id
      LEFT JOIN applications a ON s.student_id = a.student_id
      GROUP BY s.student_id
      ORDER BY s.created_at DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getMe(req, res) {
  try {
    const [rows] = await db.query(`
      SELECT s.student_id, s.full_name, s.email, s.college, s.branch, s.year_of_study, s.cgpa, s.github_url, s.linkedin_url,
             GROUP_CONCAT(sk.skill_name) AS skill_names
      FROM students s
      LEFT JOIN student_skills ss ON s.student_id = ss.student_id
      LEFT JOIN skills sk ON ss.skill_id = sk.skill_id
      WHERE s.student_id = ?
      GROUP BY s.student_id
    `, [req.user.id]);

    if (!rows.length) return res.status(404).json({ error: 'Student not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function updateMe(req, res) {
  try {
    const { full_name, college, branch, year_of_study, cgpa, github_url, linkedin_url } = req.body;
    await db.query(
      `UPDATE students SET full_name=?, college=?, branch=?, year_of_study=?, cgpa=?,
       github_url=?, linkedin_url=? WHERE student_id=?`,
      [full_name, college, branch, year_of_study, cgpa, github_url, linkedin_url, req.user.id]
    );
    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getMySkills(req, res) {
  try {
    const [rows] = await db.query(`
      SELECT ss.id, sk.skill_id, sk.skill_name, sk.category, ss.proficiency, ss.years_exp
      FROM student_skills ss
      JOIN skills sk ON ss.skill_id = sk.skill_id
      WHERE ss.student_id = ?
      ORDER BY sk.skill_name
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function addMySkill(req, res) {
  try {
    const { skill_id, proficiency, years_exp } = req.body;
    await db.query(
      `INSERT INTO student_skills (student_id, skill_id, proficiency, years_exp)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE proficiency=VALUES(proficiency), years_exp=VALUES(years_exp)`,
      [req.user.id, skill_id, proficiency || 'beginner', years_exp || 0]
    );
    res.json({ message: 'Skill added successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function removeMySkill(req, res) {
  try {
    await db.query('DELETE FROM student_skills WHERE student_id = ? AND skill_id = ?', [req.user.id, req.params.skillId]);
    res.json({ message: 'Skill removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listStudents, getMe, updateMe, getMySkills, addMySkill, removeMySkill };
