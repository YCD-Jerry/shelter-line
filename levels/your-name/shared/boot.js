// Which way a chapter is opened. Two at once (two/shell.js): its first stretch is built and played, and the whole of it meanwhile, unseen, beside the page.
// Or, as ever, the whole of it in the page itself (main.js): where the browser cannot do the other, where there is little memory, where the
// address asks for something the tools look at (?two: this way all the same), and where it went wrong before. ../bring.js has chosen (two) and fetches what is needed.
const B = window.__bring, two = B && B.two;
if (!two) import('./main.js'); else two.then(({ shell, ...o }) => import(shell).then(m => m.run(o))).catch((e) => { console.warn('in the page itself:', e); import('./main.js'); });
