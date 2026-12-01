import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { applicationsApi, jobsApi } from '../api';
import StatusBadge from '../components/StatusBadge';

const STATUSES = ['Applied', 'Shortlisted', 'Interview', 'Rejected'];

function Applicants({ jobId }) {
  const [apps, setApps] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    applicationsApi
      .forJob(jobId)
      .then(setApps)
      .catch((err) => setError(err.message));
  }, [jobId]);

  useEffect(load, [load]);

  const changeStatus = async (appId, status) => {
    try {
      const updated = await applicationsApi.updateStatus(appId, status);
      setApps((prev) => prev.map((a) => (a._id === appId ? { ...a, status: updated.status } : a)));
    } catch (err) {
      setError(err.message);
    }
  };

  if (error) return <p className="alert alert-error">{error}</p>;
  if (!apps) return <p className="muted">Loading applicants…</p>;
  if (apps.length === 0) return <p className="muted">No applications yet for this job.</p>;

  return (
    <ul className="applicant-list">
      {apps.map((app) => (
        <li key={app._id} className="applicant-row">
          <div className="applicant-info">
            <strong>{app.candidate?.name}</strong>
            <span className="muted">{app.candidate?.email}</span>
            {app.coverNote && <p className="cover-note">“{app.coverNote}”</p>}
          </div>
          <div className="applicant-actions">
            <StatusBadge status={app.status} />
            <select
              value={app.status}
              onChange={(e) => changeStatus(app._id, e.target.value)}
              aria-label={`Update status for ${app.candidate?.name}`}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function EmployerDashboard() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openJobId, setOpenJobId] = useState(null);

  const load = useCallback(() => {
    jobsApi
      .mine()
      .then(setJobs)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const remove = async (job) => {
    if (!window.confirm(`Delete "${job.title}"? This cannot be undone.`)) return;
    try {
      await jobsApi.remove(job._id);
      setJobs((prev) => prev.filter((j) => j._id !== job._id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <div className="page-head">
        <h1>Employer dashboard</h1>
        <Link to="/post-job" className="btn btn-primary">
          + Post a job
        </Link>
      </div>
      {error && <p className="alert alert-error">{error}</p>}
      {loading ? (
        <p className="page-state">Loading your jobs…</p>
      ) : jobs.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-title">No jobs posted yet</p>
          <p className="muted">Post your first opening and applicants will show up here.</p>
          <Link to="/post-job" className="btn btn-primary">
            Post your first job
          </Link>
        </div>
      ) : (
        <div className="dashboard-list">
          {jobs.map((job) => (
            <article key={job._id} className="card dash-card">
              <div className="dash-card-head">
                <div>
                  <h3>
                    <Link to={`/jobs/${job._id}`}>{job.title}</Link>
                  </h3>
                  <p className="muted">
                    {job.location} · {job.type} · {job.workMode}
                    {job.salary ? ` · ${job.salary}` : ''}
                  </p>
                  <p className="applicant-count">
                    {job.applicantsCount ?? 0}{' '}
                    {job.applicantsCount === 1 ? 'applicant' : 'applicants'}
                  </p>
                </div>
                <div className="dash-actions">
                  <button
                    className="btn btn-small btn-ghost"
                    onClick={() => setOpenJobId(openJobId === job._id ? null : job._id)}
                  >
                    {openJobId === job._id ? 'Hide applicants' : 'View applicants'}
                  </button>
                  <Link to={`/edit-job/${job._id}`} className="btn btn-small btn-ghost">
                    Edit
                  </Link>
                  <button className="btn btn-small btn-danger" onClick={() => remove(job)}>
                    Delete
                  </button>
                </div>
              </div>
              {openJobId === job._id && <Applicants jobId={job._id} />}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
