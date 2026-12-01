import { Link } from 'react-router-dom';

export default function JobCard({ job, action }) {
  const posted = job.createdAt
    ? new Date(job.createdAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <article className="job-card">
      <div className="job-card-main">
        <h3>
          <Link to={`/jobs/${job._id}`}>{job.title}</Link>
        </h3>
        <p className="job-company">{job.company}</p>
        <div className="job-meta">
          <span>📍 {job.location}</span>
          <span>💼 {job.type}</span>
          <span>🏠 {job.workMode}</span>
          {job.salary && <span>💰 {job.salary}</span>}
        </div>
        {job.skills?.length > 0 && (
          <div className="tag-row">
            {job.skills.slice(0, 5).map((s) => (
              <span key={s} className="tag">
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="job-card-side">
        {posted && <span className="job-date">{posted}</span>}
        <Link to={`/jobs/${job._id}`} className="btn btn-small btn-primary">
          View
        </Link>
        {action}
      </div>
    </article>
  );
}
