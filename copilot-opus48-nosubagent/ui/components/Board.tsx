import { Board as GameBoard, isPlayable, toIdx } from "../../engine/board";
import { pieceAt } from "./util";

interface BoardProps {
  board: GameBoard;
  selected: number | null;
  legalTargets: Set<number>;
  lastMove: { from: number; to: number } | null;
  interactive: boolean;
  onSquareClick: (idx: number) => void;
  onPieceDragStart: (idx: number) => void;
  onSquareDrop: (idx: number) => void;
}

export function BoardView({
  board,
  selected,
  legalTargets,
  lastMove,
  interactive,
  onSquareClick,
  onPieceDragStart,
  onSquareDrop,
}: BoardProps) {
  const rows = [];
  for (let row = 0; row < 8; row++) {
    const cells = [];
    for (let col = 0; col < 8; col++) {
      const idx = toIdx(row, col);
      const playable = isPlayable(row, col);
      const piece = pieceAt(board, idx);
      const isSelected = selected === idx;
      const isTarget = legalTargets.has(idx);
      const isLast = lastMove && (lastMove.from === idx || lastMove.to === idx);

      const classes = ["square", playable ? "dark" : "light"];
      if (isSelected) classes.push("selected");
      if (isTarget) classes.push("target");
      if (isLast) classes.push("last-move");

      cells.push(
        <div
          key={idx}
          className={classes.join(" ")}
          onClick={() => playable && onSquareClick(idx)}
          onDragOver={(e) => {
            if (isTarget) e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (isTarget) onSquareDrop(idx);
          }}
        >
          {isTarget && <span className="target-dot" />}
          {piece && (
            <div
              className={`piece ${piece.player}${piece.king ? " king" : ""}`}
              draggable={interactive}
              onDragStart={() => onPieceDragStart(idx)}
              title={piece.king ? "King" : "Man"}
            >
              {piece.king ? "♛" : ""}
            </div>
          )}
        </div>,
      );
    }
    rows.push(
      <div className="board-row" key={row}>
        {cells}
      </div>,
    );
  }

  return <div className="board">{rows}</div>;
}
