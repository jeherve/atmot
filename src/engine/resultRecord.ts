/**
 * The `bzh.herve.atmot.result` record, built from a finished game.
 *
 * Kept free of network and OAuth code so the Web Tile can build the same record
 * the full site writes, and hand it to a host that saves it (src/tile/hostSave.ts).
 */
import { puzzleTarget, puzzleDateTime, type Lang } from '../config.js';
import { TILE_CODE, type GameResult, type TileState } from './types.js';

export interface ResultRecord {
  $type: 'bzh.herve.atmot.result';
  lang: string;
  puzzleNumber: number;
  puzzleDate: string;
  solved: boolean;
  guessCount?: number;
  grid: Array<{ row: string }>;
  puzzleTarget: string;
  createdAt: string;
}

/** Encode tile rows as the compact `{ row: "GYBBB" }` form (colours only). */
function encodeGrid(rows: TileState[][]): Array<{ row: string }> {
  return rows.map((states) => ({ row: states.map((s) => TILE_CODE[s]).join('') }));
}

export function buildResultRecord(result: GameResult, createdAt: string): ResultRecord {
  const rec: ResultRecord = {
    $type: 'bzh.herve.atmot.result',
    lang: result.lang,
    puzzleNumber: result.puzzleNumber,
    puzzleDate: puzzleDateTime(result.puzzleNumber),
    solved: result.solved,
    grid: encodeGrid(result.rows),
    puzzleTarget: puzzleTarget(result.lang as Lang, result.puzzleNumber),
    createdAt,
  };
  if (result.solved && result.guessCount != null) rec.guessCount = result.guessCount;
  return rec;
}
