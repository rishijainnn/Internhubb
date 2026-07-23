const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function seedAdmins() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'user@123',
    database: process.env.DB_NAME || 'interntrack'
  });

  const adminHash = await bcrypt.hash('admin123', 10);
  const recruiterHash = await bcrypt.hash('rec123', 10);

  await db.query('DELETE FROM admins');
  await db.query(
    'INSERT INTO admins (full_name, email, password_hash, role) VALUES (?, ?, ?, ?), (?, ?, ?, ?)',
    [
      'Super Admin', 'admin@demo.com', adminHash, 'super_admin',
      'Recruiter One', 'recruiter@demo.com', recruiterHash, 'recruiter'
    ]
  );

  console.log('✅ Demo admin accounts created.');
  console.log('   admin@demo.com / admin123');
  console.log('   recruiter@demo.com / rec123');
  await db.end();
}

seedAdmins().catch(err => {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
});
