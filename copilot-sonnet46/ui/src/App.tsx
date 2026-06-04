import React, { useState, useCallback, useRef, useEffect } from 'react';
import { GameState, Move, Position } from './types';
import { createInitialState, getLegalMoves, applyMove } from './gameEngine';
import { STRATEGIES, STRATEGY_NAMES } from './strategies/index';
import CheckersBoard from './components/CheckersBoard';
import MoveHistory from './components/MoveHistory';
import Controls from './components/Controls';
import './App.css';

export default function App() {
  const [p1Strategy, setP1Strategy] = useState('Random');
  const [p2Strategy, setP2Strategy] = useState('Minimax');
  const [gameState, setGameState] = useState<GameState>(createInitialState());
  const [selectedPos, setSelectedPos] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(500);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const allLegal = getLegalMoves(gameState);

  const handleSquareClick = useCallback((pos: Position) => {
    if (gameState.winner || isPlaying) return;
    const piece = gameState.board[pos.row][pos.col];

    if (selectedPos) {
      const move = legalMoves.find(
        m => m.to.row === pos.row && m.to.col === pos.col
      );
      if (move) {
        setGameState(prev => applyMove(prev, move));
        setSelectedPos(null);
        setLegalMoves([]);
        return;
      }
    }

    if (piece && piece.player === gameState.currentPlayer) {
      const pieceMoves = allLegal.filter(
        m => m.from.row === pos.row && m.from.col === pos.col
      );
      setSelectedPos(pos);
      setLegalMoves(pieceMoves);
    } else {
      setSelectedPos(null);
      setLegalMoves([]);
    }
  }, [gameState, selectedPos, legalMoves, allLegal, isPlaying]);

  const stepGame = useCallback(() => {
    setGameState(prev => {
      if (prev.winner) { setIsPlaying(false); return prev; }
      const moves = getLegalMoves(prev);
      if (moves.length === 0) return { ...prev, winner: prev.currentPlayer === 'red' ? 'black' : 'red' };
      const strategy = prev.currentPlayer === 'red'
        ? STRATEGIES[p1Strategy]()
        : STRATEGIES[p2Strategy]();
      const move = strategy.selectMove(prev);
      return applyMove(prev, move);
    });
  }, [p1Strategy, p2Strategy]);

  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(stepGame, speed);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isPlaying, stepGame, speed]);

  const handleReset = () => {
    setIsPlaying(false);
    setGameState(createInitialState());
    setSelectedPos(null);
    setLegalMoves([]);
  };

  const highlightedSquares = new Set<string>();
  if (selectedPos) highlightedSquares.add(`${selectedPos.row},${selectedPos.col}`);
  legalMoves.forEach(m => highlightedSquares.add(`${m.to.row},${m.to.col}`));

  return (
    <div className="app">
      <h1 className="title">Checkers AI</h1>
      <div className="layout">
        <div className="sidebar left">
          <div className="strategy-panel">
            <h3>Player 1 (Red)</h3>
            <select value={p1Strategy} onChange={e => setP1Strategy(e.target.value)} disabled={isPlaying}>
              {STRATEGY_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div className="strategy-panel">
            <h3>Player 2 (Black)</h3>
            <select value={p2Strategy} onChange={e => setP2Strategy(e.target.value)} disabled={isPlaying}>
              {STRATEGY_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <Controls
            isPlaying={isPlaying}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onReset={handleReset}
            onStep={stepGame}
            speed={speed}
            onSpeedChange={setSpeed}
            hasWinner={!!gameState.winner}
          />
          <div className="status">
            {gameState.winner
              ? gameState.winner === 'draw'
                ? '🤝 Draw!'
                : `🏆 ${gameState.winner === 'red' ? 'Red' : 'Black'} wins!`
              : `Turn: ${gameState.currentPlayer === 'red' ? '🔴 Red' : '⚫ Black'}`}
          </div>
          <div className="move-count">Move #{gameState.moveCount}</div>
        </div>
        <CheckersBoard
          board={gameState.board}
          highlighted={highlightedSquares}
          onSquareClick={handleSquareClick}
        />
        <div className="sidebar right">
          <MoveHistory moves={gameState.moveHistory} />
        </div>
      </div>
    </div>
  );
}
