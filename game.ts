// The rules of 2048 on a 4 x 4 board, kept free of React so they can be tested on their own.

export const SIZE = 4;
export const GOAL = 2048;

/** Sixteen cells, row by row; 0 is an empty cell. */
export type Board = number[];

export type Direction = "up" | "down" | "left" | "right";

export type Game = {
  board: Board;
  score: number;
  /** The board has held a 2048 tile; play goes on. */
  won: boolean;
  /** No move changes the board. */
  over: boolean;
  /** Counts every move and new game, so a stored copy can be told from an older one. */
  seq: number;
};

export type Slide = { board: Board; gained: number; moved: boolean };

/** The cell indexes of each line, ordered toward the side the tiles slide to. */
function linesFor(direction: Direction): number[][] {
  const lines: number[][] = [];
  for (let a = 0; a < SIZE; a++) {
    const line: number[] = [];
    for (let b = 0; b < SIZE; b++) {
      switch (direction) {
        case "left":
          line.push(a * SIZE + b);
          break;
        case "right":
          line.push(a * SIZE + (SIZE - 1 - b));
          break;
        case "up":
          line.push(b * SIZE + a);
          break;
        case "down":
          line.push((SIZE - 1 - b) * SIZE + a);
          break;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** Slides one line toward its start; each tile merges at most once per move. */
export function slideLine(line: number[]): { line: number[]; gained: number } {
  const tiles = line.filter((value) => value !== 0);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (i + 1 < tiles.length && tiles[i] === tiles[i + 1]) {
      const merged = tiles[i] * 2;
      out.push(merged);
      gained += merged;
      i++;
    } else {
      out.push(tiles[i]);
    }
  }
  while (out.length < line.length) out.push(0);
  return { line: out, gained };
}

export function slide(board: Board, direction: Direction): Slide {
  const next = board.slice();
  let gained = 0;
  for (const indexes of linesFor(direction)) {
    const result = slideLine(indexes.map((index) => board[index]));
    gained += result.gained;
    indexes.forEach((index, i) => {
      next[index] = result.line[i];
    });
  }
  const moved = next.some((value, index) => value !== board[index]);
  return { board: next, gained, moved };
}

export function canMove(board: Board): boolean {
  for (let index = 0; index < board.length; index++) {
    const value = board[index];
    if (value === 0) return true;
    const col = index % SIZE;
    if (col < SIZE - 1 && board[index + 1] === value) return true;
    if (index + SIZE < board.length && board[index + SIZE] === value) return true;
  }
  return false;
}

/** Puts a 2 (nine times in ten) or a 4 in a random empty cell. */
export function addTile(board: Board, random: () => number = Math.random): Board {
  const empty = board.flatMap((value, index) => (value === 0 ? [index] : []));
  if (empty.length === 0) return board;
  const next = board.slice();
  next[empty[Math.floor(random() * empty.length)]] = random() < 0.9 ? 2 : 4;
  return next;
}

export function newGame(seq: number, random: () => number = Math.random): Game {
  const board = addTile(addTile(new Array<number>(SIZE * SIZE).fill(0), random), random);
  return { board, score: 0, won: false, over: false, seq: seq + 1 };
}

/** One move: the game unchanged when the tiles cannot slide that way. */
export function play(game: Game, direction: Direction, random: () => number = Math.random): Game {
  if (game.over) return game;
  const result = slide(game.board, direction);
  if (!result.moved) return game;
  const board = addTile(result.board, random);
  return {
    board,
    score: game.score + result.gained,
    won: game.won || board.some((value) => value >= GOAL),
    over: !canMove(board),
    seq: game.seq + 1,
  };
}

function isTile(value: unknown): value is number {
  return typeof value === "number" && (value === 0 || (Number.isInteger(value) && value >= 2 && (value & (value - 1)) === 0));
}

/** A stored game, or null when the stored value is not one. */
export function asGame(value: unknown): Game | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const board = record.board;
  if (!Array.isArray(board) || board.length !== SIZE * SIZE || !board.every(isTile)) return null;
  const score = typeof record.score === "number" && record.score >= 0 ? record.score : 0;
  const seq = typeof record.seq === "number" ? record.seq : 0;
  return {
    board: board.slice(),
    score,
    won: record.won === true || board.some((tile) => tile >= GOAL),
    over: !canMove(board),
    seq,
  };
}
