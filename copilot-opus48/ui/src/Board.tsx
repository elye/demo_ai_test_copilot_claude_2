import {
  type Board as BoardType,
  type Move,
  type Position,
  Piece,
  isKing,
  isRed,
} from '../../engine/board.js';

interface BoardProps {
  board: BoardType;
  selected: Position | null;
  legalTargets: Move[];
  lastMove: Move | null;
  canDrag: (pos: Position) => boolean;
  onSquareClick: (pos: Position) => void;
  onPieceDragStart: (pos: Position) => void;
  onSquareDrop: (pos: Position) => void;
}

function key(row: number, col: number): string {
  return `${row},${col}`;
}

export function BoardView({
  board,
  selected,
  legalTargets,
  lastMove,
  canDrag,
  onSquareClick,
  onPieceDragStart,
  onSquareDrop,
}: BoardProps) {
  const targetKeys = new Set(legalTargets.map((m) => key(m.to.row, m.to.col)));
  const lastFromKey = lastMove ? key(lastMove.from.row, lastMove.from.col) : null;
  const lastToKey = lastMove ? key(lastMove.to.row, lastMove.to.col) : null;

  return (
    <div className="board">
      {board.map((rowArr, row) =>
        rowArr.map((piece, col) => {
          const dark = (row + col) % 2 === 1;
          const k = key(row, col);
          const isSelected =
            selected != null && selected.row === row && selected.col === col;
          const isTarget = targetKeys.has(k);
          const isLast = k === lastFromKey || k === lastToKey;

          const classes = ['square', dark ? 'dark' : 'light'];
          if (isSelected) classes.push('selected');
          if (isTarget) classes.push('target');
          if (isLast) classes.push('last');

          return (
            <div
              key={k}
              className={classes.join(' ')}
              onClick={() => onSquareClick({ row, col })}
              onDragOver={(e) => {
                if (isTarget) e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                onSquareDrop({ row, col });
              }}
            >
              {isTarget && <span className="dot" />}
              {piece !== Piece.Empty && (
                <div
                  className={`piece ${isRed(piece) ? 'red' : 'black'} ${
                    isKing(piece) ? 'king' : ''
                  }`}
                  draggable={canDrag({ row, col })}
                  onDragStart={() => onPieceDragStart({ row, col })}
                >
                  {isKing(piece) ? '♔' : ''}
                </div>
              )}
            </div>
          );
        }),
      )}
    </div>
  );
}
