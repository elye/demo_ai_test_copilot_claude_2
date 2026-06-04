import { Move, Player } from "../../engine/types";
import { moveNotation, playerLabel } from "./util";

interface HistoryEntry {
  move: Move;
  player: Player;
}

interface MoveHistoryProps {
  history: HistoryEntry[];
}

export function MoveHistory({ history }: MoveHistoryProps) {
  return (
    <div className="history">
      <h2>Move History</h2>
      {history.length === 0 ? (
        <p className="muted">No moves yet.</p>
      ) : (
        <ol className="history-list">
          {history.map((entry, i) => (
            <li key={i} className={`history-item ${entry.player}`}>
              <span className="ply">{i + 1}.</span>
              <span className="who">{playerLabel(entry.player)}</span>
              <span className="notation">{moveNotation(entry.move)}</span>
              {entry.move.captures.length > 0 && (
                <span className="capture-badge">
                  ×{entry.move.captures.length}
                </span>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
