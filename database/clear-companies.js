const { db, testDBConnection } = require('../backend/config/db');

async function main() {
  try {
    await testDBConnection();
    console.log('Removing all rows from `companies` (this will cascade to internships and related data)...');
    const [result] = await db.query('DELETE FROM companies');
    console.log(`Deleted rows: ${result.affectedRows}`);
    const [rows] = await db.query('SELECT COUNT(*) as cnt FROM companies');
    console.log(`Remaining companies: ${rows[0].cnt}`);
    process.exit(0);
  } catch (err) {
    console.error('Error clearing companies:', err.message || err);
    process.exit(1);
  }
}

main();
