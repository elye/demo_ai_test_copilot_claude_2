import React, { useState, useEffect, useRef } from 'react';
import { BoardState, PlayerColor, Position, Move } from '../engine/types';
import { 
  createInitialBoard, 
  findLegalMoves, 
  applyMove, 
  checkWinner, 
  getMoveNotation 
} from '../engine/board';

import { RandomStrategy } from '../engine/strategies/random';
import { MinimaxStrategy } from '../engine/strategies/minimax';
import { AlphaBetaStrategy } from '../engine/strategies/alphabeta';
import { MCTSStrategy } from '../engine/strategies/mcts';
import { IterativeDeepeningStrategy } from '../engine/strategies/iterative';
import { HeuristicEvaluatorStrategy } from '../engine/strategies/heuristic';

// Instantiate strategies
const strategies = {
  random: new RandomStrategy(),
  minimax: new MinimaxStrategy(),
  alphabeta: new AlphaBetaStrategy(),
  mcts: new MCTSStrategy(),
  iterative: new IterativeDeepeningStrategy(),
  heuristic: new HeuristicEvaluatorStrategy()
};

const STRATEGY_OPTIONS = [
  { value: 'human', label: 'Human (Interactive)' },
  { value: 'random', label: 'AI - Random' },
  { value: 'minimax', label: 'AI - Minimax (Depth 4)' },
  { value: 'alphabeta', label: 'AI - Alpha-Beta (Depth 6)' },
  { value: 'mcts', label: 'AI - MCTS (1000 Simulations)' },
  { value: 'iterative', label: 'AI - Iterative Deepening (2s)' },
  { value: 'heuristic', label: 'AI - Heuristic Evaluator (Depth 5)' }
];

export default function App() {
  const [board, setBoard] = useState<BoardState>(createInitialBoard());
  const [turn, setTurn] = useState<PlayerColor>('RED');
  const [winner, setWinner] = useState<PlayerColor | 'DRAW' | null>(null);
  const [moveHistory, setMoveHistory] = useState<{ player: PlayerColor; notation: string }[]>([]);
  const [drawCounter, setDrawCounter] = useState(0);

  // Strategy choices
  const [player1Strategy, setPlayer1Strategy] = useState<string>('human'); // RED
  const [player2Strategy, setPlayer2Strategy] = useState<string>('random'); // BLACK

  // UI State
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [delay, setDelay] = useState<number>(300); // ms delay for AI move

  const historyEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll move history to the bottom
  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [moveHistory]);

  const activeStrategy = turn === 'RED' ? player1Strategy : player2Strategy;
  const isAITurn = activeStrategy !== 'human';

  // Compute all available moves on current board for the active player
  const legalMoves = findLegalMoves(board, turn);

  // AI loop
  useEffect(() => {
    let active = true;
    if (!isPlaying || winner) return;
    if (!isAITurn) return;

    const runAIMove = async () => {
      // Small pause before move calculation
      await new Promise((resolve) => setTimeout(resolve, delay));
      if (!active) return;

      if (legalMoves.length === 0) {
        setWinner(turn === 'RED' ? 'BLACK' : 'RED');
        return;
      }

      const strategyKey = activeStrategy as keyof typeof strategies;
      const strategy = strategies[strategyKey];

      try {
        const move = await strategy.getMove(board, turn, legalMoves);
        if (!active) return;

        // Apply completed move
        const newBoard = applyMove(board, move);
        const notation = getMoveNotation(move);

        setBoard(newBoard);
        setMoveHistory((prev) => [...prev, { player: turn, notation }]);

        // Update draw count
        const movingPiece = board[move.from.row][move.from.col];
        const isPawnMove = movingPiece ? movingPiece.type === 'PAWN' : false;
        const isCapture = move.isJump;
        
        let nextDrawCounter = drawCounter;
        if (isCapture || isPawnMove) {
          nextDrawCounter = 0;
        } else {
          nextDrawCounter++;
        }
        setDrawCounter(nextDrawCounter);

        // Check endgame
        const opponent = turn === 'RED' ? 'BLACK' : 'RED';
        const gameWinner = checkWinner(newBoard, opponent);

        if (gameWinner) {
          setWinner(gameWinner);
          setIsPlaying(false);
        } else if (nextDrawCounter >= 40) {
          setWinner('DRAW');
          setIsPlaying(false);
        } else if (moveHistory.length >= 150) {
          setWinner('DRAW');
          setIsPlaying(false);
        } else {
          setTurn(opponent);
        }
      } catch (err) {
        console.error('AI Error:', err);
        // Fallback to first legal move
        if (legalMoves.length > 0) {
          const fallbackMove = legalMoves[0];
          const newBoard = applyMove(board, fallbackMove);
          const notation = getMoveNotation(fallbackMove);
          setBoard(newBoard);
          setMoveHistory((prev) => [...prev, { player: turn, notation }]);
          setTurn(turn === 'RED' ? 'BLACK' : 'RED');
        }
      }
    };

    runAIMove();

    return () => {
      active = false;
    };
  }, [isPlaying, turn, board, player1Strategy, player2Strategy, delay, winner, legalMoves, drawCounter, moveHistory.length, isAITurn, activeStrategy]);

  // Handle human cell click
  const handleSquareClick = (r: number, c: number) => {
    if (winner || isAITurn) return;

    const piece = board[r][c];

    // If a piece belongs to current player is clicked, select it
    if (piece && piece.color === turn) {
      setSelectedSquare({ row: r, col: c });
      return;
    }

    // Checking if clicking on a legal move destination of the selected piece
    if (selectedSquare) {
      const destinationMove = legalMoves.find(
        (m) =>
          m.from.row === selectedSquare.row &&
          m.from.col === selectedSquare.col &&
          m.to.row === r &&
          m.to.col === c
      );

      if (destinationMove) {
        const newBoard = applyMove(board, destinationMove);
        const notation = getMoveNotation(destinationMove);

        setBoard(newBoard);
        setMoveHistory((prev) => [...prev, { player: turn, notation }]);

        // Update Draw Counter
        const movingPiece = board[selectedSquare.row][selectedSquare.col];
        const isPawnMove = movingPiece ? movingPiece.type === 'PAWN' : false;
        const isCapture = destinationMove.isJump;
        
        let nextDrawCounter = drawCounter;
        if (isCapture || isPawnMove) {
          nextDrawCounter = 0;
        } else {
          nextDrawCounter = drawCounter + 1;
        }
        setDrawCounter(nextDrawCounter);

        const opponent = turn === 'RED' ? 'BLACK' : 'RED';
        const gameWinner = checkWinner(newBoard, opponent);

        if (gameWinner) {
          setWinner(gameWinner);
        } else if (nextDrawCounter >= 40) {
          setWinner('DRAW');
        } else if (moveHistory.length >= 150) {
          setWinner('DRAW');
        } else {
          setTurn(opponent);
        }

        setSelectedSquare(null);
      } else {
        // Deselect if not clicking any legal moves
        setSelectedSquare(null);
      }
    }
  };

  const handleReset = () => {
    setBoard(createInitialBoard());
    setTurn('RED');
    setWinner(null);
    setMoveHistory([]);
    setDrawCounter(0);
    setSelectedSquare(null);
    setIsPlaying(false);
  };

  const stepGame = async () => {
    if (winner) return;

    if (legalMoves.length === 0) {
      setWinner(turn === 'RED' ? 'BLACK' : 'RED');
      return;
    }

    let move: Move;
    if (isAITurn) {
      const strategyKey = activeStrategy as keyof typeof strategies;
      const strategy = strategies[strategyKey];
      move = await strategy.getMove(board, turn, legalMoves);
    } else {
      // Just pick first legal move for human if they manually step? 
      // No, let's ignore or pick a first legal move if they click step.
      move = legalMoves[0];
    }

    const newBoard = applyMove(board, move);
    const notation = getMoveNotation(move);

    setBoard(newBoard);
    setMoveHistory((prev) => [...prev, { player: turn, notation }]);

    // Update draw count
    const movingPiece = board[move.from.row][move.from.col];
    const isPawnMove = movingPiece ? movingPiece.type === 'PAWN' : false;
    const isCapture = move.isJump;
    
    let nextDrawCounter = drawCounter;
    if (isCapture || isPawnMove) {
      nextDrawCounter = 0;
    } else {
      nextDrawCounter++;
    }
    setDrawCounter(nextDrawCounter);

    const opponent = turn === 'RED' ? 'BLACK' : 'RED';
    const gameWinner = checkWinner(newBoard, opponent);

    if (gameWinner) {
      setWinner(gameWinner);
    } else if (nextDrawCounter >= 40) {
      setWinner('DRAW');
    } else if (moveHistory.length >= 150) {
      setWinner('DRAW');
    } else {
      setTurn(opponent);
    }

    setSelectedSquare(null);
  };

  // Find all highlighted destination cells for the selected piece
  const selectedPieceDestinations = selectedSquare
    ? legalMoves
        .filter((m) => m.from.row === selectedSquare.row && m.from.col === selectedSquare.col)
        .map((m) => m.to)
    : [];

  return (
    <div className="app-container">
      <header className="header">
        <h1>🔴 Checkers AI Arena 🔵</h1>
        <p>Witness different checkers strategies battle it out, or participate in the match yourself!</p>
      </header>

      <main className="main-content">
        {/* Game and Control Arena */}
        <div className="game-panel">
          <div className="controls-panel">
            <div className="strategy-selectors">
              <div className="selector-group">
                <label>
                  <span className="dot red"></span> Red Player (P1)
                </label>
                <select 
                  value={player1Strategy} 
                  onChange={(e) => {
                    setPlayer1Strategy(e.target.value);
                    setIsPlaying(false);
                    setSelectedSquare(null);
                  }}
                >
                  {STRATEGY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="selector-group">
                <label>
                  <span className="dot black"></span> Black Player (P2)
                </label>
                <select 
                  value={player2Strategy} 
                  onChange={(e) => {
                    setPlayer2Strategy(e.target.value);
                    setIsPlaying(false);
                    setSelectedSquare(null);
                  }}
                >
                  {STRATEGY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="actions-row">
              <button 
                className="primary" 
                onClick={() => setIsPlaying(!isPlaying)} 
                disabled={!!winner}
              >
                {isPlaying ? '⏸️ Pause' : '▶️ Play Match'}
              </button>
              <button onClick={stepGame} disabled={isPlaying || !!winner}>
                ⏭️ Step Move
              </button>
              <button className="danger" onClick={handleReset}>
                🔄 Reset Board
              </button>
            </div>

            <div className="speed-slider">
              <div>
                <span>Simulation Speed</span>
                <span>{delay === 0 ? 'Instant' : `${delay}ms`} delay</span>
              </div>
              <input
                type="range"
                min="0"
                max="2000"
                step="50"
                value={delay}
                onChange={(e) => setDelay(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="status-bar">
            {winner ? (
              <span className="status-text font-bold text-xl">
                {winner === 'DRAW' ? '🤝 It is a DRAW!' : `${winner} Player wins the duel! 🏆`}
              </span>
            ) : (
              <span>
                Current Turn: <span className={`status-text ${turn}`}>{turn} ({turn === 'RED' ? player1Strategy : player2Strategy})</span>
              </span>
            )}
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Non-pawn/non-capture moves: {drawCounter}/40
            </span>
          </div>

          {/* Board */}
          <div className="board-container">
            <div className="board-grid">
              {Array(8).fill(null).map((_, r) => (
                Array(8).fill(null).map((_, c) => {
                  const piece = board[r][c];
                  const isLight = (r + c) % 2 === 0;
                  const isSelected = selectedSquare && selectedSquare.row === r && selectedSquare.col === c;
                  const isLegalTarget = selectedPieceDestinations.some(
                    (d) => d.row === r && d.col === c
                  );

                  let squareClasses = `board-square ${isLight ? 'light' : 'dark'}`;
                  if (isSelected) squareClasses += ' selected';
                  if (isLegalTarget) {
                    squareClasses += ' legal-target';
                    // We can also mark it legal for rendering circles
                  }

                  return (
                    <div 
                      key={`${r}-${c}`} 
                      className={squareClasses}
                      onClick={() => handleSquareClick(r, c)}
                    >
                      {/* Highlight dots for legal moves */}
                      {isLegalTarget && <div className="board-square legal"></div>}

                      {/* File labels on column 0 and row 7 */}
                      {c === 0 && (
                        <span className="label-coord top-left">
                          {8 - r}
                        </span>
                      )}
                      {r === 7 && (
                        <span className="label-coord bottom-right">
                          {String.fromCharCode(97 + c)}
                        </span>
                      )}

                      {piece && (
                        <div 
                          className={`piece-element ${piece.color}`}
                          draggable={!isAITurn && piece.color === turn}
                          onDragStart={(e) => {
                            if (isAITurn || piece.color !== turn) {
                              e.preventDefault();
                              return;
                            }
                            setSelectedSquare({ row: r, col: c });
                          }}
                          onDragOver={(e) => {
                            if (isLegalTarget) {
                              e.preventDefault();
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (isLegalTarget) {
                              handleSquareClick(r, c);
                            }
                          }}
                        >
                          {piece.type === 'KING' && (
                            <span className="king-crown">👑</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar History */}
        <div className="sidebar">
          <div className="sidebar-header">
            <h2>📜 Duel History</h2>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              {moveHistory.length} moves
            </span>
          </div>
          <div className="history-list">
            {moveHistory.length === 0 ? (
              <div className="empty-history">No moves recorded yet. Start playing!</div>
            ) : (
              moveHistory.map((item, index) => (
                <div key={index} className={`history-item ${item.player}`}>
                  <span className="history-index">{Math.floor(index / 2) + 1}. {item.player === 'RED' ? 'RED' : 'BLACK'}</span>
                  <span className="history-move">{item.notation}</span>
                </div>
              ))
            )}
            <div ref={historyEndRef} />
          </div>
        </div>
      </main>
    </div>
  );
}
