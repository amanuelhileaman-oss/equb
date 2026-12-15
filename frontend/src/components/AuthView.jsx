import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { HeaderControls } from './HeaderControls';
import { ToastNotification } from './ToastNotification';
import {
  Layers,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  Users,
  LogIn,
  X,
} from 'lucide-react';
import './AuthView.css';

export function AuthView({ onBack }) {
  const { login } = useAuth();
  const { t } = useLanguage();

  const [showSignInCard, setShowSignInCard] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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
    <div className={`equb-auth-viewport equb-auth-stage${isExitingToHome ? ' equb-auth-stage--exiting' : ''}`}>
      {/* Ambient architectural grid & floating orbs */}
      <div className="equb-auth-grid" aria-hidden="true" />
      <div className="equb-auth-orb equb-auth-orb--emerald" aria-hidden="true" />
      <div className="equb-auth-orb equb-auth-orb--gold" aria-hidden="true" />
      <div className="equb-auth-orb equb-auth-orb--teal" aria-hidden="true" />

      {/* Top Navigation Bar: Digital Equb Ethiopia on top-left, Sign In (left of Theme) + HeaderControls on top-right */}
      <header className="equb-auth-navbar">
        <button
          type="button"
          className="equb-auth-nav-brand"
          onClick={() => setShowSignInCard(false)}
          title={t('brandName')}
        >
          <span className="equb-auth-nav-logo">
            <Layers size={21} color="#ffffff" />
          </span>
          <span className="equb-auth-nav-brand-text">
            <span className="equb-auth-nav-title">{t('brandName')}</span>
            <span className="equb-auth-nav-sub">Portal</span>
          </span>
        </button>

        <div className="equb-auth-nav-right">
          {!showSignInCard && (
            <>
              <button
                type="button"
                className="equb-auth-nav-signin"
                onClick={() => setShowSignInCard(true)}
              >
                <LogIn size={15} className="equb-auth-nav-signin-icon" />
                <span>{t('login')}</span>
                <ArrowRight size={13} className="equb-auth-nav-signin-arrow" />
              </button>
              <span className="equb-auth-nav-divider" aria-hidden="true" />
            </>
          )}
          <HeaderControls />
        </div>
      </header>

      {/* Center Stage: Showcase view by default; Sign In card opens when top-right Sign In is clicked */}
      <main className="equb-auth-center">
        {!showSignInCard ? (
          <section className="equb-showcase" aria-label="Digital Equb Overview">
            <div className="equb-showcase-badge">
              <span className="equb-auth-live-dot" aria-hidden="true" />
              <ShieldCheck size={14} />
              <span>Ethiopia&apos;s Trusted Digital Equb Platform</span>
            </div>

            <h1 className="equb-showcase-title">
              Save Together with{' '}
              <span className="equb-showcase-gradient-text">Transparency &amp; Speed</span>
            </h1>

            <p className="equb-showcase-desc">
              Manage rotating savings groups, verify every contribution, run fair digital lottery draws, and coordinate payouts across members, treasurers, and organizers.
            </p>

            <div className="equb-showcase-grid">
              <div className="equb-showcase-card">
                <div className="equb-showcase-icon equb-showcase-icon--green">
                  <ShieldCheck size={22} />
                </div>
                <h3 className="equb-showcase-card-title">Verified Ledger</h3>
                <p className="equb-showcase-card-text">
                  Immutable contribution records, digital payment integration, and instant audit trails.
                </p>
              </div>

              <div className="equb-showcase-card">
                <div className="equb-showcase-icon equb-showcase-icon--gold">
                  <Sparkles size={22} />
                </div>
                <h3 className="equb-showcase-card-title">Fair Lottery &amp; Cycles</h3>
                <p className="equb-showcase-card-text">
                  Automated round scheduling, transparent winner draws, and timely payout tracking.
                </p>
              </div>

              <div className="equb-showcase-card">
                <div className="equb-showcase-icon equb-showcase-icon--blue">
                  <Users size={22} />
                </div>
                <h3 className="equb-showcase-card-title">Multi-Role Portals</h3>
                <p className="equb-showcase-card-text">
                  Dedicated workspaces for Super Admins, Organizers, Treasurers, and Members.
                </p>
              </div>
            </div>

            {onBack && (
              <button
                type="button"
                onClick={handleBackClick}
                disabled={isExitingToHome}
                className="equb-auth-back-btn"
              >
                <ArrowLeft size={14} className="equb-auth-back-arrow" />
                <span>Back to Welcome Page</span>
              </button>
            )}
          </section>
        ) : (
          <div className="equb-auth-card">
            <div className="equb-auth-card-accent" aria-hidden="true" />

            <button
              type="button"
              className="equb-auth-card-close"
              onClick={() => setShowSignInCard(false)}
              aria-label="Close sign in"
              title="Back to overview"
            >
              <X size={16} />
            </button>

            {/* Brand header */}
            <div className="equb-auth-brand">
              <div className="equb-auth-logo-wrap">
                <div className="equb-auth-logo-ring" aria-hidden="true" />
                <div className="equb-auth-logo-box">
                  <Layers size={30} color="#ffffff" />
                </div>
              </div>

              <div className="equb-auth-trust-pill">
                <span className="equb-auth-live-dot" aria-hidden="true" />
                <ShieldCheck size={13} />
                <span>Encrypted Equb Portal</span>
              </div>

              <h1 className="equb-auth-title">{t('brandName')}</h1>
              <p className="equb-auth-subtitle">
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
              <div className="equb-auth-field equb-auth-field--1">
                <label className="equb-auth-label" htmlFor="auth-email">{t('email')}</label>
                <div className="equb-auth-input-wrap">
                  <span className="equb-auth-input-icon" aria-hidden="true">
                    <Mail size={16} />
                  </span>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    className="equb-auth-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@digitalequb.et"
                  />
                </div>
              </div>

              <div className="equb-auth-field equb-auth-field--2">
                <label className="equb-auth-label" htmlFor="auth-password">{t('password')}</label>
                <div className="equb-auth-input-wrap">
                  <span className="equb-auth-input-icon" aria-hidden="true">
                    <Lock size={16} />
                  </span>
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    className="equb-auth-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    className="equb-auth-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="equb-auth-actions">
                <button
                  type="submit"
                  disabled={loading}
                  className="equb-auth-submit-btn"
                >
                  {loading ? (
                    <>
                      <span className="equb-auth-spinner" aria-hidden="true" />
                      <span>{t('loading')}</span>
                    </>
                  ) : (
                    <>
                      <span>{t('login')}</span>
                      <ArrowRight size={17} className="equb-auth-submit-arrow" />
                    </>
                  )}
                </button>
              </div>

              {onBack && (
                <div className="equb-auth-footer">
                  <div className="equb-auth-back-wrap">
                    <button
                      type="button"
                      onClick={handleBackClick}
                      disabled={isExitingToHome}
                      className="equb-auth-back-btn"
                    >
                      <ArrowLeft size={14} className="equb-auth-back-arrow" />
                      <span>Back to Welcome Page</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
