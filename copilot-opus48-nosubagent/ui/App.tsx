import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Board,
  applyMove,
  generateMoves,
  opponent,
} from "../engine/board";
import { createStrategy } from "../engine/strategies";
import { Move, Player } from "../engine/types";
import { BoardView } from "./components/Board";
import { Controls } from "./components/Controls";
import { MoveHistory } from "./components/MoveHistory";
import { HUMAN, playerLabel } from "./components/util";

interface HistoryEntry {
  move: Move;
  player: Player;
}

const AI_MOVE_DELAY_MS = 300;

export function App() {
  const [board, setBoard] = useState<Board>(() => Board.initial());
  const [currentPlayer, setCurrentPlayer] = useState<Player>("red");
  const [redName, setRedName] = useState<string>("Random");
  const [blackName, setBlackName] = useState<string>(HUMAN);
  const [playing, setPlaying] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [thinking, setThinking] = useState(false);
  const [lastMove, setLastMove] = useState<{ from: number; to: number } | null>(
    null,
  );

  const legalMoves = useMemo(
    () => generateMoves(board, currentPlayer),
    [board, currentPlayer],
  );
  const gameOver = legalMoves.length === 0;
  const currentStrategyName = currentPlayer === "red" ? redName : blackName;
  const isHumanTurn = currentStrategyName === HUMAN;

  // Legal destination squares for the currently selected piece.
  const legalTargets = useMemo(() => {
    const set = new Set<number>();
    if (selected !== null) {
      for (const m of legalMoves) if (m.from === selected) set.add(m.to);
    }
    return set;
  }, [selected, legalMoves]);

  const commitMove = useCallback(
    (move: Move) => {
      setBoard((prev) => applyMove(prev, move));
      setHistory((prev) => [...prev, { move, player: currentPlayer }]);
      setLastMove({ from: move.from, to: move.to });
      setSelected(null);
      setCurrentPlayer((p) => opponent(p));
    },
    [currentPlayer],
  );

  // --- AI auto-play loop -------------------------------------------------
  const tokenRef = useRef(0);
  useEffect(() => {
    if (gameOver || isHumanTurn || !playing) {
      setThinking(false);
      return;
    }
    const token = ++tokenRef.current;
    setThinking(true);
    const timer = setTimeout(() => {
      if (token !== tokenRef.current) return;
      const strategy = createStrategy(currentStrategyName);
      const move = strategy.chooseMove(board, currentPlayer);
      setThinking(false);
      commitMove(move);
    }, AI_MOVE_DELAY_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [
    board,
    currentPlayer,
    playing,
    isHumanTurn,
    gameOver,
    currentStrategyName,
    commitMove,
  ]);

  // --- Single AI step (when paused) --------------------------------------
  const handleStep = useCallback(() => {
    if (gameOver || isHumanTurn) return;
    setThinking(true);
    setTimeout(() => {
      const strategy = createStrategy(currentStrategyName);
      const move = strategy.chooseMove(board, currentPlayer);
      setThinking(false);
      commitMove(move);
    }, 0);
  }, [gameOver, isHumanTurn, currentStrategyName, board, currentPlayer, commitMove]);

  // --- Human interaction --------------------------------------------------
  const handleSquareClick = useCallback(
    (idx: number) => {
      if (!isHumanTurn || gameOver) return;

      if (selected === null) {
        if (legalMoves.some((m) => m.from === idx)) setSelected(idx);
        return;
      }

      if (legalTargets.has(idx)) {
        const move = legalMoves.find(
          (m) => m.from === selected && m.to === idx,
        );
        if (move) commitMove(move);
        return;
      }

      // Clicked elsewhere: reselect another own piece or clear.
      if (legalMoves.some((m) => m.from === idx)) setSelected(idx);
      else setSelected(null);
    },
    [isHumanTurn, gameOver, selected, legalMoves, legalTargets, commitMove],
  );

  const handlePieceDragStart = useCallback(
    (idx: number) => {
      if (!isHumanTurn || gameOver) return;
      if (legalMoves.some((m) => m.from === idx)) setSelected(idx);
    },
    [isHumanTurn, gameOver, legalMoves],
  );

  const handleSquareDrop = useCallback(
    (idx: number) => {
      if (selected === null) return;
      const move = legalMoves.find((m) => m.from === selected && m.to === idx);
      if (move) commitMove(move);
    },
    [selected, legalMoves, commitMove],
  );

  // --- Controls -----------------------------------------------------------
  const handleReset = useCallback(() => {
    tokenRef.current++;
    setBoard(Board.initial());
    setCurrentPlayer("red");
    setHistory([]);
    setSelected(null);
    setLastMove(null);
    setPlaying(false);
    setThinking(false);
  }, []);

  const handleSelectStrategy = useCallback(
    (side: Player, name: string) => {
      if (side === "red") setRedName(name);
      else setBlackName(name);
      setSelected(null);
    },
    [],
  );

  const winner: Player | null = gameOver ? opponent(currentPlayer) : null;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Checkers AI Arena</h1>
        <p className="subtitle">
          Pit six AI strategies against each other — or play one yourself.
        </p>
      </header>

      <main className="layout">
        <section className="board-panel">
          {gameOver && (
            <div className={`banner ${winner ?? ""}`}>
              {winner
                ? `${playerLabel(winner)} wins!`
                : "Game over."}
            </div>
          )}
          <BoardView
            board={board}
            selected={selected}
            legalTargets={legalTargets}
            lastMove={lastMove}
            interactive={isHumanTurn && !gameOver}
            onSquareClick={handleSquareClick}
            onPieceDragStart={handlePieceDragStart}
            onSquareDrop={handleSquareDrop}
          />
        </section>

        <aside className="side-panel">
          <Controls
            redName={redName}
            blackName={blackName}
            playing={playing}
            gameOver={gameOver}
            currentPlayer={currentPlayer}
            thinking={thinking}
            onSelectStrategy={handleSelectStrategy}
            onPlayPause={() => setPlaying((p) => !p)}
            onReset={handleReset}
            onStep={handleStep}
          />
          <MoveHistory history={history} />
        </aside>
      </main>
    </div>
  );
}
