const express = require('express');
const pool = require('../config/db');

const router = express.Router();

// GET /api/ranking?class_id=1 - 按班级操行分从高到低排名（主界面用）
router.get('/', async (req, res) => {
  try {
    const class_id = req.query.class_id;
    if (!class_id) {
      return res.status(400).json({ code: 400, message: '请指定班级 class_id' });
    }
    const [rows] = await pool.query(
      `SELECT s.student_id, s.student_no, s.name, s.gender, s.total_score, c.class_name
       FROM student s
       LEFT JOIN class c ON s.class_id = c.class_id
       WHERE s.class_id = ?
       ORDER BY s.total_score DESC, s.student_no ASC`,
      [class_id]
    );
    const list = rows.map((r, index) => ({
      rank: index + 1,
      ...r,
    }));
    res.json({ code: 0, data: list });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
