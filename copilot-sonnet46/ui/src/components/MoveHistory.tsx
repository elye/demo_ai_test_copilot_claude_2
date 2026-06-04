import React from 'react';
import { Move } from '../types';
import './MoveHistory.css';

interface Props {
  moves: Move[];
}

function moveToStr(move: Move, idx: number): string {
  const from = `${String.fromCharCode(65 + move.from.col)}${8 - move.from.row}`;
  const to = `${String.fromCharCode(65 + move.to.col)}${8 - move.to.row}`;
  const cap = move.captures.length > 0 ? ` ×${move.captures.length}` : '';
  return `${idx + 1}. ${from}→${to}${cap}`;
}

export default function MoveHistory({ moves }: Props) {
  const listRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [moves]);

  return (
    <div className="history">
      <h3>Move History</h3>
      <div className="history-list" ref={listRef}>
        {moves.length === 0
          ? <span className="empty">No moves yet</span>
          : moves.map((m, i) => (
              <div key={i} className={`history-item ${i % 2 === 0 ? 'red-move' : 'black-move'}`}>
                {moveToStr(m, i)}
              </div>
            ))
        }
      </div>
    </div>
  );
}
