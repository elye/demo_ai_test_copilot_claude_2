import { Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlphaBetaStrategy,
  HeuristicStrategy,
  IterativeDeepeningStrategy,
  MctsStrategy,
  MinimaxStrategy,
  RandomStrategy,
  applyMove,
  createInitialState,
  describeMove,
  evaluateStatus,
  getLegalMoves,
  getLegalMovesFrom,
  opponent,
  winnerFromStatus
} from '../../engine';
import type { GameState, Move, Player, Position, Strategy } from '../../engine';

type StrategyKey = 'random' | 'minimax' | 'alphaBeta' | 'mcts' | 'iterative' | 'heuristic';

type HistoryEntry = {
  player: Player;
  strategy: string;
  move: Move;
};

const strategyFactories: Record<StrategyKey, () => Strategy> = {
  random: () => new RandomStrategy(),
  minimax: () => new MinimaxStrategy(4),
  alphaBeta: () => new AlphaBetaStrategy(6),
  mcts: () => new MctsStrategy(1000, 80),
  iterative: () => new IterativeDeepeningStrategy(2000, 12),
  heuristic: () => new HeuristicStrategy()
};

const strategyOptions: Array<{ key: StrategyKey; label: string }> = [
  { key: 'random', label: 'Random' },
  { key: 'minimax', label: 'Minimax depth 4' },
  { key: 'alphaBeta', label: 'Alpha-Beta depth 6' },
  { key: 'mcts', label: 'MCTS 1000 simulations' },
  { key: 'iterative', label: 'Iterative deepening 2s' },
  { key: 'heuristic', label: 'Heuristic evaluator' }
];

export function App() {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [selected, setSelected] = useState<Position | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [redStrategyKey, setRedStrategyKey] = useState<StrategyKey>('heuristic');
  const [blackStrategyKey, setBlackStrategyKey] = useState<StrategyKey>('random');

  const legalMoves = useMemo(() => getLegalMoves(state.board, state.currentPlayer), [state.board, state.currentPlayer]);
  const selectedMoves = useMemo(
    () => (selected ? getLegalMovesFrom(state.board, state.currentPlayer, selected) : []),
    [selected, state.board, state.currentPlayer]
  );
  const statusLabel = state.status === 'playing' ? `${capitalize(state.currentPlayer)} to move` : `${statusText(state.status)}`;

  const commitMove = useCallback((move: Move, strategyName: string) => {
    setState((current) => {
      const board = applyMove(current.board, move);
      const nextPlayer = opponent(current.currentPlayer);
      const moveNumber = current.moveNumber + 1;
      return {
        board,
        currentPlayer: nextPlayer,
        moveNumber,
        status: evaluateStatus(board, nextPlayer, moveNumber)
      };
    });
    setHistory((items) => [...items, { player: state.currentPlayer, strategy: strategyName, move }]);
    setSelected(null);
  }, [state.currentPlayer]);

  const stepAi = useCallback(() => {
    if (state.status !== 'playing') return;
    const key = state.currentPlayer === 'red' ? redStrategyKey : blackStrategyKey;
    const strategy = strategyFactories[key]();
    const move = strategy.chooseMove(state, state.currentPlayer);
    if (move) commitMove(move, strategy.name);
  }, [blackStrategyKey, commitMove, redStrategyKey, state]);

  useEffect(() => {
    if (!isPlaying || state.status !== 'playing') return;
    const timer = window.setTimeout(stepAi, 450);
    return () => window.clearTimeout(timer);
  }, [isPlaying, state, stepAi]);

  function resetGame() {
    setState(createInitialState());
    setHistory([]);
    setSelected(null);
    setIsPlaying(false);
  }

  function handleSquareClick(row: number, col: number) {
    const dropMove = selectedMoves.find((move) => move.to.row === row && move.to.col === col);
    if (dropMove) {
      commitMove(dropMove, 'Human move');
      return;
    }
    const piece = state.board[row][col];
    if (piece?.player === state.currentPlayer && legalMoves.some((move) => move.from.row === row && move.from.col === col)) {
      setSelected({ row, col });
    } else {
      setSelected(null);
    }
  }

  function handleDrop(row: number, col: number) {
    const move = selectedMoves.find((candidate) => candidate.to.row === row && candidate.to.col === col);
    if (move) commitMove(move, 'Human move');
  }

  return (
    <main className="appShell">
      <section className="arena">
        <header className="topBar">
          <div>
            <h1>Checkers AI Arena</h1>
            <p>{statusLabel}</p>
          </div>
          <div className="controls" aria-label="Game controls">
            <button type="button" onClick={() => setIsPlaying((value) => !value)} title={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <button type="button" onClick={stepAi} disabled={state.status !== 'playing'} title="Step">
              <StepForward size={18} />
            </button>
            <button type="button" onClick={resetGame} title="Reset">
              <RotateCcw size={18} />
            </button>
          </div>
        </header>

        <div className="strategyRow">
          <label>
            Red
            <select value={redStrategyKey} onChange={(event) => setRedStrategyKey(event.target.value as StrategyKey)}>
              {strategyOptions.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
            </select>
          </label>
          <label>
            Black
            <select value={blackStrategyKey} onChange={(event) => setBlackStrategyKey(event.target.value as StrategyKey)}>
              {strategyOptions.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
            </select>
          </label>
        </div>

        <div className="board" role="grid" aria-label="Checkers board">
          {state.board.map((row, rowIndex) =>
            row.map((piece, colIndex) => {
              const dark = (rowIndex + colIndex) % 2 === 1;
              const isSelected = selected?.row === rowIndex && selected.col === colIndex;
              const canLand = selectedMoves.some((move) => move.to.row === rowIndex && move.to.col === colIndex);
              const canStart = legalMoves.some((move) => move.from.row === rowIndex && move.from.col === colIndex);
              return (
                <button
                  type="button"
                  role="gridcell"
                  className={`square ${dark ? 'dark' : 'light'} ${isSelected ? 'selected' : ''} ${canLand ? 'landing' : ''}`}
                  key={`${rowIndex}-${colIndex}`}
                  onClick={() => handleSquareClick(rowIndex, colIndex)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => handleDrop(rowIndex, colIndex)}
                >
                  {piece && (
                    <span
                      className={`piece ${piece.player} ${canStart ? 'movable' : ''}`}
                      draggable={piece.player === state.currentPlayer && canStart}
                      onDragStart={() => setSelected({ row: rowIndex, col: colIndex })}
                    >
                      {piece.king ? 'K' : ''}
                    </span>
                  )}
                  {canLand && <span className="target" />}
                </button>
              );
            })
          )}
        </div>
      </section>

      <aside className="historyPanel">
        <div className="scoreStrip">
          <span>Moves {history.length}</span>
          <span>Winner {winnerFromStatus(state.status) ?? '-'}</span>
        </div>
        <h2>Move History</h2>
        <ol>
          {history.map((entry, index) => (
            <li key={`${index}-${describeMove(entry.move)}`}>
              <span className={entry.player}>{capitalize(entry.player)}</span>
              <strong>{describeMove(entry.move)}</strong>
              <small>{entry.strategy}</small>
            </li>
          ))}
        </ol>
      </aside>
    </main>
  );
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function statusText(status: GameState['status']): string {
  if (status === 'draw') return 'Draw';
  if (status === 'red-win') return 'Red wins';
  if (status === 'black-win') return 'Black wins';
  return 'Playing';
}