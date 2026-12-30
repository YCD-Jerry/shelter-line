// Every word on the screens, in each language, side by side. A new string is written in all of them, or it is not added.
// Every word speaks to the player: no file names, no bar numbers, no notes to yourself.
import { load, save } from './store.js';
import { LEVEL } from 'level/level.js';

const L = ['zh', 'en', 'ja'], own = (navigator.language || 'en').toLowerCase().slice(0, 2);
const W = {
  title:   [LEVEL.title.zh, LEVEL.title.en, LEVEL.title.ja || { 'your-name-1': '夢灯籠', 'your-name-4': 'なんでもないや' }[LEVEL.id] || LEVEL.title.en],
  touch:   ['点击屏幕开始', 'Tap to begin', 'タップで開始'],
  key:     ['按空格或 F 开始', 'Press Space or F to begin', 'スペースか F で開始'],
  song:    ['选择歌曲文件', 'Choose the song', '曲のファイルを選ぶ'], songOn: ['歌曲已就位', 'The song is in place', '曲の準備ができました'], songNo: ['这个文件对不上，换一个版本试试', 'This one does not fit. Try another version', 'このファイルは合いません。別の版を試してください'], songRead: ['正在读这首歌', 'Reading the song', '曲を読み込んでいます'],
  songNote: ['歌要你自己放进来，只留在这台设备上。没有也能玩，会用一段简单的旋律代替。', 'Bring your own copy of the song; it stays on this device. Without it a simple tune plays instead.', '曲はご自分でご用意ください。この端末にだけ保存されます。なくても遊べます。そのときは簡単なメロディーが流れます。'],
  best:    ['最远到过 {p}%', 'Best run {p}%', '最高記録 {p}%'],
  paused:  ['暂停', 'Paused', '一時停止'], pause: ['暂停', 'Pause', '一時停止'], look: ['只看画面', 'Only the picture', '画面だけを見る'], resume: ['继续', 'Resume', '続ける'], skip: ['跳过', 'Skip', 'スキップ'], ask: ['点一下', 'Tap', 'タップ'], his: ['看：他这边', 'Seen from: his side', '視点：彼'], hers: ['看：她这边', 'Seen from: her side', '視点：彼女'], where: ['进度', 'Position', '位置'], again: ['从头再来', 'Restart', '最初から'], home: ['回到标题', 'Title', 'タイトルへ'], songs: ['选歌', 'Songs', '曲を選ぶ'],
  leap:    ['跳到 {p}%', 'Go to {p}%', '{p}% へ移動'], leapIn: ['跳到《{n}》的 {p}%', 'Go to {p}% of “{n}”', '「{n}」の {p}% へ移動'], leapAll: ['跳到整部的 {p}%', 'Go to {p}% of the whole', '全体の {p}% へ移動'], all: ['整部', 'Whole', '全体'], leapGo: ['从这里开始', 'Start here', 'ここから始める'], lastly: ['接着上次，{p}%', 'Where you stopped, {p}%', '前回の続き {p}%'],
  revive:  ['从这里继续', 'Go on from here', 'ここから続ける'], retry: ['再来一次', 'Try again', 'もう一度'],
  done:    ['走完了', 'You made it', '完走'], perfect: ['完美', 'Perfect', 'パーフェクト'],
  settings: ['设置', 'Settings', '設定'], back: ['返回', 'Back', '戻る'], lang: ['语言', 'Language', '言語'],
  volume:  ['音量', 'Volume', '音量'], delay: ['声音延迟', 'Sound delay', '音の遅れ'],
  delayNote: ['用蓝牙耳机，或者总觉得点了却算晚，就往右调。', 'With wireless headphones, or if your taps keep counting as late, move it right.', 'ワイヤレスイヤホンのときや、タップが遅いと判定されるときは、右へ動かしてください。'],
  measure: ['跟着点 8 下，自动测', 'Tap along 8 times to measure it', '8回タップして自動で測る'], measuring: ['听到“嘀”就点这里', 'Tap here on every beep', '音に合わせてここをタップ'], few: ['没测准，再来一次', 'Not steady enough, try again', 'うまく測れませんでした。もう一度'], measured: ['测好了：{v} 毫秒', 'Measured: {v} ms', '測定結果：{v} ミリ秒'],
  view:    ['画面方向', 'Screen', '画面の向き'], wide: ['横屏', 'Landscape', '横'], tall: ['竖屏', 'Portrait', '縦'],
  quality: ['画质', 'Picture', '画質'], auto: ['自动', 'Auto', '自動'], high: ['高', 'High', '高'], low: ['低', 'Low', '低'],
  opened:  ['这次打开', 'This opening', '今回の起動'], openedIn: ['{s} 秒，下载 {m} MB', '{s} s, {m} MB downloaded', '{s} 秒、{m} MB'],
  demo:    ['自动播放', 'Auto play', '自動再生'], off: ['关', 'Off', 'オフ'], speed: ['速度', 'Speed', '速さ'], demoDone: ['自动播放完了，这次不记成绩', 'Played by itself, so this run does not count', '自動再生のため、記録には残りません'],
  credits: ['非商业同人作品。原作是新海诚的电影《你的名字。》，歌曲来自 RADWIMPS。一部分街道用国土交通省的城市模型加工而成。出典：国土交通省 PLATEAU（https://www.mlit.go.jp/plateau/）3D都市モデルを加工して作成。人物走路、跑步的动作来自真人动作记录，有改动：ACCAD, The Ohio State University（CC BY 3.0）；100STYLE, Ian Mason 等（CC BY 4.0）', 'A non-commercial fan work after the film Your Name. by Makoto Shinkai, with songs by RADWIMPS. Some streets are made from the city models of the Japanese land ministry. 出典：国土交通省 PLATEAU（https://www.mlit.go.jp/plateau/）3D都市モデルを加工して作成. Walking and running are adapted from recorded people: ACCAD, The Ohio State University (CC BY 3.0); 100STYLE by Ian Mason and others (CC BY 4.0)', '映画『君の名は。』（監督：新海誠）をもとにした非営利のファン作品です。楽曲は RADWIMPS。街並みの一部は国土交通省の都市モデルを加工しています。出典：国土交通省 PLATEAU（https://www.mlit.go.jp/plateau/）3D都市モデルを加工して作成。歩く・走る動きは実際の人の動作記録を加工したものです：ACCAD, The Ohio State University（CC BY 3.0）、100STYLE, Ian Mason ほか（CC BY 4.0）'],
  skin:    ['皮肤', 'Skin', 'スキン'], plain: ['朴素', 'Plain', 'シンプル'], shine: ['发光', 'Glow', '発光'], flow: ['流光', 'Flow', '流れる光'], phones: ['耳机', 'Headphones', 'ヘッドホン'], skinNote: ['流光、耳机：完美通关一次后解锁', 'Flow and Headphones: unlock with one perfect run', '流れる光・ヘッドホン：パーフェクトを一度取ると使えます'],
  guide:   ['引导线', 'Guide line', 'ガイド線'], calm: ['减少闪光', 'Fewer flashes', '点滅を減らす'],
};
export let LANG = load('lang', null) || (L.includes(own) ? own : 'en'); if (!L.includes(LANG)) LANG = 'en';
export const t = (k, a = {}) => { let s = W[k][L.indexOf(LANG)]; for (const q in a) s = s.replace('{' + q + '}', a[q]); return s; };
export function apply() {
  document.documentElement.lang = LANG === 'zh' ? 'zh-CN' : LANG; document.title = t('title');
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of document.querySelectorAll('[data-label]')) { e.title = t(e.dataset.label); e.setAttribute('aria-label', e.title); }
}
export function setLang(l) { LANG = l; save('lang', l); apply(); }
