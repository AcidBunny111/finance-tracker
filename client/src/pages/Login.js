import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Left side - purple banner */}
      <div className="auth-left">
        <div className="auth-left-content">
          <div className="auth-brand">
            <div className="auth-brand-icon">💜</div>
            <span className="auth-brand-name">FinTrack</span>
          </div>
          <h2>Take Control of Your Finances</h2>
          <p>Track income, manage expenses, and get AI-powered insights — all in one place.</p>
          <div className="auth-features">
            <div className="auth-feature"><span className="auth-feature-icon">📊</span> Visual charts & analytics</div>
            <div className="auth-feature"><span className="auth-feature-icon">🤖</span> AI spending insights</div>
            <div className="auth-feature"><span className="auth-feature-icon">🔒</span> Secure JWT authentication</div>
          </div>
        </div>
      </div>

      {/* Right side - form */}
      <div className="auth-right">
        <div className="auth-form-box">
          <h1>Welcome back 👋</h1>
          <p className="auth-subtitle">Sign in to your FinTrack account</p>

          {error && <div className="error-msg">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input type="email" className="form-input" placeholder="you@example.com"
                value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input type="password" className="form-input" placeholder="••••••••"
                value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>

          <div className="auth-footer">
            Don't have an account? <Link to="/register">Create one free</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
