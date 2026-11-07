import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backendUrl = process.argv[2];
if (!backendUrl || !['http:', 'https:'].includes(new URL(backendUrl).protocol)) {
  throw new Error('Usage: npm run android:apk -- http://YOUR-PC-IP:8081');
}
const buildId = new Date().toISOString().replace(/[:.]/g, '-');
const versionCode = Math.floor(Date.now() / 1000);
const env = { ...process.env, VITE_API_BASE_URL: backendUrl, VITE_BUILD_ID: buildId, VITE_DEV_TRUSTED_ADMIN: 'false' };
const studioJdk = path.join(process.env.ProgramFiles ?? 'C:/Program Files', 'Android/Android Studio/jbr');
if (!env.JAVA_HOME && existsSync(studioJdk)) env.JAVA_HOME = studioJdk;
function run(command, cwd) {
  const result = spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', command], { cwd, env, stdio: 'inherit', windowsVerbatimArguments: true });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run('npm.cmd run build', root);
run('npx.cmd cap sync android', root);
const buildRoot = path.join(tmpdir(), 'density-coach-android', buildId);
run(`gradlew.bat --no-daemon --no-build-cache --no-watch-fs --init-script "${path.join(root, 'scripts/android-build.init.gradle')}" "-PdensityBuildRoot=${buildRoot}" -PdensityVersionCode=${versionCode} assembleDebug`, path.join(root, 'android'));
const apk = path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
mkdirSync(path.dirname(apk), { recursive: true });
copyFileSync(path.join(buildRoot, 'app/outputs/apk/debug/app-debug.apk'), apk);
const bytes = readFileSync(apk);
const result = { apk, buildId, versionCode, backendUrl, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
writeFileSync(path.join(path.dirname(apk), 'density-build.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
