// Creates a demo admin + user (admins cannot self-register through the API).
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');

(async () => {
  try {
    const users = [
      ['Admin', 'admin@deskpilot.dev', 'Admin@123', 'admin'],
      ['Demo User', 'user@deskpilot.dev', 'User@123', 'user'],
    ];
    for (const [name, email, pw, role] of users) {
      await pool.query(
        `INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING`,
        [name, email, await bcrypt.hash(pw, 10), role]
      );
    }
    console.log('Seeded: admin@deskpilot.dev / Admin@123 , user@deskpilot.dev / User@123');
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
