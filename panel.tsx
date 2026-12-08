import type { PanelProps } from "@infinitary/contracts";
import { Button, MicroLabel } from "@infinitary/ui";
import type { KeyboardEvent, PointerEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./board.css";
import { asGame, type Direction, type Game, GOAL, newGame, play, SIZE } from "./game";

const KEYS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
  k: "up",
  j: "down",
  h: "left",
  l: "right",
};

/** How far a touch must travel, in pixels, to count as a swipe: the original game's 10. */
const SWIPE = 10;

const EMPTY: number[] = new Array<number>(SIZE * SIZE).fill(0);

function levelOf(value: number): number {
  return value === 0 ? 0 : Math.min(12, Math.round(Math.log2(value)));
}

/** A click moves the tiles toward the side of the board it lands nearest: the board's diagonals split it into four. */
function sideOf(box: DOMRect, x: number, y: number): Direction {
  const dx = (x - (box.left + box.width / 2)) / box.width;
  const dy = (y - (box.top + box.height / 2)) / box.height;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}

function grouped(value: number): string {
  return value.toLocaleString("en-US");
}

function asBest(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
}

export default function Panel({ store, asks, rail }: PanelProps) {
  const [game, setGame] = useState<Game | null>(null);
  const [best, setBest] = useState(0);
  const gameRef = useRef<Game | null>(null);
  const bestRef = useRef(0);
  const boardRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: number; x: number; y: number } | null>(null);

  const keepBest = useCallback(
    (score: number) => {
      if (score <= bestRef.current) return;
      bestRef.current = score;
      setBest(score);
      void store.set("best", score);
    },
    [store],
  );

  const apply = useCallback(
    (next: Game) => {
      gameRef.current = next;
      setGame(next);
      void store.set("game", next);
      keepBest(next.score);
    },
    [store, keepBest],
  );

  // The saved game and best score, then whatever another window saves after them.
  useEffect(() => {
    let live = true;
    const readBest = () =>
      void store.get("best").then((value) => {
        const stored = asBest(value);
        if (live && stored > bestRef.current) {
          bestRef.current = stored;
          setBest(stored);
        }
      });
    const readGame = (first: boolean) =>
      void store.get("game").then((value) => {
        if (!live) return;
        const stored = asGame(value);
        if (stored && stored.seq > (gameRef.current?.seq ?? -1)) {
          gameRef.current = stored;
          setGame(stored);
          keepBest(stored.score);
        } else if (first && !stored && !gameRef.current) {
          apply(newGame(0));
        }
      });
    readBest();
    readGame(true);
    const stop = store.subscribe((key) => {
      if (key === "best") readBest();
      if (key === "game") readGame(false);
    });
    return () => {
      live = false;
      stop();
    };
  }, [store, apply, keepBest]);

  const move = useCallback(
    (direction: Direction) => {
      const current = gameRef.current;
      if (!current) return;
      const next = play(current, direction);
      if (next !== current) apply(next);
    },
    [apply],
  );

  const restart = useCallback(() => {
    apply(newGame(gameRef.current?.seq ?? 0));
    boardRef.current?.focus();
  }, [apply]);

  // F6 into the panel lands on the board, ready for the arrow keys.
  useEffect(() => asks.onFocus(() => boardRef.current?.focus()), [asks]);

  // Folded, the header keeps the score.
  const score = game?.score ?? 0;
  useEffect(() => {
    if (!rail) return;
    const parts = [];
    if (score > 0) parts.push({ text: `Score ${grouped(score)}` });
    if (best > 0) parts.push({ text: `Best ${grouped(best)}` });
    rail.summarize(parts.length > 0 ? parts : null);
  }, [rail, score, best]);

  // As in the original game: the arrow keys, H J K L and W A S D move, and R starts over.
  // Heard anywhere in the panel, so the keys work from the New game button too.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === "r") {
      event.preventDefault();
      restart();
      return;
    }
    const direction = KEYS[key];
    if (!direction) return;
    event.preventDefault();
    move(direction);
  };

  // A swipe moves the way it travelled, as in the original game; beyond the original, a click or tap
  // that barely travels moves the tiles toward the side of the board it lands nearest.
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // A pointer the page cannot capture still ends on the board.
    }
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = press.current;
    press.current = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) <= SWIPE) {
      move(sideOf(event.currentTarget.getBoundingClientRect(), start.x, start.y));
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
    else move(dy > 0 ? "down" : "up");
  };

  const board = game?.board ?? EMPTY;
  const over = game?.over ?? false;
  const won = game?.won ?? false;
  const foot = over
    ? "No moves left."
    : won
      ? `${GOAL} reached. Play on for a higher tile.`
      : "Arrow keys, H J K L or click a side. R restarts.";

  return (
    <div className="g2048" onKeyDown={onKeyDown}>
      <style>{styles}</style>
      <div className="g2048-head">
        <div className="g2048-stat">
          <MicroLabel>Score</MicroLabel>
          <span className="g2048-number">{grouped(score)}</span>
        </div>
        <div className="g2048-stat">
          <MicroLabel>Best</MicroLabel>
          <span className="g2048-number" data-quiet="">
            {grouped(Math.max(best, score))}
          </span>
        </div>
        <span className="g2048-new">
          <Button variant={over ? "primary" : "secondary"} size="sm" onClick={restart}>
            New game
          </Button>
        </span>
      </div>
      <div
        ref={boardRef}
        className="g2048-board"
        data-over={over ? "" : undefined}
        tabIndex={0}
        role="application"
        aria-roledescription="game board"
        aria-label="2048 board. Use the arrow keys or H J K L, or click near a side, to slide the tiles; R starts over."
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          press.current = null;
        }}
      >
        {board.map((value, index) => (
          <div
            key={index}
            className="g2048-cell"
            data-level={value === 0 ? undefined : levelOf(value)}
            data-digits={value === 0 ? undefined : String(value).length}
          >
            {value === 0 ? "" : value}
          </div>
        ))}
      </div>
      <p className="g2048-foot" data-state={over || won ? "" : undefined}>
        {foot}
      </p>
      <span className="g2048-hidden" aria-live="polite">
        {`Score ${grouped(score)}.${over ? " No moves left." : ""}`}
      </span>
    </div>
  );
}
