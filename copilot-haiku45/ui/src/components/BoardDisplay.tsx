import React from 'react';
import { BoardState, Move, Position } from '../../../engine/types';
import '../styles/board.css';

interface BoardDisplayProps {
  board: BoardState;
  selectedPiece: Position | null;
  legalMoves: Move[];
  onPieceClick: (row: number, col: number) => void;
  onSquareClick: (row: number, col: number) => void;
}

export const BoardDisplay: React.FC<BoardDisplayProps> = ({
  board,
  selectedPiece,
  legalMoves,
  onPieceClick,
  onSquareClick,
}) => {
  const isLegalMove = (row: number, col: number): boolean => {
    return legalMoves.some(m => m.to.row === row && m.to.col === col);
  };

  const isSelected = (row: number, col: number): boolean => {
    return selectedPiece?.row === row && selectedPiece?.col === col;
  };

  return (
    <div className="board">
      {board.pieces.map((row, rowIndex) =>
        row.map((piece, colIndex) => {
          const isPlayable = (rowIndex + colIndex) % 2 === 1;
          const selected = isSelected(rowIndex, colIndex);
          const legal = isLegalMove(rowIndex, colIndex);

          return (
            <div
              key={`${rowIndex}-${colIndex}`}
              className={`square ${isPlayable ? 'playable' : 'non-playable'} ${selected ? 'selected' : ''} ${legal ? 'legal-move' : ''}`}
              onClick={() => {
                if (piece) {
                  onPieceClick(rowIndex, colIndex);
                } else {
                  onSquareClick(rowIndex, colIndex);
                }
              }}
            >
              {piece && (
                <div className={`piece player-${piece.player} ${piece.type}`}>
                  {piece.type === 'king' && '♔'}
                </div>
              )}
              {legal && <div className="legal-indicator"></div>}
            </div>
          );
        })
      )}
    </div>
  );
};
