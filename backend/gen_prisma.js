const { execSync } = require('child_process');
try {
  execSync('npx prisma generate', { stdio: 'inherit', cwd: __dirname });
} catch (e) { process.exit(1); }
