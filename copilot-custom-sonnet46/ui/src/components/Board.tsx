import React from 'react';
import { Board as BoardType, Move, Position } from '../engine-shim.js';

interface Props {
  board: BoardType;
  selectedSquare: Position | null;
  legalMoves: Move[];
  onSquareClick: (row: number, col: number) => void;
}

export function Board({ board, selectedSquare, legalMoves, onSquareClick }: Props) {
  const legalDests = new Set(legalMoves.map(m => `${m.to.row},${m.to.col}`));

  return (
    <div style={styles.boardContainer}>
      {board.map((row, rIdx) =>
        row.map((square, cIdx) => {
          const isDark = (rIdx + cIdx) % 2 === 1;
          const isSelected = selectedSquare?.row === rIdx && selectedSquare?.col === cIdx;
          const isLegal = legalDests.has(`${rIdx},${cIdx}`);

          let bg = isDark ? '#769656' : '#eeeed2';
          if (isSelected) bg = '#f6f669';
          if (isLegal && isDark) bg = '#baca44';

          return (
            <div
              key={`${rIdx}-${cIdx}`}
              onClick={() => isDark ? onSquareClick(rIdx, cIdx) : undefined}
              style={{
                ...styles.square,
                background: bg,
                cursor: isDark ? 'pointer' : 'default',
              }}
            >
              {isLegal && !square && (
                <div style={styles.legalDot} />
              )}
              {square && (
                <div
                  style={{
                    ...styles.piece,
                    background: square.color === 'black'
                      ? 'radial-gradient(circle at 35% 35%, #555, #111)'
                      : 'radial-gradient(circle at 35% 35%, #ff9999, #cc0000)',
                    boxShadow: square.color === 'black'
                      ? '0 3px 8px rgba(0,0,0,0.6)'
                      : '0 3px 8px rgba(180,0,0,0.4)',
                  }}
                >
                  {square.type === 'king' && (
                    <span style={styles.crown}>♛</span>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  boardContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(8, 72px)',
    gridTemplateRows: 'repeat(8, 72px)',
    border: '3px solid #4a4a4a',
    borderRadius: 4,
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
  },
  square: {
    width: 72,
    height: 72,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    transition: 'background 0.15s',
  },
  piece: {
    width: 56,
    height: 56,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '2px solid rgba(255,255,255,0.2)',
    userSelect: 'none',
    cursor: 'grab',
  },
  crown: {
    fontSize: 22,
    color: 'rgba(255,215,0,0.9)',
    lineHeight: 1,
  },
  legalDot: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: '50%',
    background: 'rgba(0,0,0,0.3)',
    pointerEvents: 'none',
  },
};
