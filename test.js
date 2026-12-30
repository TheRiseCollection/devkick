// Runs `devkick start` with every prompt answered yes and a stand-in docker on PATH.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

if (process.argv[2] === 'start') {
  require('inquirer').prompt = async (qs) => Object.fromEntries(qs.map((q) => [q.name, true]));
  require('./src/devkick');
  return;
}
const start = (docker) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devkick-'));
  fs.writeFileSync(path.join(dir, 'compose.yaml'), 'services: {}\n');
  fs.writeFileSync(path.join(dir, '.env'), 'DEVKICK_LEAK=1\n');
  for (const name of ['docker', 'docker-compose']) {
    fs.writeFileSync(path.join(dir, name), `#!/bin/sh\necho "${name} $*$DEVKICK_LEAK" >> calls\n${docker}\n`, { mode: 0o755 });
  }
  const r = spawnSync(process.execPath, [__filename, 'start'], { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: `${dir}:/usr/bin:/bin` } });
  const calls = fs.readFileSync(path.join(dir, 'calls'), 'utf8');
  fs.rmSync(dir, { recursive: true });
  return { ...r, calls };
};
const good = start('echo ok');
assert.strictEqual(good.status, 0, good.stdout + good.stderr);
assert.match(good.calls, /^docker compose up -d$/m);
assert.match(good.stdout, /DevKick complete/);

const bad = start('[ "$2" != up ] && echo ok');
assert.strictEqual(bad.status, 1);
assert.match(bad.stdout, /1 problem\(s\): docker compose up -d failed/);
assert.doesNotMatch(bad.stdout, /DevKick complete/);

const old = start('[ "$1" != compose ] && echo ok');   // no compose plugin
assert.match(old.calls, /^docker-compose up -d$/m);
assert.strictEqual(old.status, 0);
assert.strictEqual(spawnSync(process.execPath, [`${__dirname}/bin/index.js`, '--version'], { encoding: 'utf8' }).stdout.trim(), require('./package.json').version);
console.log('devkick: ok');
