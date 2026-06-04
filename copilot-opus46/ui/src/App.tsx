import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Board,
  Piece,
  PieceType,
  Player,
  Position,
  Move,
  GameState,
  GameResult,
} from '@engine/types';
import {
  createInitialGameState,
  getLegalMoves,
  applyMove,
} from '@engine/board';
import { Strategy } from '@engine/strategy';
import { RandomStrategy } from '@engine/strategies/random';
import { MinimaxStrategy } from '@engine/strategies/minimax';
import { AlphaBetaStrategy } from '@engine/strategies/alphabeta';
import { MCTSStrategy } from '@engine/strategies/mcts';
import { IterativeDeepeningStrategy } from '@engine/strategies/iterative-deepening';
import { HeuristicStrategy } from '@engine/strategies/heuristic';

const STRATEGIES: Record<string, () => Strategy> = {
  Random: () => new RandomStrategy(),
  Minimax: () => new MinimaxStrategy(),
  'Alpha-Beta': () => new AlphaBetaStrategy(),
  MCTS: () => new MCTSStrategy(),
  'Iterative Deepening': () => new IterativeDeepeningStrategy(),
  Heuristic: () => new HeuristicStrategy(),
};

const STRATEGY_NAMES = Object.keys(STRATEGIES);

function posToLabel(pos: Position): string {
  const col = String.fromCharCode(97 + pos.col);
  const row = 8 - pos.row;
  return `${col}${row}`;
}

function moveToLabel(move: Move): string {
  const sep = move.jumps.length > 0 ? 'x' : '-';
  return `${posToLabel(move.from)}${sep}${posToLabel(move.to)}`;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>(createInitialGameState());
  const [redStrategyName, setRedStrategyName] = useState(STRATEGY_NAMES[0]);
  const [blackStrategyName, setBlackStrategyName] = useState(STRATEGY_NAMES[1]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedPos, setSelectedPos] = useState<Position | null>(null);
  const [legalMoves, setLegalMoves] = useState<Move[]>([]);
  const [statusMessage, setStatusMessage] = useState('Ready');
  const playingRef = useRef(false);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  const runGame = useCallback(async () => {
    let state = gameState;
    const redStrategy = STRATEGIES[redStrategyName]();
    const blackStrategy = STRATEGIES[blackStrategyName]();

    while (playingRef.current) {
      const moves = getLegalMoves(state);
      if (moves.length === 0) {
        const winner = state.currentPlayer === Player.Red ? 'Black' : 'Red';
        setStatusMessage(`${winner} wins! (no moves for ${state.currentPlayer})`);
        setIsPlaying(false);
        return;
      }

      const strategy = state.currentPlayer === Player.Red ? redStrategy : blackStrategy;
      setStatusMessage(`${strategy.name} is thinking...`);

      // Allow UI to update
      await new Promise(r => setTimeout(r, 50));

      const move = await strategy.pickMove(state, state.currentPlayer, moves);
      state = applyMove(state, move);
      setGameState({ ...state });

      if (state.moveCount >= 300) {
        setStatusMessage('Draw — max moves reached');
        setIsPlaying(false);
        return;
      }
    }
  }, [gameState, redStrategyName, blackStrategyName]);

  useEffect(() => {
    if (isPlaying) {
      runGame();
    }
  }, [isPlaying]);

  const handlePlay = () => {
    setIsPlaying(true);
    setStatusMessage('Game in progress...');
  };

  const handlePause = () => {
    setIsPlaying(false);
    setStatusMessage('Paused');
  };

  const handleReset = () => {
    setIsPlaying(false);
    setGameState(createInitialGameState());
    setSelectedPos(null);
    setLegalMoves([]);
    setStatusMessage('Ready');
  };

  const handleCellClick = (row: number, col: number) => {
    if (isPlaying) return;

    // Check if clicking a highlighted legal move destination
    if (selectedPos) {
      const move = legalMoves.find(
        m =>
          m.from.row === selectedPos.row &&
          m.from.col === selectedPos.col &&
          m.to.row === row &&
          m.to.col === col
      );
      if (move) {
        const newState = applyMove(gameState, move);
        setGameState(newState);
        setSelectedPos(null);
        setLegalMoves([]);
        return;
      }
    }

    // Select a piece
    const piece = gameState.board[row][col];
    if (piece && piece.player === gameState.currentPlayer) {
      setSelectedPos({ row, col });
      const allMoves = getLegalMoves(gameState);
      const pieceMoves = allMoves.filter(m => m.from.row === row && m.from.col === col);
      setLegalMoves(pieceMoves);
    } else {
      setSelectedPos(null);
      setLegalMoves([]);
    }
  };

  const isHighlighted = (row: number, col: number): boolean => {
    return legalMoves.some(m => m.to.row === row && m.to.col === col);
  };

  const isSelected = (row: number, col: number): boolean => {
    return selectedPos !== null && selectedPos.row === row && selectedPos.col === col;
  };

  return (
    <div className="app">
      <h1>Checkers AI</h1>
      <div className="status-bar">{statusMessage}</div>
      <div className="game-container">
        <div className="controls">
          <label>
            Player 1 (Red):
            <select
              value={redStrategyName}
              onChange={e => setRedStrategyName(e.target.value)}
              disabled={isPlaying}
            >
              {STRATEGY_NAMES.map(name => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Player 2 (Black):
            <select
              value={blackStrategyName}
              onChange={e => setBlackStrategyName(e.target.value)}
              disabled={isPlaying}
            >
              {STRATEGY_NAMES.map(name => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn-play" onClick={handlePlay} disabled={isPlaying}>
            ▶ Play
          </button>
          <button className="btn-pause" onClick={handlePause} disabled={!isPlaying}>
            ⏸ Pause
          </button>
          <button className="btn-reset" onClick={handleReset}>
            ↺ Reset
          </button>
          <div style={{ marginTop: 10, fontSize: '0.85rem', color: '#aaa' }}>
            <div>Turn: {gameState.currentPlayer}</div>
            <div>Move: {gameState.moveCount}</div>
          </div>
        </div>

        <div className="board">
          {Array.from({ length: 8 }, (_, row) =>
            Array.from({ length: 8 }, (_, col) => {
              const isDark = (row + col) % 2 === 1;
              const piece = gameState.board[row][col];
              let cellClass = `cell ${isDark ? 'cell-dark' : 'cell-light'}`;
              if (isSelected(row, col)) cellClass += ' cell-selected';
              else if (isHighlighted(row, col)) cellClass += ' cell-highlight';

              return (
                <div
                  key={`${row}-${col}`}
                  className={cellClass}
                  onClick={() => handleCellClick(row, col)}
                >
                  {piece && (
                    <div
                      className={`piece piece-${piece.player}${
                        piece.type === PieceType.King ? ' piece-king' : ''
                      }`}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="move-history">
          <h3>Move History</h3>
          <ul className="move-history-list">
            {gameState.moveHistory.map((move, i) => (
              <li key={i}>
                {i + 1}. {i % 2 === 0 ? 'R' : 'B'}: {moveToLabel(move)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
