import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const profile = await login(form.email, form.password);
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
        <h1>Welcome back</h1>
        <label>
          Email
          <input type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" />
        </label>
        <label>
          Password
          <input type="password" required value={form.password} onChange={set('password')} placeholder="••••••••" />
        </label>
        {error && <p className="alert alert-error">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Signing in…' : 'Login'}
        </button>
        <p className="form-foot">
          New to HireHub? <Link to="/register">Create an account</Link>
        </p>
        <p className="form-foot muted">Demo accounts (after seeding): employer@hirehub.dev / candidate@hirehub.dev — password123</p>
      </form>
    </div>
  );
}
