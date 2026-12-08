import { describe, it, expect } from 'vitest';
import { applyHostMessage, writeRecordMessage, type HostState } from '../src/tile/hostSave.js';

const waiting: HostState = { canSave: false, saves: { 'en-42': { phase: 'sent' } } };

describe('applyHostMessage', () => {
  // The host is not the tile's code: only a save the tile asked for can change,
  // and only into states the card knows how to show.
  it.each([
    ['offers to save result records', { kind: 'can-save', collections: ['bzh.herve.atmot.result'] }, { ...waiting, canSave: true }],
    ['offers to save something else', { kind: 'can-save', collections: ['social.mu.advent.door'] }, null],
    [
      'is asking the player',
      { kind: 'write-record-status', id: 'en-42', state: 'asking' },
      { canSave: false, saves: { 'en-42': { phase: 'asking' } } },
    ],
    ['answers a save the tile never asked for', { kind: 'write-record-result', id: 'fr-42', ok: true }, null],
    ['answers for a built-in property name', { kind: 'write-record-result', id: 'toString', ok: true }, null],
    [
      'saves, naming a handle that is not one',
      { kind: 'write-record-result', id: 'en-42', ok: true, handle: '<img src=x>' },
      { canSave: false, saves: { 'en-42': { phase: 'saved' } } },
    ],
    [
      'fails with an error it made up',
      { kind: 'write-record-result', id: 'en-42', ok: false, error: 'nope' },
      { canSave: false, saves: { 'en-42': { phase: 'failed', error: 'failed' } } },
    ],
  ])('when the host %s', (_label, message, expected) => {
    expect(applyHostMessage(waiting, message)).toStrictEqual(expected);
  });
});

describe('writeRecordMessage', () => {
  // What leaves the tile: the result record under its write-once key, colours
  // only, never a letter of the guesses or the answer.
  it('asks for the result record under its write-once key', () => {
    const message = writeRecordMessage(
      { lang: 'fr', puzzleNumber: 7, solved: true, guessCount: 2, rows: [['absent', 'present', 'correct', 'absent', 'absent'], ['correct', 'correct', 'correct', 'correct', 'correct']] },
      '2026-06-29T10:00:00.000Z',
    );
    expect(message).toStrictEqual({
      kind: 'write-record',
      id: 'fr-7',
      action: 'create',
      collection: 'bzh.herve.atmot.result',
      rkey: 'fr-7',
      record: {
        $type: 'bzh.herve.atmot.result',
        lang: 'fr',
        puzzleNumber: 7,
        puzzleDate: '2026-06-29T00:00:00.000Z',
        solved: true,
        guessCount: 2,
        grid: [{ row: 'BYGBB' }, { row: 'GGGGG' }],
        puzzleTarget: 'https://atmot.herve.bzh/p/fr/7',
        createdAt: '2026-06-29T10:00:00.000Z',
      },
    });
  });
});
