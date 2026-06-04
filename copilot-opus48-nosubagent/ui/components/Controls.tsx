import { Player } from "../../engine/types";
import { strategyNames } from "../../engine/strategies";
import { HUMAN, playerLabel } from "./util";

interface ControlsProps {
  redName: string;
  blackName: string;
  playing: boolean;
  gameOver: boolean;
  currentPlayer: Player;
  thinking: boolean;
  onSelectStrategy: (side: Player, name: string) => void;
  onPlayPause: () => void;
  onReset: () => void;
  onStep: () => void;
}

const OPTIONS = [HUMAN, ...strategyNames];

export function Controls({
  redName,
  blackName,
  playing,
  gameOver,
  currentPlayer,
  thinking,
  onSelectStrategy,
  onPlayPause,
  onReset,
  onStep,
}: ControlsProps) {
  return (
    <div className="controls">
      <div className="player-pickers">
        <PlayerPicker
          side="red"
          value={redName}
          active={currentPlayer === "red"}
          onChange={(name) => onSelectStrategy("red", name)}
        />
        <PlayerPicker
          side="black"
          value={blackName}
          active={currentPlayer === "black"}
          onChange={(name) => onSelectStrategy("black", name)}
        />
      </div>

      <div className="buttons">
        <button onClick={onPlayPause} disabled={gameOver}>
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        <button onClick={onStep} disabled={gameOver || playing}>
          ⏭ Step
        </button>
        <button onClick={onReset}>↺ Reset</button>
      </div>

      <div className="status">
        {gameOver ? (
          <span className="muted">Game over.</span>
        ) : thinking ? (
          <span>{playerLabel(currentPlayer)} is thinking…</span>
        ) : (
          <span>{playerLabel(currentPlayer)} to move</span>
        )}
      </div>
    </div>
  );
}

function PlayerPicker({
  side,
  value,
  active,
  onChange,
}: {
  side: Player;
  value: string;
  active: boolean;
  onChange: (name: string) => void;
}) {
  return (
    <label className={`picker ${side}${active ? " active" : ""}`}>
      <span className="picker-label">
        <span className={`dot ${side}`} /> {playerLabel(side)}
      </span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {OPTIONS.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
