import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GameState,
  Move,
  StrategyName,
  applyMove,
  createInitialState,
  createStrategy,
  getLegalMoves,
} from '../engine-shim.js';

export type GameStatus = 'idle' | 'playing' | 'paused' | 'finished';

export function useGameController() {
  const [state, setState] = useState<GameState>(createInitialState());
  const [status, setStatus] = useState<GameStatus>('idle');
  const [blackStrategy, setBlackStrategy] = useState<StrategyName>('Random');
  const [redStrategy, setRedStrategy] = useState<StrategyName>('Minimax');
  const [selectedSquare, setSelectedSquare] = useState<{ row: number; col: number } | null>(null);
  const [legalMovesForSelected, setLegalMovesForSelected] = useState<Move[]>([]);

  const stateRef = useRef(state);
  stateRef.current = state;
  const statusRef = useRef(status);
  statusRef.current = status;

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stepGame = useCallback(() => {
    if (statusRef.current !== 'playing') return;
    const current = stateRef.current;
    if (current.status !== 'ongoing') {
      setStatus('finished');
      return;
    }

    const stratName = current.currentPlayer === 'black' ? blackStrategy : redStrategy;
    const strat = createStrategy(stratName);
    const moves = getLegalMoves(current);
    if (moves.length === 0) {
      setStatus('finished');
      return;
    }
    const move = strat.selectMove(current);
    const next = applyMove(current, move);
    setState(next);

    if (next.status !== 'ongoing') {
      setStatus('finished');
    } else {
      timeoutRef.current = setTimeout(stepGame, 300);
    }
  }, [blackStrategy, redStrategy]);

  useEffect(() => {
    if (status === 'playing') {
      timeoutRef.current = setTimeout(stepGame, 300);
    }
    return () => { if (timeoutRef.current) clearTimeout(timeoutRef.current); };
  }, [status, stepGame]);

  const play = () => setStatus('playing');
  const pause = () => setStatus('paused');
  const reset = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setState(createInitialState());
    setStatus('idle');
    setSelectedSquare(null);
    setLegalMovesForSelected([]);
  };

  const selectSquare = (row: number, col: number) => {
    if (status !== 'idle' && status !== 'paused') return;
    const piece = state.board[row][col];

    // Deselect if clicking same square
    if (selectedSquare?.row === row && selectedSquare?.col === col) {
      setSelectedSquare(null);
      setLegalMovesForSelected([]);
      return;
    }

    // If a square was already selected and we click a legal move destination
    if (selectedSquare) {
      const target = legalMovesForSelected.find(m => m.to.row === row && m.to.col === col);
      if (target) {
        const next = applyMove(state, target);
        setState(next);
        setSelectedSquare(null);
        setLegalMovesForSelected([]);
        if (next.status !== 'ongoing') setStatus('finished');
        return;
      }
    }

    // Select a new piece
    if (piece && piece.color === state.currentPlayer) {
      const allMoves = getLegalMoves(state);
      const forThis = allMoves.filter(m => m.from.row === row && m.from.col === col);
      setSelectedSquare({ row, col });
      setLegalMovesForSelected(forThis);
    } else {
      setSelectedSquare(null);
      setLegalMovesForSelected([]);
    }
  };

  return {
    state,
    status,
    blackStrategy, setBlackStrategy,
    redStrategy, setRedStrategy,
    selectedSquare,
    legalMovesForSelected,
    selectSquare,
    play, pause, reset,
  };
}
