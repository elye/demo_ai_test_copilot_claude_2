import React from 'react';
import { Strategy } from '../../../engine/types';
import '../styles/controls.css';

interface ControlPanelProps {
  strategy0Index: number;
  strategy1Index: number;
  onStrategy0Change: (index: number) => void;
  onStrategy1Change: (index: number) => void;
  isPlaying: boolean;
  onPlayPause: () => void;
  onReset: () => void;
  currentPlayer: number;
  gameOver: boolean;
  winner: number | null;
  strategies: (new () => Strategy)[];
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  strategy0Index,
  strategy1Index,
  onStrategy0Change,
  onStrategy1Change,
  isPlaying,
  onPlayPause,
  onReset,
  currentPlayer,
  gameOver,
  winner,
  strategies,
}) => {
  const strategyNames = strategies.map(S => new S().name);

  return (
    <div className="control-panel">
      <div className="status">
        {gameOver ? (
          <div className="game-over">
            {winner !== null ? `🎉 Player ${winner + 1} Wins!` : '🤝 Draw!'}
          </div>
        ) : (
          <div className="current-player">Current Player: {currentPlayer + 1}</div>
        )}
      </div>

      <div className="strategy-selectors">
        <div className="selector">
          <label>Player 1 Strategy:</label>
          <select value={strategy0Index} onChange={e => onStrategy0Change(Number(e.target.value))} disabled={isPlaying}>
            {strategyNames.map((name, index) => (
              <option key={index} value={index}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="selector">
          <label>Player 2 Strategy:</label>
          <select value={strategy1Index} onChange={e => onStrategy1Change(Number(e.target.value))} disabled={isPlaying}>
            {strategyNames.map((name, index) => (
              <option key={index} value={index}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="controls">
        <button onClick={onPlayPause} className="button play-button">
          {isPlaying ? '⏸ Pause' : '▶ Play'}
        </button>
        <button onClick={onReset} className="button reset-button">
          🔄 Reset
        </button>
      </div>
    </div>
  );
};
