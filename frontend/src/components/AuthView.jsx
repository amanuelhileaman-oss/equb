import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { HeaderControls } from './HeaderControls';
import { ToastNotification } from './ToastNotification';
import { Layers } from 'lucide-react';

export function AuthView({ onBack }) {
  const { login } = useAuth();
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isExitingToHome, setIsExitingToHome] = useState(false);
  const backTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (backTimerRef.current) clearTimeout(backTimerRef.current);
    };
  }, []);

  const handleBackClick = () => {
    if (!onBack || isExitingToHome) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onBack();
      return;
    }
    setIsExitingToHome(true);
    backTimerRef.current = setTimeout(() => {
      onBack();
    }, 580);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (err) {
      setError(err.message || 'Authentication failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`equb-auth-stage${isExitingToHome ? ' equb-auth-stage--exiting' : ''}`}
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        position: 'relative'
      }}
    >
      {/* Top right Theme & Language Controls */}
      <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', zIndex: 50 }}>
        <HeaderControls />
      </div>

      <div className="glass-card" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem' }}>
        {/* Brand header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{
            width: '56px',
            height: '56px',
            margin: '0 auto 1rem',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #10b981 0%, #f59e0b 50%, #ef4444 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 25px rgba(16, 185, 129, 0.4)'
          }}>
            <Layers size={32} color="#ffffff" />
          </div>
          <h1 style={{ fontSize: '1.65rem', marginBottom: '0.35rem' }}>{t('brandName')}</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
            {t('loginSubtitle')}
          </p>
        </div>

        {error && (
          <ToastNotification
            message={error}
            type="error"
            onClose={() => setError('')}
          />
        )}

        {successMsg && (
          <ToastNotification
            message={successMsg}
            type="success"
            onClose={() => setSuccessMsg('')}
          />
        )}

        <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">{t('email')}</label>
              <input
                type="email"
                required
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@digitalequb.et"
              />
            </div>

            <div className="form-group">
              <label className="form-label">{t('password')}</label>
              <input
                type="password"
                required
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '1rem', padding: '0.85rem' }}
            >
              {loading ? t('loading') : t('login')}
            </button>

            {onBack && (
              <div style={{ textAlign: 'center', marginTop: '1.15rem' }}>
                <button
                  type="button"
                  onClick={handleBackClick}
                  disabled={isExitingToHome}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-secondary)',
                    fontSize: '0.825rem',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  &larr; Back to Welcome Page
                </button>
              </div>
            )}
          </form>

      </div>
    </div>
  );
}
