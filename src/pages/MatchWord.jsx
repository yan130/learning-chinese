import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import wordsTxtUrl from '../data/word.txt';
import './MatchWord.css';

const WORDS_PER_ROUND = 5;
const CHARS_PER_WORD = 2;
const TIMER_SECONDS = 60;

/* ── Helpers ────────────────────────────────────────────────────── */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Build the 10 character tiles for a round.
 * - First-position characters (charPos === 0) are placed in row 1 (slots row1-0..4),
 *   shuffled within that row.
 * - Second-position characters (charPos === 1) are placed in row 2 (slots row2-0..4),
 *   shuffled within that row.
 */
function buildChars(words) {
  const firsts = [];
  const seconds = [];
  words.forEach((word, wIdx) => {
    Array.from(word).forEach((ch, cIdx) => {
      const obj = { char: ch, fromWord: wIdx, charPos: cIdx };
      if (cIdx === 0) firsts.push(obj);
      else seconds.push(obj);
    });
  });
  const sf = shuffle(firsts).map((c, i) => ({
    ...c,
    id: `f${i}`,
    originalSlot: `row1-${i}`,
  }));
  const ss = shuffle(seconds).map((c, i) => ({
    ...c,
    id: `s${i}`,
    originalSlot: `row2-${i}`,
  }));
  return [...sf, ...ss];
}

/* ── Confetti ───────────────────────────────────────────────────── */
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        duration: 2.2 + Math.random() * 2,
        color: [
          '#FF4D4D',
          '#FFD93D',
          '#6BCB77',
          '#4D96FF',
          '#FF8C42',
          '#FF6B9D',
          '#A78BFA',
          '#34D399',
        ][i % 8],
        size: 8 + Math.random() * 8,
        rotate: Math.random() * 360,
        drift: -40 + Math.random() * 80,
      })),
    []
  );
  return (
    <div className="confetti">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            background: p.color,
            width: p.size,
            height: p.size,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            ['--drift']: `${p.drift}px`,
            ['--rot']: `${p.rotate}deg`,
          }}
        />
      ))}
    </div>
  );
}

/* ── Background bubbles ─────────────────────────────────────────── */
const BUBBLES = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  size: 60 + i * 15,
  left: 10 + i * 11,
  color: [
    '#FF4D4D',
    '#FFD93D',
    '#6BCB77',
    '#4D96FF',
    '#FF8C42',
    '#FF6B9D',
    '#A78BFA',
    '#34D399',
  ][i],
  delay: i * 1.2,
  duration: 9 + i,
}));

/* ── Main component ─────────────────────────────────────────────── */
export default function MatchWord() {
  const navigate = useNavigate();

  const [allWords, setAllWords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [round, setRound] = useState([]); // ['电脑','朋友',...]
  const [chars, setChars] = useState([]); // 10 char tiles
  const [placement, setPlacement] = useState({}); // charId -> slotId

  const [dragging, setDragging] = useState(null);
  const [pointerPos, setPointerPos] = useState({ x: 0, y: 0 });
  const [hoverSlot, setHoverSlot] = useState(null);

  const [result, setResult] = useState(null); // null | 'win' | 'lose'
  const [timerKey, setTimerKey] = useState(0); // bumps to restart the timer animation

  const slotRefs = useRef({}); // slotId -> DOM element

  /* ── Load word.txt ─────────────────────────────────────────── */
  useEffect(() => {
    fetch(wordsTxtUrl)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      })
      .then((text) => {
        const list = text
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter((s) => Array.from(s).length === CHARS_PER_WORD);
        setAllWords(list);
        setLoading(false);
      })
      .catch((err) => {
        setLoadError(err.message);
        setLoading(false);
      });
  }, []);

  /* ── Round management ──────────────────────────────────────── */
  const startRound = useCallback(() => {
    if (allWords.length < WORDS_PER_ROUND) return;
    const picked = shuffle(allWords).slice(0, WORDS_PER_ROUND);
    const newChars = buildChars(picked);
    const place = {};
    newChars.forEach((c) => {
      place[c.id] = c.originalSlot;
    });
    setRound(picked);
    setChars(newChars);
    setPlacement(place);
    setResult(null);
    setTimerKey((k) => k + 1);
  }, [allWords]);

  const resetSameRound = useCallback(() => {
    const place = {};
    chars.forEach((c) => {
      place[c.id] = c.originalSlot;
    });
    setPlacement(place);
    setResult(null);
    setTimerKey((k) => k + 1);
  }, [chars]);

  // Auto-start a round when words finish loading.
  useEffect(() => {
    if (!loading && allWords.length >= WORDS_PER_ROUND && chars.length === 0) {
      startRound();
    }
  }, [loading, allWords, chars.length, startRound]);

  /* ── Drag handlers (pointer events: mouse + touch) ─────────── */
  const onTilePointerDown = (e, charId) => {
    if (result) return;
    e.preventDefault();
    const tile = e.currentTarget;
    const rect = tile.getBoundingClientRect();
    const px = e.clientX;
    const py = e.clientY;
    setDragging({
      charId,
      offsetX: px - rect.left,
      offsetY: py - rect.top,
      w: rect.width,
      h: rect.height,
    });
    setPointerPos({ x: px, y: py });
    try {
      tile.setPointerCapture(e.pointerId);
    } catch (_) {}
  };

  const findSlotAt = useCallback((x, y) => {
    for (const [slotId, el] of Object.entries(slotRefs.current)) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        return slotId;
      }
    }
    return null;
  }, []);

  useEffect(() => {
    if (!dragging) return;

    const onMove = (e) => {
      const x = e.clientX;
      const y = e.clientY;
      setPointerPos({ x, y });
      const slot = findSlotAt(x, y);
      if (slot && slot.startsWith('box-')) {
        const occupied = Object.entries(placement).some(
          ([cid, sid]) => sid === slot && cid !== dragging.charId
        );
        setHoverSlot(occupied ? null : slot);
      } else {
        setHoverSlot(null);
      }
    };

    const onUp = (e) => {
      const x = e.clientX;
      const y = e.clientY;
      const slot = findSlotAt(x, y);
      const dragChar = chars.find((c) => c.id === dragging.charId);

      let nextSlotId;
      if (slot && slot.startsWith('box-')) {
        const occupied = Object.entries(placement).some(
          ([cid, sid]) => sid === slot && cid !== dragging.charId
        );
        nextSlotId = occupied ? dragChar.originalSlot : slot;
      } else {
        // Anywhere else → return to original pool slot.
        nextSlotId = dragChar.originalSlot;
      }

      setPlacement((prev) => ({ ...prev, [dragging.charId]: nextSlotId }));
      setDragging(null);
      setHoverSlot(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragging, placement, chars, findSlotAt]);

  /* ── Completion check ──────────────────────────────────────── */
  useEffect(() => {
    if (chars.length === 0 || result) return;
    const allInBoxes = chars.every(
      (c) => placement[c.id] && placement[c.id].startsWith('box-')
    );
    if (!allInBoxes) return;

    let allCorrect = true;
    for (let bi = 0; bi < WORDS_PER_ROUND; bi++) {
      const s0 = chars.find((c) => placement[c.id] === `box-${bi}-0`);
      const s1 = chars.find((c) => placement[c.id] === `box-${bi}-1`);
      if (!s0 || !s1) {
        allCorrect = false;
        break;
      }
      const formed = s0.char + s1.char;
      if (!round.includes(formed)) {
        allCorrect = false;
        break;
      }
    }
    const t = setTimeout(() => setResult(allCorrect ? 'win' : 'lose'), 250);
    return () => clearTimeout(t);
  }, [placement, chars, round, result]);

  /* ── Enter-key advances after a result ─────────────────────── */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Enter') return;
      if (result === 'win') startRound();
      else if (result === 'lose') resetSameRound();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, startRound, resetSameRound]);

  /* ── Render helpers ────────────────────────────────────────── */
  const charBySlot = useMemo(() => {
    const m = {};
    Object.entries(placement).forEach(([cid, sid]) => {
      m[sid] = chars.find((c) => c.id === cid);
    });
    return m;
  }, [placement, chars]);

  const registerSlot = (id) => (el) => {
    if (el) slotRefs.current[id] = el;
    else delete slotRefs.current[id];
  };

  const renderTile = (charObj, isInBox) => {
    if (!charObj) return null;
    const isDragging = dragging && dragging.charId === charObj.id;
    return (
      <div
        className={`char-tile ${isInBox ? 'in-box' : 'in-pool'} ${
          isDragging ? 'dragging' : ''
        }`}
        onPointerDown={(e) => onTilePointerDown(e, charObj.id)}
        style={isDragging ? { visibility: 'hidden' } : undefined}
      >
        {charObj.char}
      </div>
    );
  };

  /* ── Empty / loading / no-words states ─────────────────────── */
  let stateBanner = null;
  if (loading) {
    stateBanner = (
      <div className="match-empty">
        <span className="match-empty-emoji">⏳</span>
        <h3>加载中…</h3>
      </div>
    );
  } else if (loadError) {
    stateBanner = (
      <div className="match-empty">
        <span className="match-empty-emoji">⚠️</span>
        <h3>加载失败</h3>
        <p>{loadError}</p>
      </div>
    );
  } else if (allWords.length < WORDS_PER_ROUND) {
    stateBanner = (
      <div className="match-empty">
        <span className="match-empty-emoji">📝</span>
        <h3>请添加词语！</h3>
        <p>
          请打开 <code>src/data/word.txt</code>，每行写一个两字词语，至少需要{' '}
          <strong>{WORDS_PER_ROUND}</strong> 个。当前：
          <strong>{allWords.length}</strong> 个。
        </p>
      </div>
    );
  }

  /* ── Render ────────────────────────────────────────────────── */
  return (
    <div className="match-root">
      {/* Background */}
      <div className="bubbles">
        {BUBBLES.map((b) => (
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
            }}
          />
        ))}
      </div>

      {/* Header */}
      <div className="match-header">
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/')}
          className="back-button"
          size="large"
        >
          返回首页
        </Button>
        {!stateBanner && (
          <Button
            icon={<ReloadOutlined />}
            onClick={startRound}
            className="back-button"
            size="large"
          >
            新一轮
          </Button>
        )}
      </div>

      <div className="match-title-row">
        <h2 className="match-title">汉字配对 🀄</h2>
        <p className="match-subtitle">把汉字拖到方框里，组成正确的词语！</p>
      </div>

      {stateBanner}

      {!stateBanner && (
        <div className="match-arena">
          {/* Pool — Row 1: first characters */}
          <div className="pool-row pool-row-first">
            {Array.from({ length: WORDS_PER_ROUND }, (_, i) => {
              const slotId = `row1-${i}`;
              const occupant = charBySlot[slotId];
              return (
                <div key={slotId} className="pool-pair">
                  <div
                    ref={registerSlot(slotId)}
                    className={`pool-slot ${occupant ? 'filled' : 'empty'}`}
                  >
                    {renderTile(occupant, false)}
                  </div>
                  <div className="pool-slot pool-slot-twin" aria-hidden="true" />
                </div>
              );
            })}
          </div>

          {/* Pool — Row 2: second characters */}
          <div className="pool-row pool-row-second">
            {Array.from({ length: WORDS_PER_ROUND }, (_, i) => {
              const slotId = `row2-${i}`;
              const occupant = charBySlot[slotId];
              return (
                <div key={slotId} className="pool-pair">
                  <div className="pool-slot pool-slot-twin" aria-hidden="true" />
                  <div
                    ref={registerSlot(slotId)}
                    className={`pool-slot ${occupant ? 'filled' : 'empty'}`}
                  >
                    {renderTile(occupant, false)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Boxes — 5 boxes × 2 slots each */}
          <div className="boxes-row">
            {Array.from({ length: WORDS_PER_ROUND }, (_, bi) => (
              <div key={bi} className="word-box">
                {[0, 1].map((si) => {
                  const slotId = `box-${bi}-${si}`;
                  const occupant = charBySlot[slotId];
                  const isHover = hoverSlot === slotId;
                  return (
                    <div
                      key={slotId}
                      ref={registerSlot(slotId)}
                      className={`box-slot ${occupant ? 'filled' : 'empty'} ${
                        isHover ? 'hover' : ''
                      }`}
                    >
                      {renderTile(occupant, true)}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Rabbit timer (visual only — does not affect gameplay) */}
          <div className="timer-track" aria-label="计时器">
            <span className="timer-marker timer-start">🏁</span>
            <div className="timer-line" />
            <span
              key={timerKey}
              className="timer-runner"
              style={{ animationDuration: `${TIMER_SECONDS}s` }}
            >
              <span className="timer-runner-inner">🐇</span>
            </span>
            <span className="timer-marker timer-end">🥕</span>
          </div>
        </div>
      )}

      {/* Floating ghost while dragging */}
      {dragging &&
        (() => {
          const c = chars.find((c) => c.id === dragging.charId);
          if (!c) return null;
          return (
            <div
              className="char-tile drag-ghost"
              style={{
                width: dragging.w,
                height: dragging.h,
                left: pointerPos.x - dragging.offsetX,
                top: pointerPos.y - dragging.offsetY,
              }}
            >
              {c.char}
            </div>
          );
        })()}

      {/* Win / lose overlays */}
      {result === 'win' && (
        <>
          <Confetti />
          <div className="result-overlay">
            <div className="result-card win-card">
              <span className="result-emoji">🎉</span>
              <h2 className="result-title">太棒了！</h2>
              <p className="result-hint">按回车进入下一轮</p>
              <Button
                type="primary"
                size="large"
                onClick={startRound}
                className="result-button"
              >
                下一轮 →
              </Button>
            </div>
          </div>
        </>
      )}

      {result === 'lose' && (
        <div className="result-overlay">
          <div className="result-card lose-card">
            <span className="result-emoji sad-bounce">😢</span>
            <h2 className="result-title">哎呀，再试一次！</h2>
            <p className="result-hint">按回车重新开始</p>
            <Button
              size="large"
              onClick={resetSameRound}
              className="result-button"
              icon={<ReloadOutlined />}
            >
              重新开始
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
