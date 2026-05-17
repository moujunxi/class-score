const express = require('express');
const pool = require('../config/db');
const { authAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/student/search?student_no=xxx - 按学号快速查询（主界面用，可不鉴权或单独鉴权，此处不强制后台登录以便主界面调用）
router.get('/search', async (req, res) => {
  try {
    const student_no = (req.query.student_no || '').trim();
    if (!student_no) {
      return res.json({ code: 0, data: null, message: '请输入学号' });
    }
    const [rows] = await pool.query(
      `SELECT s.student_id, s.student_no, s.name, s.gender, s.class_id, s.total_score, c.class_name
       FROM student s
       LEFT JOIN class c ON s.class_id = c.class_id
       WHERE s.student_no = ?
       LIMIT 1`,
      [student_no]
    );
    res.json({ code: 0, data: rows[0] || null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 以下接口需后台登录
router.use(authAdmin);

// GET /api/student - 学生列表（支持按班级、姓名、学号筛选）
router.get('/', async (req, res) => {
  try {
    const { class_id, keyword, page = 1, page_size = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(page_size, 10)));
    const offset = (pageNum - 1) * pageSize;

    let where = [];
    let params = [];
    if (class_id) {
      where.push('s.class_id = ?');
      params.push(class_id);
    }
    if (keyword && String(keyword).trim()) {
      where.push('(s.name LIKE ? OR s.student_no LIKE ?)');
      const k = `%${String(keyword).trim()}%`;
      params.push(k, k);
    }
    const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

    const [list] = await pool.query(
      `SELECT s.student_id, s.student_no, s.name, s.gender, s.class_id, s.total_score, c.class_name
       FROM student s
       LEFT JOIN class c ON s.class_id = c.class_id
       ${whereClause}
       ORDER BY s.class_id, s.student_no
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM student s ${whereClause}`,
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

// POST /api/student - 新增学生
router.post('/', async (req, res) => {
  try {
    const { student_no, name, gender, class_id } = req.body || {};
    if (!student_no || !name || !gender || !class_id) {
      return res.status(400).json({ code: 400, message: '学号、姓名、性别、班级不能为空' });
    }
    const [result] = await pool.query(
      'INSERT INTO student (student_no, name, gender, class_id) VALUES (?, ?, ?, ?)',
      [String(student_no).trim(), String(name).trim(), gender, parseInt(class_id, 10)]
    );
    res.json({
      code: 0,
      message: '添加成功',
      data: { student_id: result.insertId },
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ code: 400, message: '学号已存在' });
    }
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// PUT /api/student/:id - 修改学生
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { student_no, name, gender, class_id } = req.body || {};
    if (!id || isNaN(id)) {
      return res.status(400).json({ code: 400, message: '参数错误' });
    }
    if (!student_no || !name || !gender || !class_id) {
      return res.status(400).json({ code: 400, message: '学号、姓名、性别、班级不能为空' });
    }
    const [result] = await pool.query(
      'UPDATE student SET student_no = ?, name = ?, gender = ?, class_id = ? WHERE student_id = ?',
      [String(student_no).trim(), String(name).trim(), gender, parseInt(class_id, 10), id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ code: 404, message: '学生不存在' });
    }
    res.json({ code: 0, message: '修改成功' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ code: 400, message: '学号已存在' });
    }
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// DELETE /api/student/:id - 删除学生
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id || isNaN(id)) {
      return res.status(400).json({ code: 400, message: '参数错误' });
    }
    const [result] = await pool.query('DELETE FROM student WHERE student_id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ code: 404, message: '学生不存在' });
    }
    res.json({ code: 0, message: '删除成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
