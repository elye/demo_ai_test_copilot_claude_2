import { Pause, Play, RotateCcw, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  applyMove,
  createInitialState,
  getLegalMoves,
  isDarkSquare,
  moveToNotation,
  movesEqual,
  type GameState,
  type Move,
  type Player,
  type Position,
} from '../../engine';
import { createUiStrategy, strategyKeys, strategyLabels, type StrategyKey } from '../../engine/strategies';

const players: Record<Player, string> = {
  red: 'Player 1',
  black: 'Player 2',
};

export function App() {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [playerOneStrategy, setPlayerOneStrategy] = useState<StrategyKey>('heuristicEvaluator');
  const [playerTwoStrategy, setPlayerTwoStrategy] = useState<StrategyKey>('random');
  const [isPlaying, setIsPlaying] = useState(false);
  const [selected, setSelected] = useState<Position | null>(null);

  const legalMoves = useMemo(() => getLegalMoves(state), [state]);
  const selectedMoves = useMemo(
    () => selected ? legalMoves.filter((move) => samePosition(move.from, selected)) : [],
    [legalMoves, selected],
  );

  useEffect(() => {
    if (!isPlaying || state.winner) {
      return;
    }

    const timer = window.setTimeout(() => {
      const strategy = state.currentPlayer === 'red'
        ? createUiStrategy(playerOneStrategy)
        : createUiStrategy(playerTwoStrategy);
      const move = strategy.chooseMove(state);
      if (move) {
        setState((current) => applyMove(current, move));
        setSelected(null);
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [isPlaying, playerOneStrategy, playerTwoStrategy, state]);

  useEffect(() => {
    if (state.winner) {
      setIsPlaying(false);
    }
  }, [state.winner]);

  const status = state.winner
    ? state.winner === 'draw' ? 'Draw' : `${players[state.winner]} wins`
    : `${players[state.currentPlayer]} to move`;

  function resetGame() {
    setState(createInitialState());
    setSelected(null);
    setIsPlaying(false);
  }

  function selectSquare(row: number, col: number) {
    const piece = state.board[row][col];
    if (piece?.player === state.currentPlayer) {
      setSelected({ row, col });
      return;
    }

    const move = selectedMoves.find((candidate) => samePosition(candidate.path[candidate.path.length - 1], { row, col }));
    if (move) {
      setState(applyMove(state, move));
      setSelected(null);
    }
  }

  function dropPiece(row: number, col: number, encodedFrom: string) {
    const [fromRow, fromCol] = encodedFrom.split(',').map(Number);
    const move = legalMoves.find((candidate) => (
      candidate.from.row === fromRow
      && candidate.from.col === fromCol
      && candidate.path[candidate.path.length - 1].row === row
      && candidate.path[candidate.path.length - 1].col === col
    ));

    if (move) {
      setState(applyMove(state, move));
      setSelected(null);
    }
  }

  return (
    <main className="app-shell">
      <section className="arena">
        <div className="topbar">
          <div>
            <h1>Checkers AI Arena</h1>
            <p>{status}</p>
          </div>
          <div className="controls" aria-label="Game controls">
            <button type="button" onClick={() => setIsPlaying((value) => !value)} disabled={Boolean(state.winner)} title={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button type="button" onClick={resetGame} title="Reset">
              <RotateCcw size={18} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="strategy-bar">
          <label>
            <span>Player 1</span>
            <select value={playerOneStrategy} onChange={(event) => setPlayerOneStrategy(event.target.value as StrategyKey)}>
              {strategyKeys.map((key) => <option key={key} value={key}>{strategyLabels[key]}</option>)}
            </select>
          </label>
          <label>
            <span>Player 2</span>
            <select value={playerTwoStrategy} onChange={(event) => setPlayerTwoStrategy(event.target.value as StrategyKey)}>
              {strategyKeys.map((key) => <option key={key} value={key}>{strategyLabels[key]}</option>)}
            </select>
          </label>
        </div>

        <div className="board" aria-label="Checkers board">
          {state.board.map((row, rowIndex) => row.map((piece, colIndex) => {
            const highlighted = selectedMoves.some((move) => samePosition(move.path[move.path.length - 1], { row: rowIndex, col: colIndex }));
            const isSelected = selected && selected.row === rowIndex && selected.col === colIndex;
            const canDrag = piece?.player === state.currentPlayer && legalMoves.some((move) => samePosition(move.from, { row: rowIndex, col: colIndex }));

            return (
              <button
                className={`square ${isDarkSquare(rowIndex, colIndex) ? 'dark' : 'light'} ${highlighted ? 'highlight' : ''} ${isSelected ? 'selected' : ''}`}
                key={`${rowIndex}-${colIndex}`}
                type="button"
                onClick={() => selectSquare(rowIndex, colIndex)}
                onDragOver={(event) => {
                  if (highlighted) {
                    event.preventDefault();
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  dropPiece(rowIndex, colIndex, event.dataTransfer.getData('text/plain'));
                }}
                aria-label={`Square ${rowIndex + 1}, ${colIndex + 1}`}
              >
                {piece && (
                  <span
                    className={`piece ${piece.player} ${piece.kind}`}
                    draggable={canDrag}
                    onDragStart={(event) => {
                      event.dataTransfer.setData('text/plain', `${rowIndex},${colIndex}`);
                      setSelected({ row: rowIndex, col: colIndex });
                    }}
                  >
                    {piece.kind === 'king' ? 'K' : ''}
                  </span>
                )}
                {highlighted && <span className="move-dot" />}
              </button>
            );
          }))}
        </div>
      </section>

      <aside className="history-panel">
        <div className="history-title">
          <Trophy size={18} />
          <h2>Move History</h2>
        </div>
        <ol>
          {state.history.map((record, index) => (
            <li key={`${record.notation}-${index}`}>
              <span>{index + 1}</span>
              <strong>{players[record.player]}</strong>
              <code>{moveToNotation(record.move)}</code>
            </li>
          ))}
        </ol>
      </aside>
    </main>
  );
}

function samePosition(left: Position, right: Position): boolean {
  return left.row === right.row && left.col === right.col;
}
