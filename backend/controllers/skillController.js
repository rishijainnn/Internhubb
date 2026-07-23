const { db } = require('../config/db');

async function listSkills(req, res) {
  try {
    const [rows] = await db.query('SELECT * FROM skills ORDER BY category, skill_name');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function findSkillByName(skillName) {
  const [rows] = await db.query(
    'SELECT skill_id, skill_name, category FROM skills WHERE LOWER(TRIM(skill_name)) = LOWER(TRIM(?)) LIMIT 1',
    [skillName]
  );
  return rows[0] || null;
}

async function createSkill(req, res) {
  try {
    const { skill_name, category } = req.body;
    const normalizedName = (skill_name || '').trim();
    const normalizedCategory = (category || 'Custom').trim() || 'Custom';

    if (!normalizedName) {
      return res.status(400).json({ error: 'Skill name is required' });
    }

    const existing = await findSkillByName(normalizedName);

    if (existing) {
      return res.json(existing);
    }

    const [result] = await db.query(
      'INSERT INTO skills (skill_name, category) VALUES (?, ?)',
      [normalizedName, normalizedCategory]
    );

    res.status(201).json({
      skill_id: result.insertId,
      skill_name: normalizedName,
      category: normalizedCategory
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      const existing = await findSkillByName(req.body.skill_name || '');
      if (existing) {
        return res.json(existing);
      }
    }
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listSkills, createSkill };
