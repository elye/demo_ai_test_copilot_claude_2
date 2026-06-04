import React from 'react';
import { Board } from './components/Board.tsx';
import { Controls } from './components/Controls.tsx';
import { MoveHistory } from './components/MoveHistory.tsx';
import { StatusBar } from './components/StatusBar.tsx';
import { useGameController } from './hooks/useGameController.js';

export default function App() {
  const {
    state,
    status,
    blackStrategy, setBlackStrategy,
    redStrategy, setRedStrategy,
    selectedSquare,
    legalMovesForSelected,
    selectSquare,
    play, pause, reset,
  } = useGameController();

  return (
    <div style={styles.root}>
      <h1 style={styles.title}>♟ Checkers AI Arena</h1>

      <StatusBar gameState={state} status={status} />

      <div style={styles.layout}>
        <Controls
          blackStrategy={blackStrategy}
          redStrategy={redStrategy}
          status={status}
          onBlackChange={setBlackStrategy}
          onRedChange={setRedStrategy}
          onPlay={play}
          onPause={pause}
          onReset={reset}
        />

        <Board
          board={state.board}
          selectedSquare={selectedSquare}
          legalMoves={legalMovesForSelected}
          onSquareClick={selectSquare}
        />

        <MoveHistory history={state.history} />
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    maxWidth: 900,
    margin: '0 auto',
    padding: '24px 16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 800,
    color: '#fff',
    letterSpacing: -0.5,
  },
  layout: {
    display: 'flex',
    gap: 20,
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
};
