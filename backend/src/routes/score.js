const express = require('express');
const pool = require('../config/db');
const { authAdmin } = require('../middleware/auth');

const router = express.Router();

// POST /api/score - 加减分（主界面用，不强制后台登录以便主界面调用）
router.post('/', async (req, res) => {
  try {
    const { student_id, score_change, reason, preset_id } = req.body || {};
    if (!student_id || score_change === undefined || score_change === null) {
      return res.status(400).json({ code: 400, message: '学生ID和分数变化不能为空' });
    }
    const change = parseInt(score_change, 10);
    if (isNaN(change)) {
      return res.status(400).json({ code: 400, message: '分数变化必须为数字' });
    }
    const reasonStr = (reason && String(reason).trim()) ? String(reason).trim() : '未填写原因';
    const sid = parseInt(student_id, 10);
    const pid = preset_id != null && preset_id !== '' ? parseInt(preset_id, 10) : null;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [ins] = await conn.query(
        `INSERT INTO score_record (student_id, preset_id, score_change, reason) VALUES (?, ?, ?, ?)`,
        [sid, pid, change, reasonStr]
      );
      await conn.query(
        'UPDATE student SET total_score = total_score + ? WHERE student_id = ?',
        [change, sid]
      );
      await conn.commit();
      const [[stu]] = await pool.query(
        'SELECT student_id, total_score FROM student WHERE student_id = ?',
        [sid]
      );
      res.json({
        code: 0,
        message: '记录成功',
        data: {
          record_id: ins.insertId,
          total_score: stu ? stu.total_score : 0,
        },
      });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// GET /api/score/dates - 主界面：操行分加减日期列表（可选按日期范围）
router.get('/dates', async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    let where = [];
    let params = [];
    if (start_date && String(start_date).trim()) {
      where.push('DATE(record_date) >= ?');
      params.push(String(start_date).trim());
    }
    if (end_date && String(end_date).trim()) {
      where.push('DATE(record_date) <= ?');
      params.push(String(end_date).trim());
    }
    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT DISTINCT DATE(record_date) AS record_date FROM score_record ${whereClause} ORDER BY record_date DESC LIMIT 100`,
      params
    );
    res.json({ code: 0, data: rows.map((r) => r.record_date) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// GET /api/score/student/:studentId - 某学生详细操行分记录，支持按日期筛选（后台用）
router.get('/student/:studentId', authAdmin, async (req, res) => {
  try {
    const studentId = parseInt(req.params.studentId, 10);
    const { start_date, end_date, page = 1, page_size = 20 } = req.query;
    if (!studentId || isNaN(studentId)) {
      return res.status(400).json({ code: 400, message: '学生ID无效' });
    }
    const pageNum = Math.max(1, parseInt(page, 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(page_size, 10)));
    const offset = (pageNum - 1) * pageSize;

    let where = ['r.student_id = ?'];
    let params = [studentId];
    if (start_date && String(start_date).trim()) {
      where.push('DATE(r.record_date) >= ?');
      params.push(String(start_date).trim());
    }
    if (end_date && String(end_date).trim()) {
      where.push('DATE(r.record_date) <= ?');
      params.push(String(end_date).trim());
    }
    const whereClause = 'WHERE ' + where.join(' AND ');

    const [list] = await pool.query(
      `SELECT r.record_id, r.student_id, r.preset_id, r.score_change, r.reason, r.record_date, p.item_name AS preset_name
       FROM score_record r
       LEFT JOIN preset_item p ON r.preset_id = p.preset_id
       ${whereClause}
       ORDER BY r.record_date DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM score_record r ${whereClause}`,
      params
    );
    res.json({
      code: 0,
      data: {
        list,
        total,
        page: pageNum,
        page_size: pageSize,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
