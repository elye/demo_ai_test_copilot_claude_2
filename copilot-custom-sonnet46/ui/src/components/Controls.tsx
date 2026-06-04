import React from 'react';
import { STRATEGY_NAMES, StrategyName } from '../engine-shim.js';
import { GameStatus } from '../hooks/useGameController.js';

interface Props {
  blackStrategy: StrategyName;
  redStrategy: StrategyName;
  status: GameStatus;
  onBlackChange: (s: StrategyName) => void;
  onRedChange: (s: StrategyName) => void;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
}

export function Controls({ blackStrategy, redStrategy, status, onBlackChange, onRedChange, onPlay, onPause, onReset }: Props) {
  return (
    <div style={styles.container}>
      <div style={styles.row}>
        <label style={styles.label}>⬛ Black (goes first)</label>
        <select
          value={blackStrategy}
          onChange={e => onBlackChange(e.target.value as StrategyName)}
          style={styles.select}
        >
          {STRATEGY_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

      <div style={styles.row}>
        <label style={styles.label}>🔴 Red</label>
        <select
          value={redStrategy}
          onChange={e => onRedChange(e.target.value as StrategyName)}
          style={styles.select}
        >
          {STRATEGY_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>

      <div style={styles.buttons}>
        {(status === 'idle' || status === 'paused') && (
          <button style={{ ...styles.btn, ...styles.playBtn }} onClick={onPlay}>▶ Play</button>
        )}
        {status === 'playing' && (
          <button style={{ ...styles.btn, ...styles.pauseBtn }} onClick={onPause}>⏸ Pause</button>
        )}
        <button style={{ ...styles.btn, ...styles.resetBtn }} onClick={onReset}>↺ Reset</button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    padding: '20px 24px',
    background: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    minWidth: 220,
  },
  row: {
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  label: {
    fontSize: 13,
    color: '#aaa',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  select: {
    background: '#2a2a3e',
    color: '#eee',
    border: '1px solid #444',
    borderRadius: 6,
    padding: '6px 10px',
    fontSize: 14,
    cursor: 'pointer',
  },
  buttons: {
    display: 'flex',
    gap: 10,
    marginTop: 8,
  },
  btn: {
    flex: 1,
    padding: '8px 0',
    border: 'none',
    borderRadius: 8,
    fontWeight: 700,
    fontSize: 14,
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  playBtn: { background: '#4ade80', color: '#111' },
  pauseBtn: { background: '#facc15', color: '#111' },
  resetBtn: { background: '#f87171', color: '#111' },
};
