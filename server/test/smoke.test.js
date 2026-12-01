/**
 * HireHub API smoke test.
 * Boots an in-memory MongoDB + the real Express app on an ephemeral port,
 * then exercises the full employer/candidate flow over HTTP.
 * Run: npm test
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'smoke-test-secret';
process.env.NODE_ENV = 'test';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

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

async function main() {
  const mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);

  const app = require('../server');
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  const call = async (method, path, { token, body } = {}) => {
    const res = await fetch(base + path, {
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
      /* no body */
    }
    return { status: res.status, data };
  };

  try {
    console.log('\nHireHub smoke test\n------------------');

    // Register employer + candidate
    const empReg = await call('POST', '/api/auth/register', {
      body: {
        name: 'Test Employer',
        email: 'boss@testcorp.io',
        password: 'secret123',
        role: 'employer',
        company: 'TestCorp',
      },
    });
    check('register employer -> 201', empReg.status === 201, `got ${empReg.status}`);

    const candReg = await call('POST', '/api/auth/register', {
      body: {
        name: 'Test Candidate',
        email: 'dev@mail.io',
        password: 'secret123',
        role: 'candidate',
      },
    });
    check('register candidate -> 201', candReg.status === 201, `got ${candReg.status}`);

    // Login both
    const empLogin = await call('POST', '/api/auth/login', {
      body: { email: 'boss@testcorp.io', password: 'secret123' },
    });
    check('login employer -> 200 + token', empLogin.status === 200 && !!empLogin.data.token);
    const empToken = empLogin.data.token;

    const candLogin = await call('POST', '/api/auth/login', {
      body: { email: 'dev@mail.io', password: 'secret123' },
    });
    check('login candidate -> 200 + token', candLogin.status === 200 && !!candLogin.data.token);
    const candToken = candLogin.data.token;

    // Protected route without token -> 401
    const noAuth = await call('GET', '/api/auth/me');
    check('protected route without token -> 401', noAuth.status === 401, `got ${noAuth.status}`);

    // Employer posts a job
    const jobRes = await call('POST', '/api/jobs', {
      token: empToken,
      body: {
        title: 'MERN Stack Developer',
        company: 'TestCorp',
        companyAbout: 'We build testing tools.',
        description: 'Build and ship MERN features for our SaaS platform.',
        location: 'Remote',
        type: 'Full-time',
        workMode: 'Remote',
        salary: '₹10–14 LPA',
        skills: ['MongoDB', 'Express', 'React', 'Node.js'],
      },
    });
    check('employer posts job -> 201', jobRes.status === 201, `got ${jobRes.status}`);
    const jobId = jobRes.data._id;

    // Candidate cannot post a job -> 403
    const forbidden = await call('POST', '/api/jobs', {
      token: candToken,
      body: { title: 'Nope', description: 'x', location: 'Remote' },
    });
    check('candidate posting a job -> 403', forbidden.status === 403, `got ${forbidden.status}`);

    // Public list contains the job; search filter works
    const list = await call('GET', '/api/jobs');
    check(
      'public job list contains the new job',
      list.status === 200 && list.data.jobs.some((j) => j._id === jobId)
    );
    const search = await call('GET', '/api/jobs?keyword=MERN');
    check(
      'keyword search filter works',
      search.status === 200 && search.data.jobs.some((j) => j._id === jobId)
    );
    const noMatch = await call('GET', '/api/jobs?keyword=zzz-no-such-job');
    check(
      'keyword search with no match returns empty list',
      noMatch.status === 200 && noMatch.data.jobs.length === 0
    );

    // Candidate applies
    const apply = await call('POST', '/api/applications', {
      token: candToken,
      body: { jobId, coverNote: 'I built three MERN projects and would love to join TestCorp.' },
    });
    check('candidate applies -> 201', apply.status === 201, `got ${apply.status}`);
    check('new application status is Applied', apply.data.status === 'Applied');

    // Duplicate application -> 400
    const dup = await call('POST', '/api/applications', {
      token: candToken,
      body: { jobId, coverNote: 'Applying again' },
    });
    check('duplicate application -> 400', dup.status === 400, `got ${dup.status}`);

    // Employer views applicants for the job
    const applicants = await call('GET', `/api/applications/job/${jobId}`, { token: empToken });
    check(
      'employer views applicants for the job',
      applicants.status === 200 &&
        applicants.data.length === 1 &&
        applicants.data[0].candidate.email === 'dev@mail.io',
      `got ${applicants.status}`
    );
    const applicationId = applicants.data[0]._id;

    // Employer updates status -> Shortlisted
    const upd = await call('PUT', `/api/applications/${applicationId}/status`, {
      token: empToken,
      body: { status: 'Shortlisted' },
    });
    check(
      'employer updates status -> Shortlisted',
      upd.status === 200 && upd.data.status === 'Shortlisted',
      `got ${upd.status}`
    );

    // Candidate sees live status in my-applications
    const mine = await call('GET', '/api/applications/my', { token: candToken });
    check(
      "candidate's my-applications shows Shortlisted",
      mine.status === 200 &&
        mine.data.length === 1 &&
        mine.data[0].status === 'Shortlisted',
      `got ${mine.status}`
    );

    // Health endpoint
    const health = await call('GET', '/api/health');
    check('GET /api/health -> 200 ok', health.status === 200 && health.data.status === 'ok', `got ${health.status}`);

    // Unknown API route -> JSON 404
    const notFound = await call('GET', '/api/does-not-exist');
    check('unknown /api route -> 404 JSON', notFound.status === 404 && !!notFound.data.message, `got ${notFound.status}`);

    // Wrong password -> 401
    const badLogin = await call('POST', '/api/auth/login', {
      body: { email: 'dev@mail.io', password: 'wrong-password' },
    });
    check('login with wrong password -> 401', badLogin.status === 401, `got ${badLogin.status}`);

    // Rate-limit headers are present on auth responses
    const rawLogin = await fetch(`${base}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'dev@mail.io', password: 'secret123' }),
    });
    const hasRateLimitHeader = [...rawLogin.headers.keys()].some((h) => h.toLowerCase().startsWith('ratelimit'));
    check('auth routes send rate-limit headers', rawLogin.status === 200 && hasRateLimitHeader);

    // Second employer cannot edit the first employer's job -> 403
    const emp2Reg = await call('POST', '/api/auth/register', {
      body: {
        name: 'Rival Employer',
        email: 'rival@othercorp.io',
        password: 'secret123',
        role: 'employer',
        company: 'OtherCorp',
      },
    });
    const emp2Token = emp2Reg.data.token;
    const foreignEdit = await call('PUT', `/api/jobs/${jobId}`, {
      token: emp2Token,
      body: { title: 'Hijacked title' },
    });
    check("employer editing another employer's job -> 403", foreignEdit.status === 403, `got ${foreignEdit.status}`);
    const foreignDelete = await call('DELETE', `/api/jobs/${jobId}`, { token: emp2Token });
    check("employer deleting another employer's job -> 403", foreignDelete.status === 403, `got ${foreignDelete.status}`);

    // Invalid status value -> 400
    const badStatus = await call('PUT', `/api/applications/${applicationId}/status`, {
      token: empToken,
      body: { status: 'Hired' },
    });
    check('invalid application status -> 400', badStatus.status === 400, `got ${badStatus.status}`);

    // Withdraw guards: another candidate -> 403, employer -> 403
    const cand2Reg = await call('POST', '/api/auth/register', {
      body: {
        name: 'Second Candidate',
        email: 'second@mail.io',
        password: 'secret123',
        role: 'candidate',
      },
    });
    const cand2Token = cand2Reg.data.token;
    const foreignWithdraw = await call('DELETE', `/api/applications/${applicationId}`, { token: cand2Token });
    check("withdrawing another candidate's application -> 403", foreignWithdraw.status === 403, `got ${foreignWithdraw.status}`);
    const employerWithdraw = await call('DELETE', `/api/applications/${applicationId}`, { token: empToken });
    check('employer attempting withdraw -> 403', employerWithdraw.status === 403, `got ${employerWithdraw.status}`);

    // Candidate withdraws their own application -> 200, and it disappears everywhere
    const withdraw = await call('DELETE', `/api/applications/${applicationId}`, { token: candToken });
    check('candidate withdraws own application -> 200', withdraw.status === 200, `got ${withdraw.status}`);
    const mineAfter = await call('GET', '/api/applications/my', { token: candToken });
    check(
      'withdrawn application gone from my-applications',
      mineAfter.status === 200 && mineAfter.data.length === 0,
      `got ${mineAfter.status} len=${mineAfter.data && mineAfter.data.length}`
    );
    const applicantsAfter = await call('GET', `/api/applications/job/${jobId}`, { token: empToken });
    check(
      "employer's applicant list is empty after withdraw",
      applicantsAfter.status === 200 && applicantsAfter.data.length === 0,
      `got ${applicantsAfter.status}`
    );
    const withdrawAgain = await call('DELETE', `/api/applications/${applicationId}`, { token: candToken });
    check('withdrawing an already-withdrawn application -> 404', withdrawAgain.status === 404, `got ${withdrawAgain.status}`);

    // Employer's jobs list reports applicantsCount (0 after the withdraw)
    const mineJobs = await call('GET', '/api/jobs/mine', { token: empToken });
    const listedJob = mineJobs.data && mineJobs.data.find((j) => j._id === jobId);
    check(
      'GET /api/jobs/mine includes numeric applicantsCount',
      mineJobs.status === 200 && listedJob && typeof listedJob.applicantsCount === 'number' && listedJob.applicantsCount === 0,
      `got ${mineJobs.status}`
    );

    // Save / unsave flow
    const save = await call('POST', `/api/users/saved/${jobId}`, { token: candToken });
    check('candidate saves job', save.status === 200 && save.data.savedJobs.includes(jobId));
    const savedList = await call('GET', '/api/users/saved', { token: candToken });
    check(
      'saved jobs list contains the job',
      savedList.status === 200 && savedList.data.some((j) => j._id === jobId)
    );
    const unsave = await call('DELETE', `/api/users/saved/${jobId}`, { token: candToken });
    check('candidate unsaves job', unsave.status === 200 && !unsave.data.savedJobs.includes(jobId));
  } finally {
    server.close();
    await mongoose.disconnect();
    await mongod.stop();
  }

  console.log('------------------');
  console.log(`Smoke test: ${passed} passed, ${failed} failed, ${passed + failed} total`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Smoke test crashed:', err);
  process.exit(1);
});
