import { Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import { useAuth } from './context/AuthContext';
import Home from './pages/Home';
import JobDetail from './pages/JobDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import PostJob from './pages/PostJob';
import EmployerDashboard from './pages/EmployerDashboard';
import MyApplications from './pages/MyApplications';
import SavedJobs from './pages/SavedJobs';

function Protected({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container page-state">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <div className="app-shell">
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/jobs/:id" element={<JobDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/post-job"
            element={
              <Protected role="employer">
                <PostJob />
              </Protected>
            }
          />
          <Route
            path="/edit-job/:id"
            element={
              <Protected role="employer">
                <PostJob />
              </Protected>
            }
          />
          <Route
            path="/dashboard"
            element={
              <Protected role="employer">
                <EmployerDashboard />
              </Protected>
            }
          />
          <Route
            path="/my-applications"
            element={
              <Protected role="candidate">
                <MyApplications />
              </Protected>
            }
          />
          <Route
            path="/saved"
            element={
              <Protected role="candidate">
                <SavedJobs />
              </Protected>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="site-footer">
        <div className="container">
          <p>HireHub — built with the MERN stack. Candidates find jobs, employers find people.</p>
        </div>
      </footer>
    </div>
  );
}
