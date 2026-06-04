import React from 'react';
import '../styles/history.css';

interface MoveHistoryProps {
  moves: Array<{ from: string; to: string }>;
}

export const MoveHistory: React.FC<MoveHistoryProps> = ({ moves }) => {
  return (
    <div className="move-history">
      <h2>Move History</h2>
      <div className="moves-list">
        {moves.length === 0 ? (
          <p className="empty">No moves yet</p>
        ) : (
          moves.map((move, index) => (
            <div key={index} className="move-item">
              <span className="move-number">{index + 1}.</span>
              <span className="move-notation">
                {move.from} → {move.to}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
