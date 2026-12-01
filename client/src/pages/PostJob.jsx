import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { jobsApi } from '../api';
import { useAuth } from '../context/AuthContext';

const EMPTY = {
  title: '',
  company: '',
  companyAbout: '',
  companyWebsite: '',
  description: '',
  requirements: '',
  location: '',
  type: 'Full-time',
  workMode: 'On-site',
  salary: '',
  skills: '',
};

export default function PostJob() {
  const { id } = useParams();
  const editing = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ ...EMPTY, company: user?.company || '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    jobsApi
      .detail(id)
      .then((job) => {
        setForm({
          title: job.title || '',
          company: job.company || '',
          companyAbout: job.companyAbout || '',
          companyWebsite: job.companyWebsite || '',
          description: job.description || '',
          requirements: job.requirements || '',
          location: job.location || '',
          type: job.type || 'Full-time',
          workMode: job.workMode || 'On-site',
          salary: job.salary || '',
          skills: (job.skills || []).join(', '),
        });
      })
      .catch((err) => setError(err.message));
  }, [id, editing]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const payload = {
      ...form,
      skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean),
    };
    try {
      if (editing) await jobsApi.update(id, payload);
      else await jobsApi.create(payload);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <form className="card form-card" onSubmit={submit}>
        <h1>{editing ? 'Edit job' : 'Post a new job'}</h1>
        <label>
          Job title *
          <input required value={form.title} onChange={set('title')} placeholder="e.g. Frontend Developer (React)" />
        </label>
        <label>
          Company *
          <input required value={form.company} onChange={set('company')} placeholder="Company name" />
        </label>
        <div className="form-grid">
          <label>
            Location *
            <input required value={form.location} onChange={set('location')} placeholder="e.g. Bengaluru or Remote" />
          </label>
          <label>
            Salary
            <input value={form.salary} onChange={set('salary')} placeholder="e.g. ₹12–18 LPA" />
          </label>
          <label>
            Job type
            <select value={form.type} onChange={set('type')}>
              <option>Full-time</option>
              <option>Part-time</option>
              <option>Contract</option>
              <option>Internship</option>
            </select>
          </label>
          <label>
            Work mode
            <select value={form.workMode} onChange={set('workMode')}>
              <option>On-site</option>
              <option>Remote</option>
              <option>Hybrid</option>
            </select>
          </label>
        </div>
        <label>
          Skills (comma separated)
          <input value={form.skills} onChange={set('skills')} placeholder="React, JavaScript, CSS" />
        </label>
        <label>
          Job description *
          <textarea required rows="6" value={form.description} onChange={set('description')} placeholder="What will this person do?" />
        </label>
        <label>
          Requirements
          <textarea rows="4" value={form.requirements} onChange={set('requirements')} placeholder="Experience, must-have skills…" />
        </label>
        <label>
          About the company
          <textarea rows="3" value={form.companyAbout} onChange={set('companyAbout')} placeholder="Shown publicly on the job page" />
        </label>
        <label>
          Company website
          <input value={form.companyWebsite} onChange={set('companyWebsite')} placeholder="https://…" />
        </label>
        {error && <p className="alert alert-error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Publish job'}
        </button>
      </form>
    </div>
  );
}
