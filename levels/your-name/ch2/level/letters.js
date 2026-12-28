// What is written in her exercise book (lesson.js), and which sign lies where in the picture of all of them (tex/lesson-ink.webp, drawn by tex/src/letters.cjs).
// Her own hand: the lesson on the hour of dusk, small, one row to a line. The other hand: six large signs over a whole page.
export const NOTES = {
  left: ['黄昏時　たそがれどき', '夕方、昼でも夜でもない時間。', '人の輪郭がぼやけて、', 'この世のものではないものに', '出会うかもしれない時間。', '誰そ彼　＝　あれは誰？'],
  right: ['かれたそ時　彼は誰時', 'かたわれ時　糸守の古い言葉'],
  // (what a marker went over: column, row, from which sign to which)
  marked: [['left', 0, 0, 3], ['left', 5, 0, 3], ['right', 1, 0, 5]] };
export const WHO = ['お前は', '誰だ？'];
export const SMALL = [...new Set([...NOTES.left, ...NOTES.right].join('').replace(/　/g, ''))].join('') + '0123456789', BIG = WHO.join('');
// the picture: 1024 by 384 dots. The six large ones in the upper row, 168 dots each; below them the small ones, 21 to a row, 48 dots each
export const SHEET = { w: 1024, h: 384, big: 168, small: 48, cols: 21 };
export const cellOf = (c) => { const i = BIG.indexOf(c), S = SHEET; return { x: i * S.big, y: 0, s: S.big }; }, smallOf = (c) => { const i = SMALL.indexOf(c), S = SHEET; return i < 0 ? null : { x: i % S.cols * S.small, y: S.big + Math.floor(i / S.cols) * S.small, s: S.small }; };
