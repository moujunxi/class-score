const { spawn } = require('child_process');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const child = spawn(npm, ['run', 'serve'], { stdio: 'inherit', cwd: __dirname });
child.on('exit', (code) => {
  process.exit(code);
});