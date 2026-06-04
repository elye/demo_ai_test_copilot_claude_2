import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  createInitialState,
  getLegalMoves,
  applyMove,
  getWinner,
  countPieces,
  moveToString,
  isPlayableSquare,
  BOARD_SIZE,
} from '../engine/board';
import type { GameState, Move, Color, Coord, Strategy } from '../engine/types';
import { STRATEGIES, getStrategyEntry } from '../engine/strategies/index';

// Sentinel id used in the dropdowns for a human-controlled player.
const HUMAN = 'human';

interface HistoryEntry {
  ply: number;
  color: Color;
  text: string;
}

// AI think-time between moves so the game is watchable.
const AI_DELAY_MS = 550;

export default function App() {
  const [state, setState] = useState<GameState>(() => createInitialState());
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [running, setRunning] = useState(false);

  // Player selections: player1 controls red, player2 controls black.
  const [player1, setPlayer1] = useState<string>(HUMAN);
  const [player2, setPlayer2] = useState<string>('heuristic');

  // Human interaction: currently selected source square.
  const [selected, setSelected] = useState<Coord | null>(null);

  // Stable strategy instances per player, rebuilt on reset / selection change.
  const strategyRef = useRef<{ red: Strategy | null; black: Strategy | null }>({
    red: null,
    black: null,
  });

  const historyEndRef = useRef<HTMLOListElement | null>(null);

  // The selection id for whichever color is to move.
  const activeSelection = state.turn === 'red' ? player1 : player2;
  const activeIsHuman = activeSelection === HUMAN;

  // Legal moves for the current state (memoised so highlighting is cheap).
  const legalMoves = useMemo(() => getLegalMoves(state), [state]);

  const winner = useMemo(() => getWinner(state), [state]);
  // The side to move loses if it has no legal moves.
  const stalemateLoser = legalMoves.length === 0 ? state.turn : null;
  const gameOver = winner !== null || stalemateLoser !== null;
  const resultColor: Color | null =
    winner !== null ? winner : stalemateLoser !== null ? (stalemateLoser === 'red' ? 'black' : 'red') : null;

  const counts = useMemo(() => countPieces(state.board), [state.board]);

  // Destination squares legal for the currently-selected piece.
  const destinations = useMemo<Coord[]>(() => {
    if (!selected) return [];
    return legalMoves
      .filter((m) => m.from[0] === selected[0] && m.from[1] === selected[1])
      .map((m) => m.to);
  }, [selected, legalMoves]);

  // (Re)build fresh strategy instances for the AI players.
  const rebuildStrategies = useCallback(() => {
    strategyRef.current = {
      red: player1 === HUMAN ? null : getStrategyEntry(player1)?.create() ?? null,
      black: player2 === HUMAN ? null : getStrategyEntry(player2)?.create() ?? null,
    };
  }, [player1, player2]);

  // Rebuild whenever player selections change (also covers initial mount).
  useEffect(() => {
    rebuildStrategies();
  }, [rebuildStrategies]);

  // Apply a move, record history, and clear any human selection.
  const commitMove = useCallback(
    (move: Move) => {
      setState((prev) => {
        const entry: HistoryEntry = {
          ply: 0, // filled below using current history length
          color: prev.turn,
          text: moveToString(move),
        };
        setHistory((h) => [...h, { ...entry, ply: h.length + 1 }]);
        return applyMove(prev, move);
      });
      setSelected(null);
    },
    []
  );

  // Auto-advance AI turns on a timer while running.
  useEffect(() => {
    if (!running || gameOver || activeIsHuman) return;

    const strat = state.turn === 'red' ? strategyRef.current.red : strategyRef.current.black;
    if (!strat) return;

    const timer = setTimeout(() => {
      try {
        const move = strat.chooseMove(state);
        commitMove(move);
      } catch (err) {
        // Stop auto-advance on any strategy failure rather than looping.
        // eslint-disable-next-line no-console
        console.error('Strategy failed to choose a move:', err);
        setRunning(false);
      }
    }, AI_DELAY_MS);

    return () => clearTimeout(timer);
  }, [running, gameOver, activeIsHuman, state, commitMove]);

  // Auto-scroll history to the latest move (nice-to-have).
  useEffect(() => {
    historyEndRef.current?.scrollTo({ top: historyEndRef.current.scrollHeight });
  }, [history]);

  const handleReset = useCallback(() => {
    setRunning(false);
    setState(createInitialState());
    setHistory([]);
    setSelected(null);
    rebuildStrategies();
  }, [rebuildStrategies]);

  // Resolve a human attempt to move a piece from `selected` onto (tr, tc).
  const tryHumanMove = useCallback(
    (tr: number, tc: number) => {
      if (!selected) return;
      const candidates = legalMoves.filter(
        (m) =>
          m.from[0] === selected[0] &&
          m.from[1] === selected[1] &&
          m.to[0] === tr &&
          m.to[1] === tc
      );
      if (candidates.length === 0) return;
      // Prefer the move that captures the most (multi-jumps landing same square).
      const move = candidates.reduce((best, m) =>
        m.captures.length > best.captures.length ? m : best
      );
      commitMove(move);
    },
    [selected, legalMoves, commitMove]
  );

  // True if the human (whose turn it is) may pick up the piece at (r, c).
  const canSelectPiece = useCallback(
    (r: number, c: number): boolean => {
      if (gameOver || !activeIsHuman) return false;
      const piece = state.board[r][c];
      if (!piece || piece.color !== state.turn) return false;
      return legalMoves.some((m) => m.from[0] === r && m.from[1] === c);
    },
    [gameOver, activeIsHuman, state, legalMoves]
  );

  const handleSquareClick = useCallback(
    (r: number, c: number) => {
      if (gameOver || !activeIsHuman) return;
      // Clicking a destination of the current selection commits the move.
      if (selected && destinations.some((d) => d[0] === r && d[1] === c)) {
        tryHumanMove(r, c);
        return;
      }
      // Otherwise (re)select a movable piece, or clear.
      if (canSelectPiece(r, c)) {
        setSelected([r, c]);
      } else {
        setSelected(null);
      }
    },
    [gameOver, activeIsHuman, selected, destinations, tryHumanMove, canSelectPiece]
  );

  const handleDragStart = useCallback(
    (e: React.DragEvent, r: number, c: number) => {
      if (!canSelectPiece(r, c)) {
        e.preventDefault();
        return;
      }
      setSelected([r, c]);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `${r},${c}`);
    },
    [canSelectPiece]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent, tr: number, tc: number) => {
      e.preventDefault();
      tryHumanMove(tr, tc);
    },
    [tryHumanMove]
  );

  const isDestination = (r: number, c: number) =>
    destinations.some((d) => d[0] === r && d[1] === c);
  const isSelected = (r: number, c: number) =>
    selected !== null && selected[0] === r && selected[1] === c;

  const statusText = gameOver
    ? resultColor === 'red'
      ? 'Red wins'
      : 'Black wins'
    : `${state.turn === 'red' ? 'Red' : 'Black'} to move${activeIsHuman ? ' (you)' : ' (AI)'}`;

  const strategyOptions = useMemo(
    () => [
      { id: HUMAN, label: 'Human' },
      ...STRATEGIES.map((s) => ({ id: s.id, label: s.label })),
    ],
    []
  );

  return (
    <div className="app">
      <h1 className="title">Checkers AI</h1>
      <div className="layout">
        <div className="board-wrap">
          <div
            className={`board ${gameOver ? 'board-over' : ''}`}
            role="grid"
            aria-label="Checkers board"
          >
            {Array.from({ length: BOARD_SIZE }).map((_, r) =>
              Array.from({ length: BOARD_SIZE }).map((__, c) => {
                const playable = isPlayableSquare(r, c);
                const piece = state.board[r][c];
                const dark = (r + c) % 2 === 1;
                const grabbable = canSelectPiece(r, c);
                return (
                  <div
                    key={`${r}-${c}`}
                    className={[
                      'square',
                      dark ? 'dark' : 'light',
                      isSelected(r, c) ? 'selected' : '',
                      isDestination(r, c) ? 'destination' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => playable && handleSquareClick(r, c)}
                    onDragOver={(e) => {
                      if (isDestination(r, c)) e.preventDefault();
                    }}
                    onDrop={(e) => handleDrop(e, r, c)}
                  >
                    {piece && (
                      <div
                        className={[
                          'piece',
                          piece.color,
                          grabbable ? 'grabbable' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        draggable={grabbable}
                        onDragStart={(e) => handleDragStart(e, r, c)}
                      >
                        {piece.kind === 'king' && <span className="crown">♔</span>}
                      </div>
                    )}
                    {isDestination(r, c) && <span className="dot" />}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="panel">
          <div className={`status ${gameOver ? 'status-over' : ''}`}>{statusText}</div>

          <div className="players">
            <label className="player-row">
              <span>Player 1 (Red)</span>
              <select
                value={player1}
                onChange={(e) => setPlayer1(e.target.value)}
              >
                {strategyOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="player-row">
              <span>Player 2 (Black)</span>
              <select
                value={player2}
                onChange={(e) => setPlayer2(e.target.value)}
              >
                {strategyOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="controls">
            <button
              onClick={() => setRunning(true)}
              disabled={running || gameOver}
            >
              Play
            </button>
            <button onClick={() => setRunning(false)} disabled={!running}>
              Pause
            </button>
            <button onClick={handleReset}>Reset</button>
          </div>

          <div className="counts">
            <span className="count-red">Red: {counts.red}</span>
            <span className="count-black">Black: {counts.black}</span>
          </div>

          <h2 className="history-title">Move History</h2>
          <ol className="history" ref={historyEndRef}>
            {history.map((h) => (
              <li key={h.ply} className={h.color === 'red' ? 'h-red' : 'h-black'}>
                {h.ply}. {h.color === 'red' ? 'Red' : 'Black'} {h.text}
              </li>
            ))}
            {history.length === 0 && <li className="empty">No moves yet.</li>}
          </ol>
        </div>
      </div>
    </div>
  );
}
