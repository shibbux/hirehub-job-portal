import { useEffect, useState } from 'react';
import { jobsApi } from '../api';
import FilterBar from '../components/FilterBar';
import JobCard from '../components/JobCard';

export default function Home() {
  const [filters, setFilters] = useState({ keyword: '', location: '', type: '', page: 1 });
  const [data, setData] = useState({ jobs: [], pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    jobsApi
      .list({ ...filters, limit: 9 })
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [filters]);

  return (
    <div className="container">
      <section className="hero">
        <h1>Find a job that fits your life</h1>
        <p>Browse openings from startups and established companies across India — apply in one click and track your status live.</p>
      </section>

      <FilterBar filters={filters} onChange={setFilters} />

      {error && <p className="alert alert-error">{error}</p>}
      {loading ? (
        <p className="page-state">Loading jobs…</p>
      ) : data.jobs.length === 0 ? (
        <p className="page-state">No jobs match your filters. Try widening the search.</p>
      ) : (
        <>
          <p className="result-count">{data.total} job{data.total === 1 ? '' : 's'} found</p>
          <div className="job-list">
            {data.jobs.map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>
          <div className="pagination">
            <button
              className="btn btn-ghost"
              disabled={filters.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            >
              ← Prev
            </button>
            <span>
              Page {filters.page} of {data.pages}
            </span>
            <button
              className="btn btn-ghost"
              disabled={filters.page >= data.pages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            >
              Next →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
