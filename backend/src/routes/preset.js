const express = require('express');
const pool = require('../config/db');
const { authAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/preset - 预设列表（主界面下拉用，可公开）
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT preset_id, item_name, default_score, description FROM preset_item ORDER BY preset_id'
    );
    res.json({ code: 0, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// 以下接口需后台登录
router.use(authAdmin);

// POST /api/preset - 新增预设
router.post('/', async (req, res) => {
  try {
    const { item_name, default_score, description } = req.body || {};
    if (!item_name || !String(item_name).trim()) {
      return res.status(400).json({ code: 400, message: '项目名称不能为空' });
    }
    const score = parseInt(default_score, 10);
    if (isNaN(score)) {
      return res.status(400).json({ code: 400, message: '默认分数必须为数字' });
    }
    const [result] = await pool.query(
      'INSERT INTO preset_item (item_name, default_score, description) VALUES (?, ?, ?)',
      [String(item_name).trim(), score, description ? String(description).trim() : null]
    );
    res.json({
      code: 0,
      message: '添加成功',
      data: { preset_id: result.insertId },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// PUT /api/preset/:id - 修改预设
router.put('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { item_name, default_score, description } = req.body || {};
    if (!id || isNaN(id)) {
      return res.status(400).json({ code: 400, message: '参数错误' });
    }
    if (!item_name || !String(item_name).trim()) {
      return res.status(400).json({ code: 400, message: '项目名称不能为空' });
    }
    const score = parseInt(default_score, 10);
    if (isNaN(score)) {
      return res.status(400).json({ code: 400, message: '默认分数必须为数字' });
    }
    const [result] = await pool.query(
      'UPDATE preset_item SET item_name = ?, default_score = ?, description = ? WHERE preset_id = ?',
      [String(item_name).trim(), score, description ? String(description).trim() : null, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ code: 404, message: '预设不存在' });
    }
    res.json({ code: 0, message: '修改成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// DELETE /api/preset/:id - 删除预设
router.delete('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!id || isNaN(id)) {
      return res.status(400).json({ code: 400, message: '参数错误' });
    }
    const [result] = await pool.query('DELETE FROM preset_item WHERE preset_id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ code: 404, message: '预设不存在' });
    }
    res.json({ code: 0, message: '删除成功' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
