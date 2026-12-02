// Element pages: play the element's themed effect once on arrival, and again when the big tile is tapped.
import { playElement } from './ptable-fx.js';

const tile = document.querySelector('.el-tile[data-fx]');
if (tile) {
  let e = null; try { e = JSON.parse(tile.dataset.fx); } catch { /* ignore */ }
  const hero = document.querySelector('.el-hero');
  const play = () => playElement(e, { dizzyTarget: hero });
  tile.addEventListener('click', play);
  setTimeout(play, 500);
}
