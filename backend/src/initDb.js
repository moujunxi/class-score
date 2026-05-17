const pool = require('./config/db');
const bcrypt = require('bcryptjs');

async function initAdmin() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS admin (
        admin_id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
        password VARCHAR(255) NOT NULL COMMENT '密码(加密)',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
    `);
    const [rows] = await conn.query("SELECT 1 FROM admin WHERE username = ? LIMIT 1", [process.env.ADMIN_USER || 'admin']);
    if (rows.length === 0) {
      const defaultPwd = process.env.ADMIN_PASSWORD || 'changeme';
      const hash = await bcrypt.hash(defaultPwd, 10);
      await conn.query('INSERT INTO admin (username, password) VALUES (?, ?)', [process.env.ADMIN_USER || 'admin', hash]);
      console.log(`已创建默认管理员账号: ${process.env.ADMIN_USER || 'admin'} / ${defaultPwd}`);
    }
  } finally {
    conn.release();
  }
}

module.exports = { initAdmin };
