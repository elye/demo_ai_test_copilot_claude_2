import { useEffect, useMemo, useState } from 'react';
import { applyMove, createInitialBoard, getLegalMoves, opponent, serializeMove } from '../engine/board';
import type { BoardState, Move, Player, Position, Strategy } from '../engine/types';
import { AlphaBetaStrategy, HeuristicEvaluatorStrategy, IterativeDeepeningStrategy, MctsStrategy, MinimaxStrategy, RandomStrategy } from '../engine/strategies';

type StrategyKey = 'random' | 'minimax' | 'alphaBeta' | 'mcts' | 'iterative' | 'heuristic';

const strategyFactories: Record<StrategyKey, () => Strategy> = {
  random: () => new RandomStrategy(),
  minimax: () => new MinimaxStrategy(),
  alphaBeta: () => new AlphaBetaStrategy(),
  mcts: () => new MctsStrategy(),
  iterative: () => new IterativeDeepeningStrategy(),
  heuristic: () => new HeuristicEvaluatorStrategy()
};

const strategyLabels: Record<StrategyKey, string> = {
  random: 'Random',
  minimax: 'Minimax',
  alphaBeta: 'Alpha-Beta',
  mcts: 'MCTS',
  iterative: 'Iterative Deepening',
  heuristic: 'Heuristic Evaluator'
};

export function App() {
  const [board, setBoard] = useState<BoardState>(() => createInitialBoard());
  const [currentPlayer, setCurrentPlayer] = useState<Player>('red');
  const [playerOneStrategy, setPlayerOneStrategy] = useState<StrategyKey>('heuristic');
  const [playerTwoStrategy, setPlayerTwoStrategy] = useState<StrategyKey>('alphaBeta');
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState<Position | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  const legalMoves = useMemo(() => getLegalMoves(board, currentPlayer), [board, currentPlayer]);
  const selectedMoves = useMemo(() => legalMoves.filter((move) => samePosition(move.from, selected)), [legalMoves, selected]);
  const gameOver = legalMoves.length === 0;

  useEffect(() => {
    if (!playing || gameOver) return;
    const timer = window.setInterval(() => stepAiMove(), 650);
    return () => window.clearInterval(timer);
  }, [playing, gameOver, board, currentPlayer, playerOneStrategy, playerTwoStrategy]);

  function stepAiMove() {
    const key = currentPlayer === 'red' ? playerOneStrategy : playerTwoStrategy;
    const strategy = strategyFactories[key]();
    const move = strategy.selectMove(board, currentPlayer) ?? legalMoves[0];
    if (!move) {
      setPlaying(false);
      return;
    }
    commitMove(move, strategy.name);
  }

  function commitMove(move: Move, source: string) {
    setBoard((previous) => applyMove(previous, move));
    setHistory((previous) => [`${currentPlayer.toUpperCase()} ${source}: ${serializeMove(move)}`, ...previous]);
    setCurrentPlayer((previous) => opponent(previous));
    setSelected(null);
  }

  function resetGame() {
    setBoard(createInitialBoard());
    setCurrentPlayer('red');
    setPlaying(false);
    setSelected(null);
    setHistory([]);
  }

  function selectSquare(position: Position) {
    const piece = board.cells[position.row][position.col];
    const destination = selectedMoves.find((move) => samePosition(move.to, position));
    if (destination) {
      commitMove(destination, 'Manual');
      return;
    }
    if (piece?.player === currentPlayer) setSelected(position);
  }

  return (
    <main className="app-shell">
      <section className="topbar">
        <div>
          <h1>Checkers AI Arena</h1>
          <p>{gameOver ? `${opponent(currentPlayer).toUpperCase()} wins` : `${currentPlayer.toUpperCase()} to move`}</p>
        </div>
        <div className="controls">
          <label>
            Player 1
            <select value={playerOneStrategy} onChange={(event) => setPlayerOneStrategy(event.target.value as StrategyKey)}>
              {strategyOptions()}
            </select>
          </label>
          <label>
            Player 2
            <select value={playerTwoStrategy} onChange={(event) => setPlayerTwoStrategy(event.target.value as StrategyKey)}>
              {strategyOptions()}
            </select>
          </label>
          <button onClick={() => setPlaying((value) => !value)} disabled={gameOver}>{playing ? 'Pause' : 'Play'}</button>
          <button onClick={resetGame}>Reset</button>
        </div>
      </section>

      <section className="play-area">
        <div className="board" aria-label="Checkers board">
          {board.cells.map((row, rowIndex) =>
            row.map((piece, colIndex) => {
              const position = { row: rowIndex, col: colIndex };
              const dark = (rowIndex + colIndex) % 2 === 1;
              const active = samePosition(selected, position);
              const legalTarget = selectedMoves.some((move) => samePosition(move.to, position));
              return (
                <button
                  key={`${rowIndex}-${colIndex}`}
                  className={`square ${dark ? 'dark' : 'light'} ${active ? 'active' : ''} ${legalTarget ? 'target' : ''}`}
                  onClick={() => selectSquare(position)}
                  onDragOver={(event) => legalTarget && event.preventDefault()}
                  onDrop={() => legalTarget && selectedMoves.find((move) => samePosition(move.to, position)) && commitMove(selectedMoves.find((move) => samePosition(move.to, position))!, 'Manual')}
                  aria-label={`row ${rowIndex + 1} column ${colIndex + 1}`}
                >
                  {piece && (
                    <span
                      className={`piece ${piece.player}`}
                      draggable={piece.player === currentPlayer}
                      onDragStart={() => setSelected(position)}
                    >
                      {piece.king ? 'K' : ''}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <aside className="history-panel">
          <h2>Move History</h2>
          <ol>
            {history.length === 0 ? <li>No moves yet</li> : history.map((entry, index) => <li key={`${entry}-${index}`}>{entry}</li>)}
          </ol>
        </aside>
      </section>
    </main>
  );
}

function strategyOptions() {
  return (Object.keys(strategyLabels) as StrategyKey[]).map((key) => <option key={key} value={key}>{strategyLabels[key]}</option>);
}

function samePosition(left: Position | null, right: Position | null): boolean {
  return !!left && !!right && left.row === right.row && left.col === right.col;
}