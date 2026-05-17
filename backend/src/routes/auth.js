const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { signToken } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login - 后台管理员登录
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ code: 400, message: '请填写用户名和密码' });
    }
    const [rows] = await pool.query(
      'SELECT admin_id, username, password FROM admin WHERE username = ? LIMIT 1',
      [username]
    );
    if (rows.length === 0) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' });
    }
    const admin = rows[0];
    const ok = await bcrypt.compare(password, admin.password);
    if (!ok) {
      return res.status(401).json({ code: 401, message: '用户名或密码错误' });
    }
    const token = signToken({ adminId: admin.admin_id, username: admin.username });
    res.json({
      code: 0,
      message: '登录成功',
      data: { token, username: admin.username },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
