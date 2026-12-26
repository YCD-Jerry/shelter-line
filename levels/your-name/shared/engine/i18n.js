// Every word on the screens, in each language, side by side. A new string is written in all of them, or it is not added.
// Every word speaks to the player: no file names, no bar numbers, no notes to yourself.
import { load, save } from './store.js';
import { LEVEL } from 'level/level.js';

const L = ['zh', 'en'];
const W = {
  title:   [LEVEL.title.zh, LEVEL.title.en],
  touch:   ['点击屏幕开始', 'Tap to begin'],
  key:     ['按空格或 F 开始', 'Press Space or F to begin'],
  song:    ['选择歌曲文件', 'Choose the song'], songOn: ['歌曲已就位', 'The song is in place'], songNo: ['这个文件对不上，换一个版本试试', 'This one does not fit. Try another version'], songRead: ['正在读这首歌', 'Reading the song'],
  songNote: ['歌要你自己放进来，只留在这台设备上。没有也能玩，会用一段简单的旋律代替。', 'Bring your own copy of the song; it stays on this device. Without it a simple tune plays instead.'],
  best:    ['最远到过 {p}%', 'Best run {p}%'],
  paused:  ['暂停', 'Paused'], pause: ['暂停', 'Pause'], look: ['只看画面', 'Only the picture'], resume: ['继续', 'Resume'], skip: ['跳过', 'Skip'], ask: ['点一下', 'Tap'], his: ['看：他这边', 'Seen from: his side'], hers: ['看：她这边', 'Seen from: her side'], where: ['进度', 'Position'], again: ['从头再来', 'From the start'], home: ['回到标题', 'Title'],
  leap:    ['跳到这一章的 {p}%', 'Go to {p}% of this chapter'], leapIn: ['跳到《{n}》的 {p}%', 'Go to {p}% of “{n}”'], leapAll: ['跳到整部的 {p}%', 'Go to {p}% of the whole'], all: ['整部', 'Whole'], leapGo: ['从这里开始', 'Start here'], lastly: ['接着上次，{p}%', 'Where you stopped, {p}%'],
  revive:  ['从这里继续', 'Go on from here'], retry: ['再来一次', 'Try again'],
  done:    ['走完了', 'You made it'], perfect: ['完美', 'Perfect'],
  nearly:  ['走完了，中途复活过，不算完美', 'You made it. Coming back on the way keeps it from being perfect'],
  strayed: ['离路线最远 {off} 米，{ROAD} 米以内才算完美', 'Up to {off} m off the way. Perfect stays within {ROAD} m'], slips: ['点的次数差了 {slips} 下，{SLIPS} 下以内才算完美', '{slips} taps too many or too few. Perfect allows {SLIPS}'],
  settings: ['设置', 'Settings'], back: ['返回', 'Back'], lang: ['语言', 'Language'],
  volume:  ['音量', 'Volume'], delay: ['声音延迟', 'Sound delay'],
  delayNote: ['用蓝牙耳机，或者总觉得点了却算晚，就往右调。', 'With wireless headphones, or if your taps keep counting as late, move it right.'],
  measure: ['跟着点 8 下，自动测', 'Tap along 8 times to measure it'], measuring: ['听到“嘀”就点这里', 'Tap here on every beep'], few: ['没测准，再来一次', 'Not steady enough, try again'], measured: ['测好了：{v} 毫秒', 'Measured: {v} ms'],
  quality: ['画质', 'Picture'], auto: ['自动', 'Auto'], high: ['高', 'High'], low: ['低', 'Low'],
  opened:  ['这次打开', 'This opening'], openedIn: ['{s} 秒，下载 {m} MB', '{s} s, {m} MB downloaded'], openedHad: ['设备里已有 {m} MB', '{m} MB already here'],
  files: ['取文件', 'files'], build: ['搭场景', 'scenes'], pack: ['整理', 'tidying'], programs: ['光影', 'light'], send: ['装进显卡', 'to the card'], warm: ['试画', 'first strokes'], rehearse: ['预演', 'rehearsal'], fill: ['补齐', 'the rest'], tune: ['音乐', 'music'],
  demo:    ['自动播放', 'Auto play'], off: ['关', 'Off'], speed: ['速度', 'Speed'], demoDone: ['自动播放完了，这次不记成绩', 'Played by itself, so this run does not count'],
  credits: ['非商业同人作品。原作是新海诚的电影《你的名字。》，歌曲来自 RADWIMPS。一部分街道用国土交通省的城市模型加工而成。出典：国土交通省 PLATEAU（https://www.mlit.go.jp/plateau/）3D都市モデルを加工して作成。人物走路、跑步的动作来自真人动作记录，有改动：ACCAD, The Ohio State University（CC BY 3.0）；100STYLE, Ian Mason 等（CC BY 4.0）', 'A non-commercial fan work after the film Your Name. by Makoto Shinkai, with songs by RADWIMPS. Some streets are made from the city models of the Japanese land ministry. 出典：国土交通省 PLATEAU（https://www.mlit.go.jp/plateau/）3D都市モデルを加工して作成. Walking and running are adapted from recorded people: ACCAD, The Ohio State University (CC BY 3.0); 100STYLE by Ian Mason and others (CC BY 4.0)'],
  skin:    ['皮肤', 'Skin'], plain: ['朴素', 'Plain'], shine: ['发光', 'Glow'], flow: ['流光', 'Flow'], phones: ['耳机', 'Headphones'], skinNote: ['流光、耳机：任意一首完美通关后解锁', 'Flow and Headphones: unlock with one perfect song'],
  guide:   ['引导线', 'Guide line'], calm: ['减少闪光', 'Fewer flashes'],
};
export let LANG = load('lang', null) || ((navigator.language || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en');
export const t = (k, a = {}) => { let s = W[k][L.indexOf(LANG)]; for (const q in a) s = s.replace('{' + q + '}', a[q]); return s; };
export function apply() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : 'en'; document.title = t('title');
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of document.querySelectorAll('[data-label]')) { e.title = t(e.dataset.label); e.setAttribute('aria-label', e.title); }
}
export function setLang(l) { LANG = l; save('lang', l); apply(); }
