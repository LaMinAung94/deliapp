import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const isWindows = process.platform === 'win32';
const pnpmCommand = isWindows ? 'pnpm.cmd' : 'pnpm';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: isWindows, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(pnpmCommand, ['exec', 'expo', 'prebuild', '--clean', '--platform', 'android']);

const androidDirectory = path.resolve('android');
const gradleCommand = isWindows ? 'gradlew.bat' : './gradlew';
const gradlePath = path.join(androidDirectory, gradleCommand);
if (isWindows && !existsSync(gradlePath)) {
  console.error(`Missing Gradle wrapper: ${gradlePath}`);
  process.exit(1);
}
run(gradleCommand, ['assembleRelease'], { cwd: androidDirectory });

console.log(`\nAPK created at: ${path.join(androidDirectory, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')}`);
