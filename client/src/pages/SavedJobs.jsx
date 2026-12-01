import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usersApi } from '../api';
import { useAuth } from '../context/AuthContext';
import JobCard from '../components/JobCard';

export default function SavedJobs() {
  const { refreshUser } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    usersApi
      .saved()
      .then(setJobs)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const unsave = async (jobId) => {
    try {
      await usersApi.unsave(jobId);
      setJobs((prev) => prev.filter((j) => j._id !== jobId));
      await refreshUser();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container">
      <h1>Saved jobs</h1>
      {error && <p className="alert alert-error">{error}</p>}
      {loading ? (
        <p className="page-state">Loading saved jobs…</p>
      ) : jobs.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-title">No saved jobs yet</p>
          <p className="muted">
            Tap “Save job” on any listing to bookmark it here for later.
          </p>
          <Link to="/" className="btn btn-primary">
            Browse jobs
          </Link>
        </div>
      ) : (
        <div className="job-list">
          {jobs.map((job) => (
            <JobCard
              key={job._id}
              job={job}
              action={
                <button className="btn btn-small btn-ghost" onClick={() => unsave(job._id)}>
                  Remove
                </button>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
