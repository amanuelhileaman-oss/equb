import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, Phone } from 'lucide-react';
import { api } from '../services/api';
import { SocialMediaIconBadge } from './SocialMediaIcon';
import './LandingView.css';

function DigitalEqubLogoMark() {
  return (
    <svg width="40" height="36" viewBox="0 0 48 44" fill="none" aria-hidden="true">
      {/* Smartphone peeking from woven Mesob basket */}
      <rect x="23" y="4" width="12" height="19" rx="2.5" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.5" />
      <rect x="25" y="7" width="8" height="11" rx="1" fill="#e2e8f0" />
      {/* Open woven Mesob lid */}
      <path d="M8 18 L22 6 L29 13 L13 21 Z" fill="#10b981" stroke="#116236" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 15 L23 9" stroke="#fbbf24" strokeWidth="1.4" strokeLinecap="round" />
      {/* Woven basket body */}
      <path d="M9 21 H37 L33 36 C32.5 38.5 30 40 27 40 H19 C16 40 13.5 38.5 13 36 Z" fill="#22c55e" stroke="#116236" strokeWidth="1.6" />
      <path d="M11 26 H35 M12 31 H34" stroke="#ffffff" strokeWidth="1.4" strokeOpacity="0.85" />
      <path d="M13 36 H33" stroke="#f59e0b" strokeWidth="2" />
    </svg>
  );
}

function FooterQrGraphic() {
  return (
    <svg width="58" height="58" viewBox="0 0 29 29" fill="#0f172a" aria-hidden="true">
      <rect width="29" height="29" fill="#ffffff" />
      <path d="M1 1h7v7H1zM2 2v5h5V2zM3 3h3v3H3z" />
      <path d="M21 1h7v7h-7zM22 2v5h5V2zM23 3h3v3h-3z" />
      <path d="M1 21h7v7H1zM2 22v5h5v-5zM3 23h3v3H3z" />
      <path d="M10 2h2v2h-2zM14 1h2v3h-2zM17 3h2v2h-2zM10 6h3v2h-3zM15 6h4v2h-4zM2 10h2v3H2zM6 10h2v2H6zM10 10h4v3h-4zM16 10h2v4h-2zM20 10h3v2h-3zM25 10h3v3h-3zM1 15h3v2H1zM6 14h3v3H6zM12 15h3v2h-3zM17 16h4v2h-4zM23 14h2v3h-2zM26 15h2v2h-2zM10 19h2v3h-2zM14 19h3v2h-3zM19 20h2v2h-2zM23 19h5v2h-5zM10 24h3v4h-3zM15 23h2v3h-2zM19 24h3v4h-3zM24 23h4v5h-4z" />
    </svg>
  );
}

export function LandingView({ onGetStarted }) {
  const [isExiting, setIsExiting] = useState(false);
  const [socialLinks, setSocialLinks] = useState([]);
  const timerRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    api.getPublicSocialMedia()
      .then((data) => {
        if (mounted && Array.isArray(data)) {
          setSocialLinks(data);
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleGetStartedClick = () => {
    if (isExiting) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onGetStarted();
      return;
    }
    setIsExiting(true);
    timerRef.current = setTimeout(() => {
      onGetStarted();
    }, 760);
  };

  return (
    <div className={`equb-landing${isExiting ? ' equb-landing--exiting' : ''}`}>
      <div className="equb-landing-veil" aria-hidden="true" />
      {/* Subtle topographic curve lines */}
      <svg className="equb-landing-waves" viewBox="0 0 1200 900" preserveAspectRatio="none" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
          <path
            key={idx}
            d={`M ${420 - idx * 45} -20 C ${620 - idx * 20} ${120 + idx * 14}, ${880 + idx * 18} ${90 + idx * 22}, 1240 ${220 + idx * 28}`}
            fill="none"
            stroke="rgba(17, 98, 54, 0.06)"
            strokeWidth="1.5"
          />
        ))}
      </svg>

      {/* Large translucent watermark text */}
      <div className="equb-landing-watermark" aria-hidden="true">
        ቀላል ነው!
      </div>

      {/* Header */}
      <header className="equb-landing-header">
        <div className="equb-logo-pill">
          <DigitalEqubLogoMark />
          <div className="equb-logo-wordmark">
            <span className="equb-logo-digital">DIGITAL</span>
            <span className="equb-logo-am">ዕቁብ</span>
          </div>
        </div>

        <div className="equb-header-tagline">
          ልዩነታችን ዋስትናችን ነው !
        </div>
      </header>

      {/* Hero Section (no sleeping character, no 4 user cards) */}
      <main className="equb-landing-main">
        <h1 className="equb-hero-title">
          በዲጂታል ዕቁብ
          <br />
          ቀላል ነው!
        </h1>

        <p className="equb-hero-subtitle">
          Digital Equb Ethiopia — Save together, track every contribution transparently, and manage payouts with ease.
        </p>

        <div className="equb-cta-wrap">
          <button
            type="button"
            className="equb-get-started-btn"
            onClick={handleGetStartedClick}
            disabled={isExiting}
          >
            <span>{isExiting ? 'Opening Sign In...' : 'Get Started'}</span>
            <ArrowRight size={20} />
          </button>
        </div>

        <div className="equb-echo-tagline">
          <span className="equb-echo-ghost" aria-hidden="true">ዘሬውን ዕቁብ ይጀምሩ !</span>
          <span className="equb-echo-solid">ዘሬውን ዕቁብ ይጀምሩ !</span>
        </div>
      </main>

      {/* Footer Band */}
      <footer className="equb-landing-footer">
        <div className="equb-footer-left">
          <div className="equb-footer-slogan">ልዩነታችን ዋስትናችን ነው !</div>
          <div className="equb-footer-hotline">
            <span className="equb-hotline-number">
              <Phone size={20} strokeWidth={2.5} />
              <span>6091</span>
            </span>
            <div className="equb-start-badge">
              START<br />EQUB<br />TODAY
            </div>
          </div>
        </div>

        <div className="equb-social-row" aria-label="Social channels">
          {socialLinks.map((item) => (
            <a
              key={item.id}
              href={item.resolved_url}
              target="_blank"
              rel="noopener noreferrer"
              className="equb-social-link"
              title={`Chat with Super Admin on ${item.name}`}
              aria-label={`Chat with Super Admin on ${item.name}`}
            >
              <SocialMediaIconBadge
                platform={item.platform}
                brandColor={item.brand_color}
                iconKey={item.icon_key}
                iconImage={item.icon_image}
                size={34}
                withBorder
              />
            </a>
          ))}
        </div>

        <div className="equb-footer-right">
          <div className="equb-qr-box">
            <FooterQrGraphic />
          </div>
          <div className="equb-store-stack">
            <div className="equb-store-pill">
              <span style={{ fontSize: '0.95rem', lineHeight: 1 }}>&#9654;</span>
              <div>
                <span className="equb-store-sub">GET IT ON</span>
                <span className="equb-store-title">Google Play</span>
              </div>
            </div>
            <div className="equb-store-pill">
              <span style={{ fontSize: '1rem', lineHeight: 1 }}>&#63743;</span>
              <div>
                <span className="equb-store-sub">Download on the</span>
                <span className="equb-store-title">App Store</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
