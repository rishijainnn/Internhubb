const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');

async function register(req, res) {
  try {
    const { full_name, email, password, college, branch, year_of_study, cgpa } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    const [existing] = await db.query('SELECT student_id FROM students WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      `INSERT INTO students (full_name, email, password_hash, college, branch, year_of_study, cgpa)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [full_name, email, password_hash, college || null, branch || null, year_of_study || '1st', cgpa || null]
    );

    const token = jwt.sign(
      { id: result.insertId, role: 'student', name: full_name, email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: { id: result.insertId, name: full_name, email, role: 'student' }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Server error during registration' });
  }
}

async function login(req, res) {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    let user;
    let userRole;

    if (role === 'admin') {
      const [rows] = await db.query('SELECT * FROM admins WHERE email = ?', [email]);
      if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });
      user = rows[0];
      userRole = user.role;
    } else {
      const [rows] = await db.query('SELECT * FROM students WHERE email = ?', [email]);
      if (!rows.length) return res.status(401).json({ error: 'Invalid credentials' });
      user = rows[0];
      userRole = 'student';
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });

    if (role === 'admin') {
      await db.query('UPDATE admins SET last_login = NOW() WHERE admin_id = ?', [user.admin_id]);
    }

    const idField = role === 'admin' ? user.admin_id : user.student_id;
    const token = jwt.sign(
      { id: idField, role: userRole, name: user.full_name, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: idField,
        name: user.full_name,
        email: user.email,
        role: userRole,
        ...(role !== 'admin'
          ? { branch: user.branch, year: user.year_of_study, cgpa: user.cgpa, college: user.college }
          : {})
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
}

module.exports = { register, login };
