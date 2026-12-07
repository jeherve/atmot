import '../ui/theme.css';
import './tile.css';
import { isLang, type Lang } from '../config.js';
import { initColorBlind } from '../ui/colorblind.js';
import { renderTileView } from './tileView.js';

// Storage starts empty on every tile load, so there is no saved language to
// restore: follow the browser's language.
const nav = navigator.language?.slice(0, 2).toLowerCase();
const lang: Lang = nav && isLang(nav) ? nav : 'en';

initColorBlind();
renderTileView(document.getElementById('app')!, lang);
