import React, { useState, useEffect } from 'react';
import { BoardState, Move, Strategy } from '../../engine/types';
import { Board as BoardLogic } from '../../engine/board';
import { GameEngine } from '../../engine/game-engine';
import { RandomStrategy } from '../../engine/strategies/random';
import { MinimaxStrategy } from '../../engine/strategies/minimax';
import { AlphaBetaStrategy } from '../../engine/strategies/alpha-beta';
import { MCTSStrategy } from '../../engine/strategies/mcts';
import { IterativeDeepeningStrategy } from '../../engine/strategies/iterative-deepening';
import { HeuristicStrategy } from '../../engine/strategies/heuristic';
import { BoardDisplay } from './components/BoardDisplay';
import { ControlPanel } from './components/ControlPanel';
import { MoveHistory } from './components/MoveHistory';
import './styles/app.css';

const AVAILABLE_STRATEGIES: (new () => Strategy)[] = [
  RandomStrategy,
  MinimaxStrategy,
  AlphaBetaStrategy,
  MCTSStrategy,
  IterativeDeepeningStrategy,
  HeuristicStrategy,
];

export default function App() {
  const [board, setBoard] = useState<BoardState>(BoardLogic.createInitialBoard());
  const [strategy0Index, setStrategy0Index] = useState(0);
  const [strategy1Index, setStrategy1Index] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [moveHistory, setMoveHistory] = useState<Array<{ from: string; to: string }>>([]);
  const [selectedPiece, setSelectedPiece] = useState<{ row: number; col: number } | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<number | null>(null);

  useEffect(() => {
    updateLegalMoves();
  }, [board]);

  useEffect(() => {
    if (!isPlaying || gameOver) return;

    const timer = setTimeout(() => {
      makeAIMove();
    }, 500);

    return () => clearTimeout(timer);
  }, [board, isPlaying, gameOver]);

  const updateLegalMoves = () => {
    setLegalMoves(BoardLogic.getLegalMoves(board));
  };

  const makeAIMove = () => {
    const strategies = [
      new AVAILABLE_STRATEGIES[strategy0Index](),
      new AVAILABLE_STRATEGIES[strategy1Index](),
    ];

    const currentStrategy = strategies[board.currentPlayer];

    try {
      const move = currentStrategy.getMove(board);
      handleMove(move);
    } catch (error) {
      console.error('AI move error:', error);
      setIsPlaying(false);
    }
  };

  const handleMove = (move: Move) => {
    const newBoard = BoardLogic.makeMove(board, move);
    setBoard(newBoard);
    setMoveHistory([...moveHistory, { from: `${move.from.row},${move.from.col}`, to: `${move.to.row},${move.to.col}` }]);
    setSelectedPiece(null);

    const win = BoardLogic.getWinner(newBoard);
    if (win !== null) {
      setGameOver(true);
      setWinner(win);
      setIsPlaying(false);
    }
  };

  const handlePieceClick = (row: number, col: number) => {
    if (selectedPiece && selectedPiece.row === row && selectedPiece.col === col) {
      setSelectedPiece(null);
    } else {
      setSelectedPiece({ row, col });
    }
  };

  const handleSquareClick = (row: number, col: number) => {
    if (!selectedPiece) return;

    const move = legalMoves.find(
      m => m.from.row === selectedPiece.row && m.from.col === selectedPiece.col && m.to.row === row && m.to.col === col
    );

    if (move) {
      handleMove(move);
    }
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setBoard(BoardLogic.createInitialBoard());
    setMoveHistory([]);
    setSelectedPiece(null);
    setGameOver(false);
    setWinner(null);
    setIsPlaying(false);
  };

  return (
    <div className="app-container">
      <div className="game-section">
        <h1>♟ Checkers Game</h1>
        <BoardDisplay
          board={board}
          selectedPiece={selectedPiece}
          legalMoves={legalMoves}
          onPieceClick={handlePieceClick}
          onSquareClick={handleSquareClick}
        />
        <ControlPanel
          strategy0Index={strategy0Index}
          strategy1Index={strategy1Index}
          onStrategy0Change={setStrategy0Index}
          onStrategy1Change={setStrategy1Index}
          isPlaying={isPlaying}
          onPlayPause={handlePlayPause}
          onReset={handleReset}
          currentPlayer={board.currentPlayer}
          gameOver={gameOver}
          winner={winner}
          strategies={AVAILABLE_STRATEGIES}
        />
      </div>
      <MoveHistory moves={moveHistory} />
    </div>
  );
}
