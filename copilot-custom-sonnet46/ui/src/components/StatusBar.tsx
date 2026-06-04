import React from 'react';
import { GameState } from '../engine-shim.js';
import { GameStatus } from '../hooks/useGameController.js';

interface Props {
  gameState: GameState;
  status: GameStatus;
}

export function StatusBar({ gameState, status }: Props) {
  let message = '';
  let color = '#aaa';

  if (gameState.status === 'draw') {
    message = "It's a draw!";
    color = '#facc15';
  } else if (gameState.status === 'red') {
    message = '🔴 Red wins!';
    color = '#f87171';
  } else if (gameState.status === 'black') {
    message = '⬛ Black wins!';
    color = '#86efac';
  } else if (status === 'playing') {
    message = gameState.currentPlayer === 'black' ? '⬛ Black to move…' : '🔴 Red to move…';
  } else if (status === 'paused') {
    message = `⏸ Paused — Move ${gameState.moveCount}`;
  } else {
    message = 'Press ▶ Play to start';
  }

  return (
    <div style={{ ...styles.bar, color }}>
      {message}
      {gameState.status === 'ongoing' && status !== 'idle' && (
        <span style={styles.counter}>Move {gameState.moveCount}</span>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  bar: {
    fontSize: 16,
    fontWeight: 600,
    textAlign: 'center',
    padding: '10px 0',
    minHeight: 40,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  counter: {
    fontSize: 12,
    color: '#666',
    fontWeight: 400,
  },
};
