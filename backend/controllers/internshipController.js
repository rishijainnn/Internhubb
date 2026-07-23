const { db } = require('../config/db');
const { parseSkillsJson } = require('../utils/parseSkills');

function formatDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTodayDateValue() {
  return formatDateInputValue(new Date());
}

function getDeadlineMaxDateValue() {
  const maxDate = new Date();
  maxDate.setMonth(maxDate.getMonth() + 3);
  return formatDateInputValue(maxDate);
}

function clampDeadlineValue(value) {
  if (!value) return value;

  const today = getTodayDateValue();
  const maxDate = getDeadlineMaxDateValue();

  if (value < today) return today;
  if (value > maxDate) return maxDate;
  return value;
}

async function listInternships(req, res) {
  try {
    const { mode, min_stipend, status, search } = req.query;

    let query = `
      SELECT i.*, c.company_name, c.logo_url, c.location AS company_location,
             GROUP_CONCAT(
               JSON_OBJECT('id', sk.skill_id, 'name', sk.skill_name, 'priority', ist.priority, 'min_proficiency', ist.min_proficiency)
             ) AS skills_json
      FROM internships i
      JOIN companies c ON i.company_id = c.company_id
      LEFT JOIN internship_skills ist ON i.internship_id = ist.internship_id
      LEFT JOIN skills sk ON ist.skill_id = sk.skill_id
      WHERE 1=1
    `;
    const params = [];

    if (status) { query += ' AND i.status = ?'; params.push(status); }
    if (mode) { query += ' AND i.mode = ?'; params.push(mode); }
    if (min_stipend) { query += ' AND i.stipend_min >= ?'; params.push(min_stipend); }
    if (search) {
      query += ' AND (i.title LIKE ? OR c.company_name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' GROUP BY i.internship_id ORDER BY i.posted_at DESC';

    const [rows] = await db.query(query, params);
    const internships = rows.map(row => ({ ...row, skills: parseSkillsJson(row.skills_json) }));
    internships.forEach(item => { delete item.skills_json; });

    res.json(internships);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
}

async function getInternship(req, res) {
  try {
    const [rows] = await db.query(`
      SELECT i.*, c.company_name, c.logo_url, c.website, c.description AS company_desc
      FROM internships i JOIN companies c ON i.company_id = c.company_id
      WHERE i.internship_id = ?
    `, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Internship not found' });

    const [skills] = await db.query(`
      SELECT sk.skill_id, sk.skill_name, sk.category, ist.priority, ist.min_proficiency
      FROM internship_skills ist
      JOIN skills sk ON ist.skill_id = sk.skill_id
      WHERE ist.internship_id = ?
    `, [req.params.id]);

    res.json({ ...rows[0], skills });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createInternship(req, res) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const {
      title, company_id, description, location, mode, duration,
      stipend_min, stipend_max, stipend_type, openings, deadline,
      start_date, min_cgpa, eligible_years, eligible_branches,
      status, skills
    } = req.body;

    if (!title || !company_id || !deadline) {
      return res.status(400).json({ error: 'Title, company and deadline are required' });
    }

    const normalizedDeadline = clampDeadlineValue(deadline);

    const [result] = await conn.query(
      `INSERT INTO internships
       (title, company_id, description, location, mode, duration, stipend_min, stipend_max,
        stipend_type, openings, deadline, start_date, min_cgpa, eligible_years,
        eligible_branches, status, posted_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [title, company_id, description, location, mode || 'remote', duration,
       stipend_min || 0, stipend_max || 0, stipend_type || 'paid', openings || 1,
       normalizedDeadline, start_date || null, min_cgpa || 0, eligible_years || '',
       eligible_branches || '', status || 'open', req.user.id]
    );

    const internshipId = result.insertId;

    if (skills && skills.length > 0) {
      const skillValues = skills.map(s => [internshipId, s.skill_id, s.priority || 'preferred', s.min_proficiency || 'beginner']);
      await conn.query(
        'INSERT INTO internship_skills (internship_id, skill_id, priority, min_proficiency) VALUES ?',
        [skillValues]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'Internship posted successfully', internship_id: internshipId });
  } catch (err) {
    await conn.rollback();
    console.error('Post internship error:', err);
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
}

async function updateInternship(req, res) {
  try {
    const { title, description, status, deadline, stipend_min, stipend_max, openings } = req.body;
    
    let updateFields = [];
    let updateValues = [];

    if (title !== undefined) { updateFields.push('title=?'); updateValues.push(title); }
    if (description !== undefined) { updateFields.push('description=?'); updateValues.push(description); }
    if (status !== undefined) { updateFields.push('status=?'); updateValues.push(status); }
    if (deadline !== undefined) { updateFields.push('deadline=?'); updateValues.push(clampDeadlineValue(deadline)); }
    if (stipend_min !== undefined) { updateFields.push('stipend_min=?'); updateValues.push(stipend_min); }
    if (stipend_max !== undefined) { updateFields.push('stipend_max=?'); updateValues.push(stipend_max); }
    if (openings !== undefined) { updateFields.push('openings=?'); updateValues.push(openings); }

    if (updateFields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updateValues.push(req.params.id);
    const query = `UPDATE internships SET ${updateFields.join(', ')} WHERE internship_id=?`;
    await db.query(query, updateValues);
    res.json({ message: 'Internship updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteInternship(req, res) {
  try {
    await db.query('DELETE FROM internships WHERE internship_id = ?', [req.params.id]);
    res.json({ message: 'Internship deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listInternships, getInternship, createInternship, updateInternship, deleteInternship };
