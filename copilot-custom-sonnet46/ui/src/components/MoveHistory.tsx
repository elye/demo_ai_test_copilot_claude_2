import React, { useEffect, useRef } from 'react';
import { Move } from '../engine-shim.js';

const COL_LETTERS = 'abcdefgh';

function formatPos(row: number, col: number): string {
  return `${COL_LETTERS[col]}${8 - row}`;
}

function formatMove(move: Move, index: number): string {
  const n = Math.floor(index / 2) + 1;
  const side = index % 2 === 0 ? '⬛' : '🔴';
  const from = formatPos(move.from.row, move.from.col);
  const to = formatPos(move.to.row, move.to.col);
  const capture = move.captures.length > 0 ? ` x${move.captures.length}` : '';
  return `${n}. ${side} ${from}→${to}${capture}`;
}

interface Props {
  history: Move[];
}

export function MoveHistory({ history }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [history.length]);

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>Move History</h3>
      <div style={styles.list}>
        {history.length === 0
          ? <span style={styles.empty}>No moves yet</span>
          : history.map((m, i) => (
            <div key={i} style={{ ...styles.entry, background: i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'transparent' }}>
              {formatMove(m, i)}
            </div>
          ))
        }
        <div ref={bottomRef} />
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: '16px 12px',
    minWidth: 200,
    maxWidth: 220,
    height: '100%',
    maxHeight: 580,
  },
  title: {
    fontSize: 14,
    fontWeight: 700,
    color: '#ccc',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  list: {
    overflowY: 'auto',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  entry: {
    fontSize: 12,
    padding: '3px 6px',
    borderRadius: 4,
    fontFamily: 'monospace',
    color: '#ddd',
  },
  empty: {
    color: '#666',
    fontSize: 12,
    fontStyle: 'italic',
  },
};
