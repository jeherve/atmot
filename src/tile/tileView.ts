/**
 * The play view for the Web Tile build.
 *
 * A tile runs in a sandbox with no network, no popups and storage that is wiped
 * on every load (https://dasl.ing/tiles.html). So this view keeps only what
 * works offline: today's puzzle, the board, the keyboard and the share grid.
 * Saving results, the leaderboard and posting from the player's own repo all
 * need OAuth and the network, and stay on the full site. A host that can save
 * for the tile writes the finished game to the player's account instead
 * (./hostSave.ts). Links out of the tile are plain anchors, which the tile
 * runtime hands to its host to open.
 */
import { ORIGIN, WORD_LENGTH, puzzleNumberFor, type Lang } from '../config.js';
import { t } from '../i18n.js';
import { isAllowedGuess, accentedForm } from '../engine/words.js';
import { buildShareText, composeIntentUrl } from '../engine/share.js';
import { loadGame, applyGuess, isFinished, toGameResult, type GameState } from '../state/game.js';
import { el, mount, isEditableTarget } from '../ui/dom.js';
import { connectHost } from './hostSave.js';
import { toast } from '../ui/toast.js';
import { renderHeader } from '../ui/header.js';
import { renderBoard } from '../ui/board.js';
import { renderLegend } from '../ui/legend.js';
import { renderKeyboard } from '../ui/keyboard.js';
import { renderShareGrid, renderCountdown, stopCountdown } from '../ui/widgets.js';
import { colorBlindEnabled, setColorBlind } from '../ui/colorblind.js';
import type { Ctx } from '../ui/context.js';

const SITE_LABEL = new URL(ORIGIN).host;

let detachKeydown: (() => void) | null = null;

export function renderTileView(root: HTMLElement, initialLang: Lang): void {
  // The shared header only reads the language and switches it; there is no
  // session in a tile, so the sign-in members are inert.
  const ctx: Ctx = {
    lang: initialLang,
    session: null,
    handle: null,
    pendingRecord: null,
    setLang(lang) {
      ctx.lang = lang;
      start();
    },
    // The only in-app link a tile sees is the header wordmark: the tile is
    // already on its one view, so following it does nothing.
    navigate: () => {},
    rerender: () => start(),
    signInWith: async () => {},
    signOut: async () => {},
  };

  let state: GameState;
  let pending = '';
  let animateRow = -1;
  let puzzleNumber = 0;
  const main = el('main', {});
  let saveSlot: HTMLElement | null = null;
  const host = connectHost(() => renderSaveCard());

  function start(): void {
    stopCountdown();
    document.documentElement.lang = ctx.lang;
    puzzleNumber = puzzleNumberFor();
    state = loadGame(ctx.lang, puzzleNumber);
    pending = '';
    const shell = el('div', { class: 'shell' });
    mount(root, shell);
    mount(shell, renderHeader(ctx), main, renderTileFooter(ctx.lang, puzzleNumber));
    renderContent();
    root.removeAttribute('aria-busy');
  }

  function shakeActiveRow(): void {
    const node = main.querySelectorAll('.board-row')[state.guesses.length] as HTMLElement | undefined;
    if (!node) return;
    node.classList.add('row-shake');
    setTimeout(() => node.classList.remove('row-shake'), 400);
  }

  function submit(): void {
    if (isFinished(state)) return;
    if (pending.length < WORD_LENGTH) {
      toast(t(ctx.lang).notEnough);
      shakeActiveRow();
      return;
    }
    if (!isAllowedGuess(ctx.lang, pending)) {
      toast(t(ctx.lang).notInList);
      shakeActiveRow();
      return;
    }
    state = applyGuess(state, pending);
    pending = '';
    animateRow = state.guesses.length - 1;
    renderContent();
  }

  function typeLetter(ch: string): void {
    if (isFinished(state) || pending.length >= WORD_LENGTH || !/^[A-Za-z]$/.test(ch)) return;
    pending += ch.toUpperCase();
    renderBoardOnly();
  }

  function backspace(): void {
    if (isFinished(state)) return;
    pending = pending.slice(0, -1);
    renderBoardOnly();
  }

  function renderBoardOnly(): void {
    main.querySelector('.board')?.replaceWith(renderBoard(state, pending));
  }

  function resultsPanel(): HTMLElement {
    const s = t(ctx.lang);
    const result = toGameResult(state);
    const card = el('div', { class: 'card center' });

    card.append(el('h2', {}, state.status === 'won' ? s.won : s.lost));
    if (state.status === 'lost') {
      const accent = accentedForm(ctx.lang, state.answer);
      card.append(
        el(
          'p',
          { class: 'muted' },
          `${s.theWordWas} `,
          el('b', {}, accent ? `${state.answer} (${accent})` : state.answer),
        ),
      );
    }

    card.append(renderShareGrid(result.rows));
    card.append(
      el(
        'div',
        { class: 'result-actions', style: 'justify-content:center' },
        el(
          'a',
          { class: 'btn primary', href: composeIntentUrl(result), rel: 'noopener noreferrer' },
          s.postToBluesky,
        ),
        el(
          'button',
          {
            class: 'btn',
            type: 'button',
            onClick: () => {
              void copyText(buildShareText(result)).then((ok) => toast(ok ? s.copied : s.copyBlocked));
            },
          },
          s.copyResult,
        ),
      ),
    );
    saveSlot = el('div', { ariaLive: 'polite' });
    card.append(saveSlot);
    renderSaveCard();
    card.append(renderCountdown(ctx.lang));
    return card;
  }

  /** Save the game through the host when it can, or point to the full site. */
  function renderSaveCard(): void {
    if (!saveSlot || !isFinished(state)) return;
    const s = t(ctx.lang);
    const status = host.status(ctx.lang, puzzleNumber);
    const text = (copy: string, muted = false): HTMLElement =>
      el('p', { class: muted ? 'muted' : '', style: 'margin:0 0 10px' }, copy);
    const site = el('a', { class: 'btn', href: ORIGIN, rel: 'noopener noreferrer' }, s.tileOpenSite);
    // While a save is under way the button stays focusable (aria-disabled, not
    // disabled), so keyboard focus is not dropped as the card changes.
    const saveButton = (label: string, enabled: boolean): HTMLElement => {
      const button = el('button', { class: 'btn primary', type: 'button' }, label);
      if (enabled) button.addEventListener('click', () => host.save(toGameResult(state)));
      else button.setAttribute('aria-disabled', 'true');
      return button;
    };

    let children: Node[];
    if (status.phase === 'saved') {
      children = [text(s.tileSaved), text(s.tileSavedNext, true), site];
    } else if (status.phase === 'failed' && status.error === 'not-allowed') {
      children = [text(s.tileSaveNotAllowed), text(s.tileFullGame, true), site];
    } else if (status.phase === 'failed') {
      const why = status.error === 'declined' ? s.tileSaveDeclined : s.tileSaveFailed;
      children = [text(why), saveButton(s.tileSaveRetry, true)];
    } else if (status.phase === 'asking') {
      children = [text(s.tileSaveIntro, true), saveButton(s.tileSaveAsking, false)];
    } else if (status.phase === 'sent' || status.phase === 'saving') {
      children = [text(s.tileSaveIntro, true), saveButton(s.tileSaving, false)];
    } else if (host.canSave) {
      children = [text(s.tileSaveIntro, true), saveButton(s.tileSave, true)];
    } else {
      children = [text(s.tileFullGame, true), site];
    }

    // The card is rebuilt on every change: keep focus in it for keyboard users.
    const hadFocus = saveSlot.contains(document.activeElement);
    mount(saveSlot, el('div', { class: 'card', style: 'margin-top:14px;text-align:left' }, ...children));
    if (hadFocus) saveSlot.querySelector<HTMLElement>('button, a')?.focus();
  }

  function renderContent(): void {
    const children: Node[] = [renderBoard(state, pending, animateRow)];
    animateRow = -1;
    if (isFinished(state)) {
      children.push(resultsPanel());
    } else {
      children.push(
        renderLegend(ctx.lang),
        renderKeyboard(state, ctx.lang, { onLetter: typeLetter, onEnter: submit, onBackspace: backspace }),
      );
    }
    mount(main, ...children);
  }

  const onKey = (e: KeyboardEvent): void => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (isEditableTarget(e.target)) return;
    if (e.key === 'Enter') submit();
    else if (e.key === 'Backspace') backspace();
    else if (/^[a-zA-Z]$/.test(e.key)) typeLetter(e.key);
  };
  if (detachKeydown) detachKeydown();
  document.addEventListener('keydown', onKey);
  detachKeydown = () => document.removeEventListener('keydown', onKey);

  start();
}

function renderTileFooter(lang: Lang, puzzleNumber: number): HTMLElement {
  const s = t(lang);
  const cbToggle = el(
    'button',
    { class: 'cb-toggle', type: 'button', 'aria-pressed': String(colorBlindEnabled()), title: s.colorBlindMode },
    s.colorBlindMode,
  );
  cbToggle.addEventListener('click', () => {
    const next = !colorBlindEnabled();
    setColorBlind(next);
    cbToggle.setAttribute('aria-pressed', String(next));
  });

  return el(
    'footer',
    { class: 'status' },
    el('div', { class: 'line' }, el('span', {}, 'puzzle ', el('b', {}, `#${puzzleNumber}`), ` · ${lang}`)),
    el(
      'div',
      { class: 'line links', style: 'margin-top:6px' },
      cbToggle,
      el('span', { class: 'spacer' }),
      el('a', { href: ORIGIN, rel: 'noopener noreferrer' }, SITE_LABEL),
    ),
  );
}

/**
 * Copy text, falling back to a selection-based copy: a tile's host may not
 * grant the async clipboard to the tile's frame.
 */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall back below */
  }
  const area = el('textarea', { readonly: 'readonly', style: 'position:fixed;top:0;left:0;opacity:0' });
  area.value = text;
  document.body.append(area);
  area.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
