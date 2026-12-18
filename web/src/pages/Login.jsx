import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowRight, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, UserRound } from 'lucide-react';
import './Login.css';

const demoRoles = [
  { label: 'Administrator', value: 'admin' },
  { label: 'Headteacher', value: 'headteacher' },
  { label: 'Director of Studies', value: 'director-of-studies' },
  { label: 'Head of Department', value: 'hod' },
  { label: 'Finance Manager', value: 'bursar' },
  { label: 'Teacher', value: 'teacher' },
  { label: 'Student', value: 'student' },
  { label: 'Parent', value: 'parent' },
];

export default function Login() {
  const { login, demoLogin, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });

  const handleChange = (event) => {
    setFormData({ ...formData, [event.target.name]: event.target.value });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        await register(formData.name, formData.email, formData.password, 'super-admin');
      } else {
        await login(formData.email, formData.password);
      }
    } catch (authError) {
      setError(authError.message || 'Authentication failed. Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role) => {
    setError('');
    setLoading(true);

    try {
      await demoLogin(role);
    } catch (authError) {
      setError(authError.message || 'Demo access is unavailable right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setError('');
    setIsRegister((current) => !current);
  };

  return (
    <main className="login-page">
      <section className="login-shell" aria-label="Ndugu Academy account access">
        <div className="login-form-panel">
          <a className="login-brand" href="/" aria-label="Ndugu Academy home">
            <span className="login-brand-mark"><GraduationCap size={23} strokeWidth={2.2} /></span>
            <span>Ndugu <strong>Academy</strong></span>
          </a>

          <div className="login-content">
            <p className="login-eyebrow">SCHOOL MANAGEMENT PORTAL</p>
            <h1>{isRegister ? 'Set up the first administrator' : 'Welcome back'}</h1>
            <p className="login-intro">
              {isRegister
                ? 'This one-time setup creates the school’s initial administrator account.'
                : 'Sign in to continue to your school workspace.'}
            </p>

            {error && <div className="login-error" role="alert">{error}</div>}

            <form className="login-form" onSubmit={handleSubmit}>
              {isRegister && (
                <div className="login-field">
                  <label htmlFor="login-name">Full name</label>
                  <div className="login-input-wrap">
                    <UserRound size={18} aria-hidden="true" />
                    <input
                      id="login-name"
                      type="text"
                      name="name"
                      autoComplete="name"
                      required
                      placeholder="e.g. Amina Nambasa"
                      value={formData.name}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              )}

              <div className="login-field">
                <label htmlFor="login-email">Email address</label>
                <div className="login-input-wrap">
                  <Mail size={18} aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    placeholder="name@school.ug"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="login-field">
                <label htmlFor="login-password">Password</label>
                <div className="login-input-wrap">
                  <LockKeyhole size={18} aria-hidden="true" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    required
                    minLength={isRegister ? 12 : undefined}
                    placeholder={isRegister ? 'At least 12 characters' : 'Enter your password'}
                    value={formData.password}
                    onChange={handleChange}
                  />
                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button className="login-submit" type="submit" disabled={loading}>
                <span>{loading ? 'Please wait…' : isRegister ? 'Create initial administrator' : 'Sign in'}</span>
                {!loading && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </form>

            <div className="login-secondary">
              <span>{isRegister ? 'Already have an administrator account?' : 'Setting up the school for the first time?'}</span>
              <button type="button" onClick={toggleMode} disabled={loading}>
                {isRegister ? 'Sign in instead' : 'Register the first administrator'}
              </button>
            </div>

            {!isRegister && (
              <details className="demo-access">
                <summary>Explore demo access <span>Choose a role to preview its portal</span></summary>
                <div className="demo-role-grid">
                  {demoRoles.map((role) => (
                    <button
                      key={role.value}
                      type="button"
                      onClick={() => handleDemoLogin(role.value)}
                      disabled={loading}
                    >
                      {role.label}
                    </button>
                  ))}
                </div>
              </details>
            )}
          </div>

          <p className="login-footer">Ndugu Academy <span aria-hidden="true">·</span> Uganda</p>
        </div>

        <aside className="login-visual" aria-label="Students learning in class">
          <img
            src="https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1400&q=85"
            alt="Students learning together in a classroom"
          />
          <div className="visual-shade" />
          <div className="visual-copy">
            <span className="visual-kicker">LEARNING · PEOPLE · PROGRESS</span>
            <h2>Every part of school life, moving together.</h2>
            <p>One workspace for the people who help every learner thrive.</p>
          </div>
          <div className="visual-caption"><span /> Built for the rhythm of Ugandan schools</div>
        </aside>
      </section>
    </main>
  );
}