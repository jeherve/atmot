import type { Lang } from './config.js';
import type { TileState } from './engine/types.js';

/** A worked example shown in the "How to play" modal: a sample word with one
 *  tile highlighted in a given state, plus a caption explaining that state. */
export interface HowToExample {
  word: string;
  /** Index (0–4) of the highlighted tile within `word`. */
  index: number;
  state: TileState;
  caption: string;
}

/** UI copy, per language. Keys are stable; values are end-user facing. */
interface Strings {
  tagline: string;
  play: string;
  howToTitle: string;
  howTo: string[];
  howToExamples: HowToExample[];
  helpOpen: string;
  helpClose: string;
  helpColorBlindHint: string;
  colorBlindMode: string;
  legendCorrect: string;
  legendPresent: string;
  legendAbsent: string;
  signIn: string;
  signInPrompt: string;
  signInPlaceholder: string;
  signInCta: string;
  signingIn: string;
  signOut: string;
  enterGuess: string;
  notInList: string;
  notEnough: string;
  alreadyPlayed: string;
  won: string;
  lost: string;
  theWordWas: string;
  shareToAtproto: string;
  shareEditTitle: string;
  shareMessageLabel: string;
  shareLockedNote: string;
  postShare: string;
  cancel: string;
  shared: string;
  sharing: string;
  copyResult: string;
  copied: string;
  /** The clipboard is unavailable (e.g. inside a sandboxed tile). */
  copyBlocked: string;
  /** Opens the Bluesky composer prefilled with the share text (tile build). */
  postToBluesky: string;
  /** Tile build, no host can save: the game is not kept, the full site keeps it. */
  tileFullGame: string;
  tileOpenSite: string;
  /** Tile build, the host can save the result to the player's account. */
  tileSaveIntro: string;
  tileSave: string;
  tileSaving: string;
  /** The host is asking the player whether to save. */
  tileSaveAsking: string;
  tileSaved: string;
  /** After a save: the streak and leaderboard are on the full site. */
  tileSavedNext: string;
  tileSaveDeclined: string;
  tileSaveNotAllowed: string;
  tileSaveFailed: string;
  tileSaveRetry: string;
  savedToPds: string;
  savingToPds: string;
  /** Prefix for a failed result write; the PDS's own reason is appended. */
  saveFailed: string;
  /** Prefix for a failed share post; the PDS's own reason is appended. */
  shareFailed: string;
  /** Shown when a write failed because the session is no longer valid. */
  sessionExpired: string;
  signInToSave: string;
  statsTitle: string;
  played: string;
  winPct: string;
  curStreak: string;
  maxStreak: string;
  guessDist: string;
  nextPuzzle: string;
  todaysResults: string;
  players: string;
  solved: string;
  avgGuesses: string;
  sharedGrids: string;
  noSharedYet: string;
  leaderboardEmpty: string;
  constellationDown: string;
  backToGame: string;
  langName: string;
  about: string;
  profile: string;
}

const EN: Strings = {
  tagline: 'a daily word game on atproto',
  play: 'Play',
  howToTitle: 'How to play',
  howTo: [
    'Guess the 5-letter word in 6 tries.',
    'Each guess must be a real word.',
    'After each guess, the tiles change colour to show how close you were.',
  ],
  howToExamples: [
    { word: 'CRANE', index: 0, state: 'correct', caption: 'C is in the word and in the right spot.' },
    { word: 'TABLE', index: 1, state: 'present', caption: 'A is in the word but in the wrong spot.' },
    { word: 'MOIST', index: 0, state: 'absent', caption: 'M is not in the word.' },
  ],
  helpOpen: 'How to play',
  helpClose: 'Close',
  helpColorBlindHint: 'Colour-blind? Turn on “Colour-blind mode” in the footer to add a symbol to each tile.',
  colorBlindMode: 'Colour-blind mode',
  legendCorrect: 'Right spot',
  legendPresent: 'Wrong spot',
  legendAbsent: 'Not in word',
  signIn: 'Sign in',
  signInPrompt: 'Sign in with your atproto handle to save your streak and share results.',
  signInPlaceholder: 'you.bsky.social or you.com',
  signInCta: 'Continue',
  signingIn: 'Redirecting…',
  signOut: 'Sign out',
  enterGuess: 'Type your guess',
  notInList: 'Not in word list',
  notEnough: 'Not enough letters',
  alreadyPlayed: 'You already played today',
  won: 'Solved!',
  lost: 'Out of guesses',
  theWordWas: 'The word was',
  shareToAtproto: 'Share to atproto',
  shareEditTitle: 'Customise your post',
  shareMessageLabel: 'Your message',
  shareLockedNote: 'Your grid and link stay attached so your result still counts on the leaderboard.',
  postShare: 'Post',
  cancel: 'Cancel',
  shared: 'Shared ✓',
  sharing: 'Sharing…',
  copyResult: 'Copy grid',
  copied: 'Copied ✓',
  copyBlocked: 'Copying is blocked here. Select the grid to copy it.',
  postToBluesky: 'Post on Bluesky',
  tileFullGame: 'Games played here aren’t saved. Play on the full site to keep your streak and see today’s leaderboard.',
  tileOpenSite: 'Open atmot.herve.bzh',
  tileSaveIntro: 'Save this game to your account to keep your streak.',
  tileSave: 'Save to my account',
  tileSaving: 'Saving…',
  tileSaveAsking: 'Waiting for your go-ahead…',
  tileSaved: 'Saved to your account ✓',
  tileSavedNext: 'Your streak and today’s leaderboard are on the full site.',
  tileSaveDeclined: 'Not saved.',
  tileSaveNotAllowed: 'This app can’t save AT Mot games.',
  tileSaveFailed: 'This game couldn’t be saved.',
  tileSaveRetry: 'Try again',
  savedToPds: 'Saved to your PDS ✓',
  savingToPds: 'Saving to your PDS…',
  saveFailed: 'Your PDS refused to save this result —',
  shareFailed: 'Your PDS refused to post this share —',
  sessionExpired: 'Your session expired. Sign in again to save this result.',
  signInToSave: 'Sign in to save & share',
  statsTitle: 'Your stats',
  played: 'Played',
  winPct: 'Win %',
  curStreak: 'Streak',
  maxStreak: 'Max streak',
  guessDist: 'Guess distribution',
  nextPuzzle: 'Next puzzle in',
  todaysResults: 'Results',
  players: 'players',
  solved: 'solved',
  avgGuesses: 'avg. guesses',
  sharedGrids: 'Shared on atproto',
  noSharedYet: 'No grids shared for this puzzle yet.',
  leaderboardEmpty: 'No results indexed yet for this puzzle.',
  constellationDown: 'Live stats are unavailable right now — the index may be catching up.',
  backToGame: 'Back to today’s game',
  langName: 'English',
  about: 'About',
  profile: '@jeremy.herve.bzh on Bluesky',
};

const FR: Strings = {
  tagline: 'le mot du jour sur atproto',
  play: 'Jouer',
  howToTitle: 'Comment jouer',
  howTo: [
    'Devinez le mot de 5 lettres en 6 essais.',
    'Chaque proposition doit être un vrai mot.',
    'Après chaque essai, les cases changent de couleur pour montrer votre progression.',
  ],
  howToExamples: [
    { word: 'PORTE', index: 0, state: 'correct', caption: 'Le P est dans le mot et bien placé.' },
    { word: 'TABLE', index: 1, state: 'present', caption: 'Le A est dans le mot mais mal placé.' },
    { word: 'MOULE', index: 0, state: 'absent', caption: 'Le M n’est pas dans le mot.' },
  ],
  helpOpen: 'Comment jouer',
  helpClose: 'Fermer',
  helpColorBlindHint: 'Daltonien ? Activez le « Mode daltonien » dans le pied de page pour ajouter un symbole à chaque case.',
  colorBlindMode: 'Mode daltonien',
  legendCorrect: 'Bien placée',
  legendPresent: 'Mal placée',
  legendAbsent: 'Absente',
  signIn: 'Se connecter',
  signInPrompt: 'Connectez-vous avec votre identifiant atproto pour enregistrer votre série et partager vos résultats.',
  signInPlaceholder: 'vous.bsky.social ou vous.fr',
  signInCta: 'Continuer',
  signingIn: 'Redirection…',
  signOut: 'Se déconnecter',
  enterGuess: 'Saisissez votre mot',
  notInList: 'Mot inconnu',
  notEnough: 'Pas assez de lettres',
  alreadyPlayed: 'Vous avez déjà joué aujourd’hui',
  won: 'Trouvé !',
  lost: 'Plus d’essais',
  theWordWas: 'Le mot était',
  shareToAtproto: 'Partager sur atproto',
  shareEditTitle: 'Personnalisez votre message',
  shareMessageLabel: 'Votre message',
  shareLockedNote: 'Votre grille et votre lien restent attachés pour que votre résultat compte dans le classement.',
  postShare: 'Publier',
  cancel: 'Annuler',
  shared: 'Partagé ✓',
  sharing: 'Partage…',
  copyResult: 'Copier la grille',
  copied: 'Copié ✓',
  copyBlocked: 'La copie est bloquée ici. Sélectionnez la grille pour la copier.',
  postToBluesky: 'Publier sur Bluesky',
  tileFullGame: 'Les parties jouées ici ne sont pas enregistrées. Jouez sur le site complet pour garder votre série et voir le classement du jour.',
  tileOpenSite: 'Ouvrir atmot.herve.bzh',
  tileSaveIntro: 'Enregistrez cette partie sur votre compte pour garder votre série.',
  tileSave: 'Enregistrer sur mon compte',
  tileSaving: 'Enregistrement…',
  tileSaveAsking: 'En attente de votre accord…',
  tileSaved: 'Enregistrée sur votre compte ✓',
  tileSavedNext: 'Votre série et le classement du jour sont sur le site complet.',
  tileSaveDeclined: 'Partie non enregistrée.',
  tileSaveNotAllowed: 'Cette application ne peut pas enregistrer les parties d’AT Mot.',
  tileSaveFailed: 'Impossible d’enregistrer cette partie.',
  tileSaveRetry: 'Réessayer',
  savedToPds: 'Enregistré sur votre PDS ✓',
  savingToPds: 'Enregistrement sur votre PDS…',
  saveFailed: 'Votre PDS a refusé d’enregistrer ce résultat —',
  shareFailed: 'Votre PDS a refusé de publier ce partage —',
  sessionExpired: 'Votre session a expiré. Reconnectez-vous pour enregistrer ce résultat.',
  signInToSave: 'Connectez-vous pour enregistrer et partager',
  statsTitle: 'Vos statistiques',
  played: 'Parties',
  winPct: '% de victoires',
  curStreak: 'Série',
  maxStreak: 'Série max',
  guessDist: 'Répartition des essais',
  nextPuzzle: 'Prochain mot dans',
  todaysResults: 'Résultats',
  players: 'joueurs',
  solved: 'résolu',
  avgGuesses: 'essais moy.',
  sharedGrids: 'Partagés sur atproto',
  noSharedYet: 'Aucune grille partagée pour ce mot pour l’instant.',
  leaderboardEmpty: 'Aucun résultat indexé pour ce mot pour l’instant.',
  constellationDown: 'Les statistiques en direct sont indisponibles — l’index est peut-être en train de rattraper son retard.',
  backToGame: 'Retour au mot du jour',
  langName: 'Français',
  about: 'À propos',
  profile: '@jeremy.herve.bzh sur Bluesky',
};

const TABLE: Record<Lang, Strings> = { en: EN, fr: FR };

export function t(lang: Lang): Strings {
  return TABLE[lang];
}
