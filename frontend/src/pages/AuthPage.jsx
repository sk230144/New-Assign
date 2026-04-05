import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const defaultRegister = {
  name: '',
  email: '',
  password: '',
  tenantId: 'tenant-acme',
  role: 'editor',
};

export function AuthPage() {
  const { login, register, loading } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(defaultRegister);
  const [error, setError] = useState('');

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else {
        await register(form);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Authentication failed');
    }
  };

  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <p className="eyebrow">Assignment Build</p>
        <h1>Moderate, isolate, and stream videos with live tenant-aware telemetry.</h1>
        <p>
          The system supports JWT auth, multi-tenant access, RBAC, upload validation, simulated sensitivity analysis,
          and HTTP range streaming.
        </p>
      </section>

      <section className="auth-card">
        <div className="tab-row">
          <button className={mode === 'login' ? 'tab active' : 'tab'} onClick={() => setMode('login')}>
            Sign in
          </button>
          <button className={mode === 'register' ? 'tab active' : 'tab'} onClick={() => setMode('register')}>
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' ? (
            <label>
              Name
              <input value={form.name} onChange={(event) => updateField('name', event.target.value)} required />
            </label>
          ) : null}

          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={form.password}
              onChange={(event) => updateField('password', event.target.value)}
              required
            />
          </label>

          {mode === 'register' ? (
            <>
              <label>
                Tenant ID
                <input value={form.tenantId} onChange={(event) => updateField('tenantId', event.target.value)} required />
              </label>
              <label>
                Role
                <select value={form.role} onChange={(event) => updateField('role', event.target.value)}>
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
            </>
          ) : null}

          <button className="primary-button" disabled={loading}>
            {loading ? 'Working...' : mode === 'login' ? 'Enter workspace' : 'Create account'}
          </button>
          {error ? <p className="feedback error">{error}</p> : null}
          <p className="muted">Seeded admin: admin@example.com / admin123</p>
        </form>
      </section>
    </div>
  );
}
