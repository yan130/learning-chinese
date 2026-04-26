import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'antd';
import './LandingPage.css';

const EMOJIS = ['🐼', '🐉', '🏮', '🌸', '🥢', '🎋', '🌙', '⭐', '🎑', '🦅'];

const BUBBLES = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  size: 40 + Math.random() * 80,
  left: Math.random() * 100,
  delay: Math.random() * 8,
  duration: 8 + Math.random() * 8,
  color: ['#FF4D4D', '#FFD93D', '#6BCB77', '#4D96FF', '#FF8C42', '#FF6B9D'][i % 6],
}));

export default function LandingPage() {
  const navigate = useNavigate();
  const [floatingEmojis, setFloatingEmojis] = useState([]);

  useEffect(() => {
    const picks = EMOJIS.sort(() => 0.5 - Math.random()).slice(0, 6);
    setFloatingEmojis(picks.map((e, i) => ({
      emoji: e,
      style: {
        top: `${10 + Math.random() * 75}%`,
        left: `${5 + Math.random() * 85}%`,
        fontSize: `${1.8 + Math.random() * 1.6}rem`,
        animationDelay: `${i * 0.4}s`,
        animationDuration: `${2.5 + Math.random() * 1.5}s`,
      },
    })));
  }, []);

  return (
    <div className="landing-root">
      {/* Animated background bubbles */}
      <div className="bubbles">
        {BUBBLES.map(b => (
          <div
            key={b.id}
            className="bubble"
            style={{
              width: b.size,
              height: b.size,
              left: `${b.left}%`,
              background: b.color,
              animationDelay: `${b.delay}s`,
              animationDuration: `${b.duration}s`,
              bottom: '-100px',
            }}
          />
        ))}
      </div>

      {/* Floating emojis */}
      <div className="floating-emojis" aria-hidden>
        {floatingEmojis.map((fe, i) => (
          <span key={i} className="float-emoji" style={fe.style}>
            {fe.emoji}
          </span>
        ))}
      </div>

      {/* Main card */}
      <div className="landing-card">
        <div className="title-block">
          <div className="chinese-title">学中文</div>
          <div className="subtitle">Learn Chinese</div>
        </div>

        <div className="question-block">
          <span className="question-mark">？</span>
          <h1 className="ready-text">Ready<span className="ready-dot">?</span></h1>
        </div>

        <Button
          type="primary"
          className="go-button"
          size="large"
          onClick={() => navigate('/match-word')}
        >
          GO 🚀
        </Button>

        <p className="tagline">Fun • Games • Chinese Words ✨</p>
      </div>
    </div>
  );
}
