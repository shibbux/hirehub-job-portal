import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { applicationsApi } from '../api';
import StatusBadge from '../components/StatusBadge';

export default function MyApplications() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    applicationsApi
      .my()
      .then(setApps)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const withdraw = async (app) => {
    const jobTitle = app.job?.title || 'this job';
    if (!window.confirm(`Withdraw your application for "${jobTitle}"? This cannot be undone.`)) {
      return;
    }
    try {
      await applicationsApi.withdraw(app._id);
      setApps((prev) => prev.filter((a) => a._id !== app._id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <h1>My applications</h1>
      {error && <p className="alert alert-error">{error}</p>}
      {loading ? (
        <p className="page-state">Loading applications…</p>
      ) : apps.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-title">No applications yet</p>
          <p className="muted">
            When you apply to a job, you can track its live status right here.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse jobs
          </Link>
        </div>
      ) : (
        <div className="dashboard-list">
          {apps.map((app) => (
            <article key={app._id} className="card dash-card">
              <div className="dash-card-head">
                <div>
                  <h3>
                    <Link to={`/jobs/${app.job?._id}`}>{app.job?.title}</Link>
                  </h3>
                  <p className="muted">
                    {app.job?.company} · {app.job?.location} · {app.job?.type}
                  </p>
                  <p className="muted">
                    Applied on{' '}
                    {new Date(app.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                  {app.coverNote && <p className="cover-note">“{app.coverNote}”</p>}
                </div>
                <div className="dash-actions">
                  <StatusBadge status={app.status} />
                  <button className="btn btn-small btn-danger" onClick={() => withdraw(app)}>
                    Withdraw
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
