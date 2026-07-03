import { Pause, Play, RotateCcw, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CheckersGame, movesEqual } from '../../engine/game';
import { strategyFactories, strategyOptions } from '../../engine/strategies';
import type { Move, Player, Position } from '../../engine/types';

type StrategyId = keyof typeof strategyFactories;

function samePosition(left: Position, right: Position): boolean {
  return left.row === right.row && left.col === right.col;
}

function positionKey(position: Position): string {
  return `${position.row}:${position.col}`;
}

function notation(move: Move): string {
  const squares = move.path.map((position) => `${String.fromCharCode(97 + position.col)}${8 - position.row}`);
  return squares.join(move.captures.length > 0 ? 'x' : '-');
}

export function App() {
  const [game, setGame] = useState(() => CheckersGame.initial());
  const [playerOneStrategy, setPlayerOneStrategy] = useState<StrategyId>('alphaBeta');
  const [playerTwoStrategy, setPlayerTwoStrategy] = useState<StrategyId>('heuristic');
  const [selected, setSelected] = useState<Position | null>(null);
  const [running, setRunning] = useState(false);

  const strategies = useMemo(() => ({
    1: strategyFactories[playerOneStrategy](),
    [-1]: strategyFactories[playerTwoStrategy](),
  } as Record<Player, ReturnType<(typeof strategyFactories)[StrategyId]>>), [playerOneStrategy, playerTwoStrategy]);

  const legalMoves = game.getLegalMoves(game.currentPlayer);
  const selectedMoves = selected ? legalMoves.filter((move) => samePosition(move.from, selected)) : [];
  const legalLandingKeys = new Set(selectedMoves.map((move) => positionKey(move.to)));
  const result = game.getResult();

  useEffect(() => {
    if (!running) return;
    if (game.isGameOver()) {
      setRunning(false);
      return;
    }

    const timer = window.setTimeout(() => {
      const strategy = strategies[game.currentPlayer];
      const move = strategy.getMove(game.clone(), game.currentPlayer);
      if (!move) {
        setRunning(false);
        return;
      }
      const next = game.clone();
      next.applyMove(move);
      setSelected(null);
      setGame(next);
    }, 450);

    return () => window.clearTimeout(timer);
  }, [game, running, strategies]);

  function applyMove(move: Move): void {
    const next = game.clone();
    next.applyMove(move);
    setGame(next);
    setSelected(null);
  }

  function selectPiece(position: Position): void {
    if (running) return;
    const piece = game.board[position.row][position.col];
    if (piece?.player === game.currentPlayer) setSelected(position);
  }

  function tryDrop(position: Position): void {
    const move = selectedMoves.find((candidate) => samePosition(candidate.to, position));
    if (move) applyMove(move);
  }

  function reset(): void {
    setGame(CheckersGame.initial());
    setSelected(null);
    setRunning(false);
  }

  return (
    <main className="shell">
      <section className="arena">
        <header className="topbar">
          <div>
            <h1>Checkers AI Arena</h1>
            <p>{result ? result.winner === 0 ? 'Draw' : `Player ${result.winner === 1 ? '1' : '2'} wins` : `Player ${game.currentPlayer === 1 ? '1' : '2'} to move`}</p>
          </div>
          <div className="controls" aria-label="Game controls">
            <button type="button" onClick={() => setRunning((value) => !value)} title={running ? 'Pause' : 'Play'} aria-label={running ? 'Pause' : 'Play'}>
              {running ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <button type="button" onClick={reset} title="Reset" aria-label="Reset">
              <RotateCcw size={18} />
            </button>
          </div>
        </header>

        <div className="selectors">
          <label>
            Player 1
            <select value={playerOneStrategy} onChange={(event) => setPlayerOneStrategy(event.target.value as StrategyId)}>
              {strategyOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
          </label>
          <label>
            Player 2
            <select value={playerTwoStrategy} onChange={(event) => setPlayerTwoStrategy(event.target.value as StrategyId)}>
              {strategyOptions.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
          </label>
        </div>

        <div className="board" role="grid" aria-label="Checkers board">
          {game.board.map((row, rowIndex) => row.map((piece, colIndex) => {
            const position = { row: rowIndex, col: colIndex };
            const dark = (rowIndex + colIndex) % 2 === 1;
            const selectedHere = selected && samePosition(selected, position);
            const legalLanding = legalLandingKeys.has(positionKey(position));
            return (
              <button
                key={`${rowIndex}-${colIndex}`}
                type="button"
                className={`square ${dark ? 'dark' : 'light'} ${selectedHere ? 'selected' : ''} ${legalLanding ? 'landing' : ''}`}
                onClick={() => piece ? selectPiece(position) : tryDrop(position)}
                onDragOver={(event) => legalLanding && event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  tryDrop(position);
                }}
                role="gridcell"
                aria-label={`${String.fromCharCode(97 + colIndex)}${8 - rowIndex}`}
              >
                {piece && (
                  <span
                    className={`piece ${piece.player === 1 ? 'player-one' : 'player-two'} ${piece.king ? 'king' : ''}`}
                    draggable={!running && piece.player === game.currentPlayer}
                    onDragStart={() => selectPiece(position)}
                  >
                    {piece.king ? <Trophy size={18} /> : null}
                  </span>
                )}
              </button>
            );
          }))}
        </div>
      </section>

      <aside className="history">
        <h2>Move History</h2>
        <ol>
          {game.moveHistory.map((move, index) => (
            <li key={`${index}-${notation(move)}`}>
              <span>{index + 1}</span>
              <strong>{notation(move)}</strong>
            </li>
          ))}
        </ol>
      </aside>
    </main>
  );
}
