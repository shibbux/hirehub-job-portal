/**
 * HireHub RUN CHECK — proves the app actually runs end to end, the way a
 * developer would run it locally:
 *
 *   1. Starts an in-memory MongoDB (stands in for a local mongod)
 *   2. Runs the real seeder (node seeder.js) against that database
 *   3. Boots the real server (node server.js) on a spare port
 *   4. Exercises the live HTTP API with the seeded demo accounts:
 *      health -> demo logins -> seeded jobs -> apply -> applicantsCount
 *      -> withdraw -> application gone
 *   5. Builds the client and serves it with `vite preview`, then fetches
 *      the page and checks the app root + title
 *
 * Run: npm run run-check   (from the server/ folder)
 */
const { spawn } = require('child_process');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const SERVER_DIR = path.join(__dirname, '..');
const CLIENT_DIR = path.join(__dirname, '..', '..', 'client');
const API_PORT = 5057;
const PREVIEW_PORT = 4317;
const API_BASE = `http://127.0.0.1:${API_PORT}`;
const PREVIEW_BASE = `http://127.0.0.1:${PREVIEW_PORT}`;

const ENV = {
  ...process.env,
  MONGO_URI: '', // filled in once the in-memory server is up
  JWT_SECRET: 'run-check-secret',
  PORT: String(API_PORT),
  NODE_ENV: 'production',
};

let passed = 0;
let failed = 0;
function check(name, condition, extra = '') {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${name} ${extra}`);
  }
}

function run(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'pipe', ...options });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, out }));
  });
}

async function waitFor(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch (_) {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

async function call(base, method, pathName, { token, body } = {}) {
  const res = await fetch(base + pathName, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch (_) {
    /* no JSON body */
  }
  return { status: res.status, data };
}

async function main() {
  console.log('\nHireHub run check\n-----------------');
  const mongod = await MongoMemoryServer.create();
  ENV.MONGO_URI = mongod.getUri('hirehub-run-check');
  console.log(`In-memory MongoDB: ${ENV.MONGO_URI}`);

  let serverChild = null;
  let previewChild = null;
  try {
    // 1) Seed the database with the real seeder
    const seed = await run('node', ['seeder.js'], { cwd: SERVER_DIR, env: ENV });
    check('seeder runs clean (exit 0)', seed.code === 0, `exit ${seed.code}\n${seed.out}`);
    check('seeder reports 10 seeded jobs', /Seeded 10 jobs/.test(seed.out));

    // 2) Boot the real server as its own process
    serverChild = spawn('node', ['server.js'], { cwd: SERVER_DIR, env: ENV, stdio: 'pipe' });
    let serverLog = '';
    serverChild.stdout.on('data', (d) => { serverLog += d; });
    serverChild.stderr.on('data', (d) => { serverLog += d; });
    const up = await waitFor(`${API_BASE}/api/health`);
    check('server process boots and answers /api/health', up, serverLog);

    // 3) Health endpoint
    const health = await call(API_BASE, 'GET', '/api/health');
    check('GET /api/health -> 200 {status:"ok"}', health.status === 200 && health.data.status === 'ok', `got ${health.status}`);

    // 4) Demo account logins
    const empLogin = await call(API_BASE, 'POST', '/api/auth/login', {
      body: { email: 'employer@hirehub.dev', password: 'password123' },
    });
    check('demo employer login -> 200 + token', empLogin.status === 200 && !!empLogin.data.token, `got ${empLogin.status}`);
    const candLogin = await call(API_BASE, 'POST', '/api/auth/login', {
      body: { email: 'candidate@hirehub.dev', password: 'password123' },
    });
    check('demo candidate login -> 200 + token', candLogin.status === 200 && !!candLogin.data.token, `got ${candLogin.status}`);
    const empToken = empLogin.data.token;
    const candToken = candLogin.data.token;

    // 5) Seeded jobs are publicly listed
    const list = await call(API_BASE, 'GET', '/api/jobs?limit=50');
    check(
      'GET /api/jobs returns the 10 seeded jobs',
      list.status === 200 && list.data.total === 10 && list.data.jobs.length === 10,
      `got ${list.status} total=${list.data && list.data.total}`
    );
    const jobId = list.data.jobs[0]._id;

    // 6) Candidate applies
    const apply = await call(API_BASE, 'POST', '/api/applications', {
      token: candToken,
      body: { jobId, coverNote: 'Run-check application — please hire me.' },
    });
    check('candidate applies to a seeded job -> 201', apply.status === 201, `got ${apply.status}`);
    const applicationId = apply.data && apply.data._id;

    // 7) Employer's job list shows the live applicantsCount
    const mine = await call(API_BASE, 'GET', '/api/jobs/mine', { token: empToken });
    const target = mine.data && mine.data.find((j) => j._id === jobId);
    check(
      "employer's /api/jobs/mine shows applicantsCount >= 1 for that job",
      mine.status === 200 && target && target.applicantsCount >= 1,
      `got ${mine.status} count=${target && target.applicantsCount}`
    );

    // 8) Candidate withdraws, and it disappears from my-applications
    const withdraw = await call(API_BASE, 'DELETE', `/api/applications/${applicationId}`, { token: candToken });
    check('candidate withdraws the application -> 200', withdraw.status === 200, `got ${withdraw.status}`);
    const myApps = await call(API_BASE, 'GET', '/api/applications/my', { token: candToken });
    check(
      'my-applications no longer lists the withdrawn application',
      myApps.status === 200 && !myApps.data.some((a) => a._id === applicationId),
      `got ${myApps.status}`
    );

    // 9) Client: production build + vite preview serves the app shell
    const build = await run('npm', ['run', 'build'], { cwd: CLIENT_DIR, env: process.env });
    check('client `npm run build` succeeds', build.code === 0, `exit ${build.code}\n${build.out.slice(-600)}`);

    previewChild = spawn('npx', ['vite', 'preview', '--port', String(PREVIEW_PORT), '--strictPort', '--host', '127.0.0.1'], {
      cwd: CLIENT_DIR,
      stdio: 'pipe',
    });
    const previewUp = await waitFor(`${PREVIEW_BASE}/`, 20000);
    check('vite preview serves the built client', previewUp);
    if (previewUp) {
      const res = await fetch(`${PREVIEW_BASE}/`);
      const html = await res.text();
      check('preview GET / -> 200', res.status === 200, `got ${res.status}`);
      check('preview page contains the React root element', html.includes('id="root"'));
      check('preview page <title> mentions HireHub', /<title>[^<]*HireHub[^<]*<\/title>/.test(html));
    }
  } finally {
    if (previewChild) previewChild.kill('SIGTERM');
    if (serverChild) serverChild.kill('SIGTERM');
    await mongod.stop();
  }

  console.log('-----------------');
  console.log(`Run check: ${passed} passed, ${failed} failed, ${passed + failed} total`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Run check crashed:', err);
  process.exit(1);
});
