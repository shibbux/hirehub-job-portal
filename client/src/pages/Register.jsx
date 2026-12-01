import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'candidate', company: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const profile = await register(form);
      navigate(profile.role === 'employer' ? '/dashboard' : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container narrow">
      <form className="card form-card" onSubmit={submit}>
        <h1>Create your account</h1>
        <label>
          Full name
          <input required value={form.name} onChange={set('name')} placeholder="Your name" />
        </label>
        <label>
          Email
          <input type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" />
        </label>
        <label>
          Password
          <input type="password" required minLength={6} value={form.password} onChange={set('password')} placeholder="At least 6 characters" />
        </label>
        <label>
          I am a
          <select value={form.role} onChange={set('role')}>
            <option value="candidate">Candidate — looking for a job</option>
            <option value="employer">Employer — hiring</option>
          </select>
        </label>
        {form.role === 'employer' && (
          <label>
            Company name
            <input value={form.company} onChange={set('company')} placeholder="Your company" />
          </label>
        )}
        {error && <p className="alert alert-error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Creating account…' : 'Register'}
        </button>
        <p className="form-foot">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
}
