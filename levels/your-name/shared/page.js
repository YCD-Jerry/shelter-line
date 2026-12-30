// The screens' markup, once for all five chapters (ui.js fills in the words). main.js imports this before anything else.
document.body.dataset.ui = 'title';
// auto play, off or at a speed: the same control on the title, in the pause and in the settings
const DEMO = `<div class="demo"><span data-t="demo"></span><div class="seg"><button data-v="0" data-t="off"></button>${[0.5, 0.75, 1, 1.25, 1.5, 2, 4].map(v => `<button data-v="${v}">${v}×</button>`).join('')}</div></div>`;
if (!document.getElementById('cv')) document.body.insertAdjacentHTML('beforeend', `<canvas id="cv"></canvas>
<div id="title" class="layer">
  <h1 data-t="title"></h1>
  <div id="dock">
    <div id="loadBox"><div class="run"><div id="loadFill" class="fill"></div></div></div>
    <div id="menu"><p id="hint"></p><div id="bestRow"></div><button id="lastly" class="word" hidden></button>${DEMO}<button id="song" class="word" hidden></button><p id="songNote" class="note" hidden></p><input id="songFile" type="file" accept="audio/*,.mp3,.m4a,.flac,.ogg,.wav" hidden><button id="tSet" class="word" data-t="settings"></button></div>
  </div>
</div>
<div id="pause" class="layer off">
  <p class="big" data-t="paused"></p><p id="pWhere"></p>
  <button id="goOn" class="ring"><b><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg></b><span data-t="resume"></span></button>
  <div class="words"><button id="pAgain" class="word" data-t="again"></button><button id="pSet" class="word" data-t="settings"></button><button id="pHome" class="word" data-t="home"></button><button id="pSide" class="word" hidden></button></div>
  ${DEMO}
</div>
<div id="card" class="layer off">
  <p id="cWord"></p><p id="num"></p><div id="cRun" class="run"></div><p id="cGems"></p>
  <button id="main" class="ring"><b><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg></b><span id="mainT"></span></button>
  <div class="words"><button id="cAgain" class="word" data-t="again"></button><button id="cHome" class="word" data-t="home"></button></div>
</div>
<div id="settings" class="layer off"><div id="sheet">
  <div class="head"><button id="sBack" data-label="back"><svg viewBox="0 0 22 22"><path d="M14 3 6 11l8 8"/></svg></button><span data-t="settings"></span></div>
  <div class="row"><span data-t="lang"></span><div class="seg" id="lang"><button data-v="zh">中文</button><button data-v="en">English</button><button data-v="ja">日本語</button></div></div>
  <div class="row" id="viewRow"><span data-t="view"></span><div class="seg" id="view"><button data-v="wide" data-t="wide"></button><button data-v="tall" data-t="tall"></button></div></div>
  ${DEMO}
  <!-- to any place: of this chapter, or, played as one film, of any chapter or of the whole -->
  <div id="leap" class="slide"><div id="leapOf" class="seg" hidden></div><div><label for="leapAt" id="leapSay"></label></div><input id="leapAt" type="range" min="0" max="99" step="1" value="0"><button id="leapGo" class="wide" data-t="leapGo"></button></div>
  <div class="slide"><div><label for="vol" data-t="volume"></label><span id="volV"></span></div><input id="vol" type="range" min="0" max="100"></div>
  <div class="slide"><div><label for="lat" data-t="delay"></label><span id="latV"></span></div><input id="lat" type="range" min="-100" max="400" step="5"><p class="note" data-t="delayNote"></p><button id="measure" class="wide" data-t="measure"></button></div>
  <div class="row"><span data-t="quality"></span><div class="seg" id="quality"><button data-v="auto" data-t="auto"></button><button data-v="high" data-t="high"></button><button data-v="low" data-t="low"></button></div></div>
  <div class="row"><span data-t="skin"></span><div class="seg" id="skin">${['plain', 'shine', 'flow', 'phones'].map(k => `<button data-v="${k}" data-t="${k}"></button>`).join('')}</div></div><p class="note" id="skinNote" data-t="skinNote"></p>
  <div id="openedRow" hidden><div class="row"><span data-t="opened"></span><span id="openedIn"></span></div></div>
  <div class="row"><span data-t="guide"></span><button id="guide" class="tog" data-label="guide"></button></div>
  <div class="row"><span data-t="calm"></span><button id="calm" class="tog" data-label="calm"></button></div>
  <p class="note credits" data-t="credits"></p>
</div></div>
<button id="demoTag" data-label="speed" hidden></button>
<button id="gear" class="sign" data-label="settings"><svg viewBox="0 0 24 24"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></button>
<button id="pauseBtn" data-label="pause"></button>
<!-- the paused picture alone, and back from it -->
<button id="look" class="sign" data-label="look"><svg viewBox="0 0 24 24"><path d="M2.5 12C5 7.5 8.3 5.5 12 5.5S19 7.5 21.5 12C19 16.5 15.7 18.5 12 18.5S5 16.5 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg></button>
<button id="unlook" class="sign" data-label="back"><svg viewBox="0 0 24 24"><path d="M14.5 4.5 7 12l7.5 7.5"/></svg></button>
<div id="bar"><span id="barNow"></span><input id="barAt" type="range" min="0" max="1000" step="1" value="0" data-label="where"><span id="barAll"></span></div>
<!-- whose it is: on every screen but the running song -->
<a class="by l" href="https://x.com/ycdjry" target="_blank" rel="noopener">@ycdjry</a><a class="by r" href="https://ycdjry.com" target="_blank" rel="noopener">ycdjry.com</a>
<button id="skipBtn" data-t="skip"></button>
<p id="ask" data-t="ask"></p>
<p id="say"></p>
`);
