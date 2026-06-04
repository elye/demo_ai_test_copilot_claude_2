import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BoardView } from './Board';
import {
  applyMove,
  createInitialState,
  getLegalMoves,
  getWinner,
  type GameState,
  type Move,
  type Player,
  type Position,
} from '../../engine/board.js';
import { STRATEGY_REGISTRY } from '../../engine/strategies/index.js';
import type { Strategy } from '../../engine/strategy.js';

type Selection = string; // strategy id or 'human'

const HUMAN: Selection = 'human';

interface HistoryEntry {
  ply: number;
  player: Player;
  notation: string;
}

const COLS = 'abcdefgh';

function moveNotation(move: Move): string {
  const sq = (p: Position) => `${COLS[p.col]}${8 - p.row}`;
  const sep = move.isJump ? 'x' : '-';
  const points = [move.from, ...move.path];
  return points.map(sq).join(sep);
}

function makeStrategy(id: Selection): Strategy | null {
  if (id === HUMAN) return null;
  return STRATEGY_REGISTRY.find((s) => s.id === id)?.create() ?? null;
}

export function App() {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [redSel, setRedSel] = useState<Selection>(HUMAN);
  const [blackSel, setBlackSel] = useState<Selection>('alphabeta');
  const [playing, setPlaying] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [selected, setSelected] = useState<Position | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [speedMs, setSpeedMs] = useState(500);

  const winner = useMemo(() => getWinner(state), [state]);
  const legalMoves = useMemo(() => getLegalMoves(state), [state]);

  const currentSelection = state.currentPlayer === 'red' ? redSel : blackSel;
  const isHumanTurn = currentSelection === HUMAN;

  const legalForSelected = useMemo<Move[]>(() => {
    if (!selected) return [];
    return legalMoves.filter(
      (m) => m.from.row === selected.row && m.from.col === selected.col,
    );
  }, [selected, legalMoves]);

  const applyChosenMove = useCallback((prev: GameState, move: Move) => {
    const next = applyMove(prev, move);
    setState(next);
    setLastMove(move);
    setSelected(null);
    setHistory((h) => [
      ...h,
      { ply: h.length + 1, player: prev.currentPlayer, notation: moveNotation(move) },
    ]);
  }, []);

  // Drive AI moves while playing.
  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!playing || winner || isHumanTurn) return;
    const strategy = makeStrategy(currentSelection);
    if (!strategy) return;

    setThinking(true);
    const timer = window.setTimeout(() => {
      // Recompute legal moves from the latest state to stay consistent.
      const moves = getLegalMoves(state);
      if (moves.length === 0) {
        setThinking(false);
        return;
      }
      const chosen = strategy.chooseMove(state, moves);
      const safe = moves.find(
        (m) =>
          m.from.row === chosen.from.row &&
          m.from.col === chosen.from.col &&
          m.to.row === chosen.to.row &&
          m.to.col === chosen.to.col,
      ) ?? moves[0];
      applyChosenMove(state, safe);
      setThinking(false);
    }, speedMs);
    timerRef.current = timer;
    return () => window.clearTimeout(timer);
  }, [
    playing,
    winner,
    isHumanTurn,
    currentSelection,
    state,
    speedMs,
    applyChosenMove,
  ]);

  const handleSquareClick = useCallback(
    (pos: Position) => {
      if (winner || !isHumanTurn) return;
      // Clicking a legal target completes a move from the selected piece.
      if (selected) {
        const target = legalForSelected.find(
          (m) => m.to.row === pos.row && m.to.col === pos.col,
        );
        if (target) {
          applyChosenMove(state, target);
          return;
        }
      }
      // Otherwise (re)select a piece that has at least one legal move.
      const owns = legalMoves.some(
        (m) => m.from.row === pos.row && m.from.col === pos.col,
      );
      setSelected(owns ? pos : null);
    },
    [winner, isHumanTurn, selected, legalForSelected, legalMoves, state, applyChosenMove],
  );

  const handleDragStart = useCallback(
    (pos: Position) => {
      if (winner || !isHumanTurn) return;
      const owns = legalMoves.some(
        (m) => m.from.row === pos.row && m.from.col === pos.col,
      );
      if (owns) setSelected(pos);
    },
    [winner, isHumanTurn, legalMoves],
  );

  const handleDrop = useCallback(
    (pos: Position) => {
      if (winner || !isHumanTurn || !selected) return;
      const target = legalForSelected.find(
        (m) => m.to.row === pos.row && m.to.col === pos.col,
      );
      if (target) applyChosenMove(state, target);
    },
    [winner, isHumanTurn, selected, legalForSelected, state, applyChosenMove],
  );

  const canDrag = useCallback(
    (pos: Position) =>
      !winner &&
      isHumanTurn &&
      legalMoves.some((m) => m.from.row === pos.row && m.from.col === pos.col),
    [winner, isHumanTurn, legalMoves],
  );

  const reset = useCallback(() => {
    setPlaying(false);
    setThinking(false);
    setState(createInitialState());
    setHistory([]);
    setSelected(null);
    setLastMove(null);
  }, []);

  const statusText = winner
    ? `${winner === 'red' ? 'Red' : 'Black'} wins`
    : `${state.currentPlayer === 'red' ? 'Red' : 'Black'} to move${
        thinking ? ' (thinking…)' : ''
      }`;

  return (
    <div className="app">
      <header>
        <h1>Checkers AI</h1>
        <p className="subtitle">6 strategies · drag to play · or watch AI vs AI</p>
      </header>

      <div className="layout">
        <div className="board-panel">
          <div className={`status ${winner ? 'over' : ''}`}>{statusText}</div>
          <BoardView
            board={state.board}
            selected={selected}
            legalTargets={legalForSelected}
            lastMove={lastMove}
            canDrag={canDrag}
            onSquareClick={handleSquareClick}
            onPieceDragStart={handleDragStart}
            onSquareDrop={handleDrop}
          />
        </div>

        <aside className="sidebar">
          <section className="controls">
            <label>
              <span className="dot-red" /> Red (Player 1)
              <select value={redSel} onChange={(e) => setRedSel(e.target.value)}>
                <option value={HUMAN}>Human</option>
                {STRATEGY_REGISTRY.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span className="dot-black" /> Black (Player 2)
              <select value={blackSel} onChange={(e) => setBlackSel(e.target.value)}>
                <option value={HUMAN}>Human</option>
                {STRATEGY_REGISTRY.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="speed">
              AI move delay: {speedMs} ms
              <input
                type="range"
                min={0}
                max={1500}
                step={100}
                value={speedMs}
                onChange={(e) => setSpeedMs(Number(e.target.value))}
              />
            </label>

            <div className="buttons">
              <button
                onClick={() => setPlaying((p) => !p)}
                disabled={!!winner}
                className="primary"
              >
                {playing ? 'Pause' : 'Play'}
              </button>
              <button onClick={reset}>Reset</button>
            </div>
          </section>

          <section className="history">
            <h2>Move History</h2>
            <ol>
              {history.length === 0 && <li className="empty">No moves yet</li>}
              {history.map((h) => (
                <li key={h.ply} className={h.player}>
                  <span className="ply">{h.ply}.</span>
                  <span className={`tag ${h.player}`}>{h.player}</span>
                  <span className="notation">{h.notation}</span>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}
