const mysql = require('mysql2/promise');

const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'user@123',
  database: process.env.DB_NAME || 'interntrack',
  waitForConnections: true,
  connectionLimit: 10
});

async function testDBConnection() {
  try {
    const conn = await db.getConnection();
    console.log('✅ MySQL connected successfully!');
    conn.release();
  } catch (err) {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('   Make sure MySQL is running and the interntrack database exists.');
  }
}

module.exports = { db, testDBConnection };
