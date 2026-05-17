require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initAdmin } = require('./initDb');

const authRouter = require('./routes/auth');
const classRouter = require('./routes/class');
const studentRouter = require('./routes/student');
const presetRouter = require('./routes/preset');
const scoreRouter = require('./routes/score');
const rankingRouter = require('./routes/ranking');
const exportRouter = require('./routes/export');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRouter);
app.use('/api/class', classRouter);
app.use('/api/student', studentRouter);
app.use('/api/preset', presetRouter);
app.use('/api/score', scoreRouter);
app.use('/api/ranking', rankingRouter);
app.use('/api/export', exportRouter);

app.get('/api/health', (req, res) => {
  res.json({ code: 0, message: 'ok' });
});

async function start() {
  try {
    await initAdmin();
    app.listen(PORT, () => {
      console.log(`班级操行分后端已启动: http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('启动失败:', err.message);
    process.exit(1);
  }
}

start();
