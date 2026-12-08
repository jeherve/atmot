/**
 * Saving a finished game through the app that hosts the tile.
 *
 * A tile cannot sign in or reach the network, so it asks its host to write the
 * result record to the player's own account. The messages are the convention
 * mu advent, Raku and Cosmic Junkyard share, sent over the Web Tiles data
 * channel (https://dasl.ing/tp-data.html):
 *
 *   tile → host  { kind: 'hello', v: 1, tile: 'atmot' }
 *   host → tile  { kind: 'can-save', collections: [...] }   only from a host that can save
 *   tile → host  { kind: 'write-record', id, action: 'create', collection, rkey, record }
 *   host → tile  { kind: 'write-record-status', id, state: 'asking' | 'saving' }
 *   host → tile  { kind: 'write-record-result', id, ok: true, handle? } or { …, ok: false, error }
 *
 * The record holds colours only, never a letter, like every result record.
 * Nothing the host sends is trusted beyond what is shown to the player.
 * See DECISIONS.md #25.
 */
import { COLLECTION, resultRkey, type Lang } from '../config.js';
import { buildResultRecord } from '../engine/resultRecord.js';
import type { GameResult } from '../engine/types.js';

/** Served at every tile's origin by the tile loader. */
const DATA_CHANNEL = '/.well-known/web-tiles/data.js';

/** How long a save may go without any answer from the host before it is given up. */
const NO_ANSWER_MS = 15_000;

export type SaveError = 'declined' | 'not-allowed' | 'invalid' | 'failed';
const SAVE_ERRORS: readonly string[] = ['declined', 'not-allowed', 'invalid', 'failed'];

export type SaveStatus =
  | { phase: 'idle' }
  | { phase: 'sent' }
  | { phase: 'asking' }
  | { phase: 'saving' }
  | { phase: 'saved'; handle?: string }
  | { phase: 'failed'; error: SaveError };

export interface HostState {
  /** A host said it can save result records for this tile. */
  canSave: boolean;
  /** Save status by request id (the result's record key). */
  saves: Record<string, SaveStatus>;
}

export const initialHostState: HostState = { canSave: false, saves: {} };

const HANDLE = /^[a-z0-9][a-z0-9.-]{0,252}$/i;

/**
 * The state after a message from the host, or null when the message changes
 * nothing (unknown, malformed, or about a save this tile never asked for).
 */
export function applyHostMessage(state: HostState, msg: unknown): HostState | null {
  if (!msg || typeof msg !== 'object') return null;
  const m = msg as Record<string, unknown>;

  if (m.kind === 'can-save') {
    const ok = Array.isArray(m.collections) && m.collections.includes(COLLECTION.result);
    return ok && !state.canSave ? { ...state, canSave: true } : null;
  }

  if (typeof m.id !== 'string') return null;
  const current = Object.hasOwn(state.saves, m.id) ? state.saves[m.id] : undefined;
  if (!current || current.phase === 'idle' || current.phase === 'saved') return null;

  let next: SaveStatus | null = null;
  if (m.kind === 'write-record-status' && (m.state === 'asking' || m.state === 'saving')) {
    next = { phase: m.state };
  } else if (m.kind === 'write-record-result' && m.ok === true) {
    next = typeof m.handle === 'string' && HANDLE.test(m.handle) ? { phase: 'saved', handle: m.handle } : { phase: 'saved' };
  } else if (m.kind === 'write-record-result') {
    const error = typeof m.error === 'string' && SAVE_ERRORS.includes(m.error) ? (m.error as SaveError) : 'failed';
    next = { phase: 'failed', error };
  }
  return next ? { ...state, saves: { ...state.saves, [m.id]: next } } : null;
}

/** The message asking the host to save a finished game. */
export function writeRecordMessage(result: GameResult, createdAt: string): Record<string, unknown> {
  const rkey = resultRkey(result.lang, result.puzzleNumber);
  return {
    kind: 'write-record',
    id: rkey,
    action: 'create',
    collection: COLLECTION.result,
    rkey,
    record: buildResultRecord(result, createdAt),
  };
}

interface DataChannel {
  addDataHandler(handler: (payload: unknown) => void): void;
  listen(): void;
  sendData(payload: unknown): void;
}

export interface HostSave {
  readonly canSave: boolean;
  status(lang: Lang, puzzleNumber: number): SaveStatus;
  save(result: GameResult): void;
}

/**
 * Open the data channel and say hello. `onChange` runs whenever what the host
 * offers, or a save's status, changes. Without a host (a plain page, the dev
 * server), nothing is offered and the tile plays as it always did.
 */
export function connectHost(onChange: () => void): HostSave {
  let state = initialHostState;
  let send: ((payload: unknown) => void) | null = null;

  const update = (next: HostState | null): void => {
    if (!next) return;
    state = next;
    onChange();
  };

  void (async () => {
    try {
      const channel = (await import(/* @vite-ignore */ DATA_CHANNEL)) as DataChannel;
      channel.addDataHandler((payload) => update(applyHostMessage(state, payload)));
      channel.listen();
      send = (payload) => channel.sendData(payload);
      send({ kind: 'hello', v: 1, tile: 'atmot' });
    } catch {
      /* no tile loader: no host to save through */
    }
  })();

  return {
    get canSave() {
      return state.canSave && send !== null;
    },
    status(lang, puzzleNumber) {
      return state.saves[resultRkey(lang, puzzleNumber)] ?? { phase: 'idle' };
    },
    save(result) {
      if (!send || !state.canSave) return;
      const message = writeRecordMessage(result, new Date().toISOString());
      const id = message.id as string;
      const phase = state.saves[id]?.phase;
      if (phase && phase !== 'idle' && phase !== 'failed') return;
      update({ ...state, saves: { ...state.saves, [id]: { phase: 'sent' } } });
      send(message);
      setTimeout(() => {
        if (state.saves[id]?.phase === 'sent') {
          update({ ...state, saves: { ...state.saves, [id]: { phase: 'failed', error: 'failed' } } });
        }
      }, NO_ANSWER_MS);
    },
  };
}
