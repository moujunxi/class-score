const express = require('express');
const ExcelJS = require('exceljs');
const pool = require('../config/db');
const { authAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authAdmin);

// GET /api/export/student/:studentId - 导出单个学生操行分记录（Excel）
router.get('/student/:studentId', async (req, res) => {
  try {
    const studentId = parseInt(req.params.studentId, 10);
    const { start_date, end_date } = req.query;
    if (!studentId || isNaN(studentId)) {
      return res.status(400).json({ code: 400, message: '学生ID无效' });
    }

    const [stu] = await pool.query(
      'SELECT s.student_id, s.student_no, s.name, s.gender, s.total_score, c.class_name FROM student s LEFT JOIN class c ON s.class_id = c.class_id WHERE s.student_id = ?',
      [studentId]
    );
    if (!stu.length) {
      return res.status(404).json({ code: 404, message: '学生不存在' });
    }
    const student = stu[0];

    let where = ['r.student_id = ?'];
    const params = [studentId];
    if (start_date && String(start_date).trim()) {
      where.push('DATE(r.record_date) >= ?');
      params.push(String(start_date).trim());
    }
    if (end_date && String(end_date).trim()) {
      where.push('DATE(r.record_date) <= ?');
      params.push(String(end_date).trim());
    }
    const [records] = await pool.query(
      `SELECT r.record_date, r.score_change, r.reason, p.item_name AS preset_name
       FROM score_record r
       LEFT JOIN preset_item p ON r.preset_id = p.preset_id
       WHERE ${where.join(' AND ')}
       ORDER BY r.record_date DESC`,
      params
    );

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('操行分记录', { views: [{ rightToLeft: false }] });
    sheet.columns = [
      { header: '学号', key: 'student_no', width: 16 },
      { header: '姓名', key: 'name', width: 12 },
      { header: '班级', key: 'class_name', width: 14 },
      { header: '当前总分', key: 'total_score', width: 10 },
    ];
    sheet.addRow({
      student_no: student.student_no,
      name: student.name,
      class_name: student.class_name,
      total_score: student.total_score,
    });
    sheet.addRow([]);
    sheet.columns = [
      { header: '记录时间', key: 'record_date', width: 20 },
      { header: '分数变化', key: 'score_change', width: 10 },
      { header: '原因', key: 'reason', width: 30 },
      { header: '预设项目', key: 'preset_name', width: 14 },
    ];
    sheet.getRow(sheet.rowCount).font = { bold: true };
    records.forEach((r) => {
      sheet.addRow({
        record_date: r.record_date,
        score_change: r.score_change,
        reason: r.reason,
        preset_name: r.preset_name || '',
      });
    });

    const filename = `学生操行分_${student.name}_${student.student_no}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

// GET /api/export/class/:classId - 导出全班操行分记录（Excel）
router.get('/class/:classId', async (req, res) => {
  try {
    const classId = parseInt(req.params.classId, 10);
    if (!classId || isNaN(classId)) {
      return res.status(400).json({ code: 400, message: '班级ID无效' });
    }

    const [classRow] = await pool.query('SELECT class_name FROM class WHERE class_id = ?', [classId]);
    if (!classRow.length) {
      return res.status(404).json({ code: 404, message: '班级不存在' });
    }
    const className = classRow[0].class_name;

    const [students] = await pool.query(
      `SELECT student_id, student_no, name, gender, total_score
       FROM student WHERE class_id = ? ORDER BY total_score DESC, student_no ASC`,
      [classId]
    );

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('班级操行分', { views: [{ rightToLeft: false }] });
    sheet.columns = [
      { header: '排名', key: 'rank', width: 8 },
      { header: '学号', key: 'student_no', width: 16 },
      { header: '姓名', key: 'name', width: 12 },
      { header: '性别', key: 'gender', width: 8 },
      { header: '操行总分', key: 'total_score', width: 12 },
    ];
    sheet.getRow(1).font = { bold: true };
    students.forEach((s, i) => {
      sheet.addRow({
        rank: i + 1,
        student_no: s.student_no,
        name: s.name,
        gender: s.gender,
        total_score: s.total_score,
      });
    });

    const filename = `班级操行分_${className}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ code: 500, message: '服务器错误' });
  }
});

module.exports = router;
