// Words on the screen in three languages (Jerry 2026-12-21 13:15: Chinese, English, Japanese, chosen on the title).
// Every word is said to the player. index.html marks its words with data-i18n="key"; main.js asks t('key', {..}).
export const LANGS = [['zh', '中文'], ['en', 'English'], ['ja', '日本語']];
const S = {
  sub:        ['跳舞的线 · 跟着节奏点击转弯', 'Dancing Line · tap to turn on the beat', 'ダンシングライン · リズムに合わせてタップで曲がる'],
  loading:    ['正在加载……', 'Loading…', '読み込み中…'],
  mute:       ['静音', 'Muted', 'ミュート'],
  pick:       ['选择 Shelter 的音乐文件', 'Choose your Shelter music file', 'Shelter の音楽ファイルを選ぶ'],
  silent:     ['先不放音乐，直接玩', 'Play without music', '音楽なしで遊ぶ'],
  pickStatus: ['选一次本机的 Shelter 音乐文件，以后会自动使用。文件只在你的设备上读取。', 'Choose the Shelter music file on your device once; it will be used from then on. It is only read on your device.', '端末にある Shelter の音楽ファイルを一度選ぶと、次からは自動で使います。ファイルは端末の中だけで読み込みます。'],
  badFile:    ['这个文件无法播放，换一个试试。', 'This file can’t be played. Try another one.', 'このファイルは再生できません。別のファイルを試してください。'],
  noMusic:    ['无音乐模式', 'No music', '音楽なし'],
  credit:     ['音乐：Porter Robinson & Madeon - Shelter', 'Music: Porter Robinson & Madeon - Shelter', '音楽：Porter Robinson & Madeon - Shelter'],
  T_touch:    ['点击屏幕', 'Tap', 'タップして'],
  T_key:      ['点击屏幕或按 F ', 'Click or press F', 'クリックか F キーで'],
  h_start:    ['{T}开始', '{T} to start', '{T}スタート'],
  h_revive:   ['{T}从复活点继续', '{T} to go on from the checkpoint', '{T}チェックポイントから再開'],
  h_again:    ['{T}从头再来', '{T} to play again', '{T}もう一度'],
  h_retry:    ['{T}再来一次', '{T} to try again', '{T}もう一度'],
  p_touch:    ['点击屏幕继续', 'Tap to resume', 'タップで再開'],
  p_key:      ['点击屏幕，或按 P 继续', 'Click or press P to resume', 'クリックか P キーで再開'],
  stages:     ['选择从哪里开始', 'Choose where to start', 'スタート地点を選ぶ'],
  stageFrom:  ['从「{n}」开始', 'Start from {n}', '「{n}」から始める'],
  clearedRun: ['通关', 'Cleared', 'クリア'],
  perfect:    ['完美通关', 'PERFECT', 'パーフェクト'],
  perfectNote:['三顶皇冠，全部钻石，一次也没有复活', 'All three crowns, every diamond, no revives', '王冠3つ、ダイヤ全部、復活なし'],
  newRec:     ['新纪录', 'New best', '新記録'],
  newRecPrev: ['新纪录 · 之前 {p}%', 'New best · was {p}%', '新記録 · 前回 {p}%'],
  best:       ['最佳 {p}%', 'Best {p}%', 'ベスト {p}%'],
  autoDemo:   ['自动演示 · 不计入纪录', 'Auto play · not recorded', 'オートプレイ · 記録には残りません'],
  retry:      ['重来', 'Retry', 'リトライ'],
  revive:     ['复活', 'Revive', '復活'],
  reviveLast: ['回到复活点', 'Checkpoint', 'チェックポイントへ'],
  paused:     ['暂停', 'Paused', '一時停止'],
  pause:      ['暂停', 'Pause', '一時停止'],
  resume:     ['继续', 'Resume', '再開'],
  restart:    ['重来', 'Restart', 'やり直す'],
  settings:   ['设置', 'Settings', '設定'],
  home:       ['回到标题', 'Title', 'タイトルへ'],
  lang:       ['语言', 'Language', '言語'],
  quality:    ['画质', 'Quality', '画質'],
  q_auto:     ['自动', 'Auto', '自動'],
  q_high:     ['高', 'High', '高'],
  q_mid:      ['中', 'Mid', '中'],
  q_low:      ['低', 'Low', '低'],
  qn_auto:    ['自动：卡的时候自动降低清晰度', 'Auto: lowers the sharpness by itself when it stutters', '自動：カクつくと自動で解像度を下げます'],
  qn_high:    ['高：最清晰，需要较好的设备', 'High: sharpest, needs a good device', '高：いちばん鮮明。性能の高い端末向け'],
  qn_mid:     ['中：清晰度降一档，关掉接触阴影', 'Mid: a step less sharp, no contact shadows', '中：解像度を一段下げ、接地の影をオフ'],
  qn_low:     ['低：给老手机用，场景物件更少、没有影子', 'Low: for older phones, fewer props, no shadows', '低：古いスマホ向け。小物を減らし、影なし'],
  qn_reload:  ['（重新打开游戏后完全生效）', ' (fully applies the next time you open the game)', '（次にゲームを開いたときに完全に反映）'],
  skin:       ['皮肤', 'Skin', 'スキン'],
  sk_glow:    ['发光', 'Glow', '発光'],
  sk_plain:   ['朴素', 'Plain', 'シンプル'],
  sk_phones:  ['耳机', 'Headphones', 'ヘッドホン'],
  sk_locked:  ['耳机：完整通关一次后解锁', 'Headphones: clear the whole level once to unlock', 'ヘッドホン：一度クリアすると解放'],
  volume:     ['音量', 'Volume', '音量'],
  latency:    ['声音延迟', 'Audio delay', '音の遅延'],
  latNote:    ['戴蓝牙耳机、总觉得点了却算晚时，往右调。', 'With Bluetooth headphones, or if your taps keep counting as late, move it right.', 'Bluetooth イヤホン使用時や、タップが遅れて判定されるときは右へ。'],
  cal:        ['跟着节拍点 8 下，自动测', 'Tap along 8 times to measure it', 'リズムに合わせて 8 回タップして測る'],
  calLive:    ['听到「嘀」就点这里（或按 F）', 'Tap here (or press F) on each beep', '「ピッ」に合わせてここをタップ（F キーでも）'],
  calFew:     ['点的次数不够，再测一次', 'Not enough taps, try again', 'タップが足りません。もう一度'],
  calDone:    ['测好了：{v} ms（再测一次）', 'Measured: {v} ms (measure again)', '測定完了：{v} ms（もう一度）'],
  guide:      ['引导线', 'Guide line', 'ガイドライン'],
  auto:       ['自动演示', 'Auto play', 'オートプレイ'],
  calm:       ['减少闪烁', 'Fewer flashes', 'フラッシュを減らす'],
  vib:        ['点击震动', 'Vibrate on tap', 'タップで振動'],
  fps:        ['显示帧率', 'Show frame rate', 'フレームレート表示'],
  full:       ['全屏', 'Full screen', '全画面'],
  records:    ['游戏记录', 'Records', '記録'],
  clear:      ['清除', 'Clear', '消去'],
  clearSure:  ['再点一次确认', 'Tap again to confirm', 'もう一度押して確定'],
  clearDone:  ['已清除', 'Cleared', '消去しました'],
  on:         ['开', 'On', 'オン'],
  off:        ['关', 'Off', 'オフ'],
  done:       ['完成', 'Done', '完了'],
  inspired:   ['灵感来自短片《Shelter》（A-1 Pictures）', 'Inspired by the short film Shelter (A-1 Pictures)', '短編アニメ『Shelter』（A-1 Pictures）から着想'],
  fan:        ['粉丝自制，非商业作品', 'A fan-made, non-commercial work', 'ファンメイドの非商用作品'],
  flashWarn:  ['部分场景有闪光，对光敏感请打开「减少闪烁」', 'Some scenes flash. If you are sensitive to light, turn on “Fewer flashes”.', '一部に点滅する場面があります。光に敏感な方は「フラッシュを減らす」をオンにしてください。'],
  author:     ['关于作者', 'About the author', '作者について'],
  authorLine: ['这一关由 @ycdjry 制作', 'This level was made by @ycdjry', 'このステージは @ycdjry が作りました'],
  authorGo:   ['去 X（推特）主页', 'Visit on X (Twitter)', 'X（Twitter）を見る'],
  back:       ['返回', 'Back', '戻る'],
  fpsUnit:    ['帧', 'fps', 'fps'],
  speed:      ['倍速', 'Speed', '速度'],
  autoBar:    ['自动演示：拖动进度条跳转', 'Auto play: drag the bar to jump', 'オートプレイ：バーをドラッグで移動'],
};
const STAGE = {
  zh: ['卧室', '玻璃温室', '大地', '峡谷', '雪地', '冰洞', '极光', '草原', '竹林', '冰脊', '浴室', '黑白树林', '黄昏卧室', '线稿街道', '和室', '樱花小路', '紫色漩涡', '公园', '儿童房', '书房', '圣诞', '神社', '机库', '山坡', '发射', '黑暗', '镜湖', '星海'],
  en: ['Bedroom', 'Glasshouse', 'Earth', 'Canyon', 'Snowfield', 'Ice Cave', 'Aurora', 'Meadow', 'Bamboo', 'Ice Ridge', 'Bath', 'Monochrome Wood', 'Dusk Bedroom', 'Sketched Street', 'Tatami Room', 'Sakura Lane', 'Violet Vortex', 'Park', 'Nursery', 'Study', 'Christmas', 'Shrine', 'Hangar', 'Hillside', 'Launch', 'Darkness', 'Mirror Lake', 'Sea of Stars'],
  ja: ['寝室', 'ガラスの温室', '大地', '峡谷', '雪原', '氷の洞窟', 'オーロラ', '草原', '竹林', '氷の尾根', '浴室', 'モノクロの森', '夕暮れの寝室', '線画の街', '和室', '桜の小道', '紫の渦', '公園', '子ども部屋', '書斎', 'クリスマス', '神社', '格納庫', '丘', '打ち上げ', '暗闇', '鏡の湖', '星の海'],
};
const KEY = 'shelter.lang', IX = { zh: 0, en: 1, ja: 2 };
export let LANG = (() => { try { const v = localStorage.getItem(KEY); if (IX[v] !== undefined) return v; } catch {}
  const n = (navigator.language || 'zh').toLowerCase(); return n.startsWith('ja') ? 'ja' : n.startsWith('zh') ? 'zh' : 'en'; })();
export function t(k, a = {}) { const r = S[k]; let s = r ? r[IX[LANG]] : k; for (const q in a) s = s.split('{' + q + '}').join(a[q]); return s; }
export const stageName = (i) => STAGE[LANG][i] || STAGE.zh[i];
const DOC = { zh: 'zh-CN', en: 'en', ja: 'ja' };
export function applyDom(root = document) {
  document.documentElement.lang = DOC[LANG];
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
  for (const el of root.querySelectorAll('[data-i18n-label]')) el.dataset.label = t(el.dataset.i18nLabel);
}
export function setLang(l) { if (IX[l] === undefined) return; LANG = l; try { localStorage.setItem(KEY, l); } catch {} applyDom(); }
