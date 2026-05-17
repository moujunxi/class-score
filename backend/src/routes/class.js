const express = require('express');
const pool = require('../config/db');
const { authAdmin } = require('../middleware/auth');

const router = express.Router();

// 以下接口均需后台登录
router.use(authAdmin);

// GET /api/class - 班级列表（下拉用）
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT class_id, class_name FROM class ORDER BY class_id'
    );
    res.json({ code: 0, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// POST /api/class - 新增班级
router.post('/', async (req, res) => {
  try {
    const { class_name } = req.body || {};
    if (!class_name || !String(class_name).trim()) {
      return res.status(400).json({ code: 400, message: '班级名称不能为空' });
    }
    const [result] = await pool.query(
      'INSERT INTO class (class_name) VALUES (?)',
      [String(class_name).trim()]
    );
    res.json({
      code: 0,
      message: '添加成功',
      data: { class_id: result.insertId },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// PUT /api/class/:id - 修改班级
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { class_name } = req.body || {};
    if (!id || isNaN(id) || !class_name || !String(class_name).trim()) {
      return res.status(400).json({ code: 400, message: '参数错误' });
    }
    const [result] = await pool.query(
      'UPDATE class SET class_name = ? WHERE class_id = ?',
      [String(class_name).trim(), id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ code: 404, message: '班级不存在' });
    }
    res.json({ code: 0, message: '修改成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// DELETE /api/class/:id - 删除班级（无学生时方可删除）
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id || isNaN(id)) {
      return res.status(400).json({ code: 400, message: '参数错误' });
    }
    const [result] = await pool.query('DELETE FROM class WHERE class_id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ code: 404, message: '班级不存在或该班级下仍有学生' });
    }
    res.json({ code: 0, message: '删除成功' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.errno === 1451) {
      return res.status(400).json({ code: 400, message: '该班级下仍有学生，无法删除' });
    }
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
