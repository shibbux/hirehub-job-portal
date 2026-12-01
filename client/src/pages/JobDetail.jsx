import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { applicationsApi, jobsApi, usersApi } from '../api';
import { useAuth } from '../context/AuthContext';

export default function JobDetail() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [error, setError] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [applyMsg, setApplyMsg] = useState('');
  const [applyErr, setApplyErr] = useState('');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    jobsApi
      .detail(id)
      .then(setJob)
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <div className="container page-state">{error}</div>;
  if (!job) return <div className="container page-state">Loading job…</div>;

  const isSaved = user?.savedJobs?.some((s) => (s._id || s).toString() === job._id);

  const toggleSave = async () => {
    try {
      if (isSaved) await usersApi.unsave(job._id);
      else await usersApi.save(job._id);
      await refreshUser();
    } catch (err) {
      setApplyErr(err.message);
    }
  };

  const apply = async (e) => {
    e.preventDefault();
    setApplying(true);
    setApplyErr('');
    setApplyMsg('');
    try {
      await applicationsApi.apply({ jobId: job._id, coverNote });
      setApplyMsg('Application submitted! Track its status under My Applications.');
      setCoverNote('');
    } catch (err) {
      setApplyErr(err.message);
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="container narrow">
      <Link to="/" className="back-link">← Back to jobs</Link>
      <article className="job-detail card">
        <h1>{job.title}</h1>
        <p className="job-company big">{job.company}</p>
        <div className="job-meta">
          <span>📍 {job.location}</span>
          <span>💼 {job.type}</span>
          <span>🏠 {job.workMode}</span>
          {job.salary && <span>💰 {job.salary}</span>}
        </div>
        {job.skills?.length > 0 && (
          <div className="tag-row">
            {job.skills.map((s) => (
              <span key={s} className="tag">{s}</span>
            ))}
          </div>
        )}

        <h2>About the role</h2>
        <p className="pre-wrap">{job.description}</p>
        {job.requirements && (
          <>
            <h2>Requirements</h2>
            <p className="pre-wrap">{job.requirements}</p>
          </>
        )}

        {job.companyAbout && (
          <div className="company-box">
            <h2>About {job.company}</h2>
            <p>{job.companyAbout}</p>
            {job.companyWebsite && (
              <p>
                Website:{' '}
                <a href={job.companyWebsite} target="_blank" rel="noreferrer">
                  {job.companyWebsite}
                </a>
              </p>
            )}
          </div>
        )}
      </article>

      {user?.role === 'candidate' && (
        <section className="card apply-box">
          <div className="apply-head">
            <h2>Apply for this job</h2>
            <button className="btn btn-ghost btn-small" onClick={toggleSave}>
              {isSaved ? '★ Saved' : '☆ Save job'}
            </button>
          </div>
          <form onSubmit={apply}>
            <textarea
              rows="4"
              placeholder="Short cover note — why are you a good fit? (optional)"
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
            />
            {applyErr && <p className="alert alert-error">{applyErr}</p>}
            {applyMsg && <p className="alert alert-success">{applyMsg}</p>}
            <button className="btn btn-primary" disabled={applying}>
              {applying ? 'Submitting…' : 'Submit application'}
            </button>
          </form>
        </section>
      )}

      {!user && (
        <p className="card apply-box">
          <Link to="/login">Login</Link> or <Link to="/register">register as a candidate</Link> to apply for this job.
        </p>
      )}

      {user?.role === 'employer' && (
        <p className="card apply-box">
          You are signed in as an employer. Manage this posting from your{' '}
          <button className="link-btn" onClick={() => navigate('/dashboard')}>
            dashboard
          </button>
          .
        </p>
      )}
    </div>
  );
}
