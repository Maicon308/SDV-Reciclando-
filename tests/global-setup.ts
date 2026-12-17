import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

export default function setup() {
  const python = resolve(
    process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python',
  );
  const script = resolve('scripts/editor_test_fixture.py');
  const result = execFileSync(python, [script, 'create'], {
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const account = JSON.parse(result.trim());
  process.env.SDV_E2E_USERNAME = account.username;
  process.env.SDV_E2E_PASSWORD = account.password;
  return () => {
    execFileSync(python, [script, 'cleanup', account.username], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  };
}
