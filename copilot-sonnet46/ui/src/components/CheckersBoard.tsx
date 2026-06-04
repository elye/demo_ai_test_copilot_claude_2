import React from 'react';
import { Board, Position } from '../types';
import './CheckersBoard.css';

interface Props {
  board: Board;
  highlighted: Set<string>;
  onSquareClick: (pos: Position) => void;
}

export default function CheckersBoard({ board, highlighted, onSquareClick }: Props) {
  return (
    <div className="board">
      {board.map((row, r) =>
        row.map((sq, c) => {
          const isDark = (r + c) % 2 === 1;
          const key = `${r},${c}`;
          const isSelected = highlighted.has(key) && sq !== null;
          const isTarget = highlighted.has(key) && sq === null;
          return (
            <div
              key={key}
              className={`square ${isDark ? 'dark' : 'light'} ${isSelected ? 'selected' : ''} ${isTarget ? 'target' : ''}`}
              onClick={() => onSquareClick({ row: r, col: c })}
            >
              {isDark && isTarget && <div className="target-dot" />}
              {sq && (
                <div className={`piece ${sq.player} ${sq.type}`}>
                  {sq.type === 'king' && <span className="crown">♛</span>}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
