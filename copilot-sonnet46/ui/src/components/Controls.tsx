import React from 'react';
import './Controls.css';

interface Props {
  isPlaying: boolean;
  onPlay: () => void;
  onPause: () => void;
  onReset: () => void;
  onStep: () => void;
  speed: number;
  onSpeedChange: (v: number) => void;
  hasWinner: boolean;
}

export default function Controls({ isPlaying, onPlay, onPause, onReset, onStep, speed, onSpeedChange, hasWinner }: Props) {
  return (
    <div className="controls">
      <div className="btn-row">
        {!isPlaying
          ? <button className="btn play" onClick={onPlay} disabled={hasWinner}>▶ Play</button>
          : <button className="btn pause" onClick={onPause}>⏸ Pause</button>
        }
        <button className="btn step" onClick={onStep} disabled={isPlaying || hasWinner}>⏭ Step</button>
      </div>
      <button className="btn reset" onClick={onReset}>↺ Reset</button>
      <div className="speed-control">
        <label>Speed: {speed}ms</label>
        <input
          type="range" min={100} max={2000} step={100}
          value={speed} onChange={e => onSpeedChange(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
