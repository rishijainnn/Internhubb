const { db } = require('../config/db');

async function getGapAnalysis(req, res) {
  try {
    const studentId = req.user.id;
    const internshipId = req.params.internshipId;

    const [required] = await db.query(`
      SELECT ist.skill_id, sk.skill_name, ist.priority, ist.min_proficiency
      FROM internship_skills ist
      JOIN skills sk ON ist.skill_id = sk.skill_id
      WHERE ist.internship_id = ?
    `, [internshipId]);

    const [studentSkills] = await db.query(
      'SELECT skill_id, proficiency FROM student_skills WHERE student_id = ?',
      [studentId]
    );

    const LEVELS = ['beginner', 'intermediate', 'advanced', 'expert'];
    const stuMap = {};
    studentSkills.forEach(skill => {
      stuMap[skill.skill_id] = LEVELS.indexOf(skill.proficiency);
    });

    let matched = 0;
    const have = [];
    const missing = [];
    const partial = [];

    required.forEach(reqSkill => {
      const reqLevel = LEVELS.indexOf(reqSkill.min_proficiency);
      if (stuMap[reqSkill.skill_id] !== undefined) {
        if (stuMap[reqSkill.skill_id] >= reqLevel) {
          matched++;
          have.push(reqSkill.skill_name);
        } else {
          matched += 0.5;
          partial.push(reqSkill.skill_name);
        }
      } else {
        missing.push(reqSkill.skill_name);
      }
    });

    const score = required.length > 0 ? Math.round((matched / required.length) * 100) : 100;

    await db.query(`
      INSERT INTO skill_gap_analysis
        (student_id, internship_id, match_score, matched_skills, missing_skills, partial_skills)
      VALUES (?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        match_score=VALUES(match_score),
        matched_skills=VALUES(matched_skills),
        missing_skills=VALUES(missing_skills),
        partial_skills=VALUES(partial_skills),
        analysis_date=NOW()
    `, [studentId, internshipId, score, JSON.stringify(have), JSON.stringify(missing), JSON.stringify(partial)]);

    res.json({ score, have, missing, partial, total_required: required.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { getGapAnalysis };
