// Which way a chapter is opened. Two at once (two/shell.js): its first stretch is built and played, and the whole of it meanwhile, unseen, beside the page.
// Or, as ever, the whole of it in the page itself (main.js): where the browser cannot do the other, where there is little memory, where the
// address asks for something the tools look at (?two: this way all the same), and where it went wrong before. ../bring.js has chosen (two) and fetches what is needed.
const B = window.__bring, two = B && B.two, plain = () => import('./main.js');
// the first helper, before anything of the page stands: where none is allowed, or its script cannot be read, nothing has been lost yet
const helper = (url) => new Promise((yes, no) => { const w = new Worker(url, { type: 'module' }), late = setTimeout(() => { w.terminate(); no('no answer'); }, 15000); w.onerror = (e) => { e.preventDefault(); clearTimeout(late); no(e.message || 'no helper'); }; w.onmessage = ({ data }) => { if (data.k === 'here') { clearTimeout(late); yes(w); } }; });
if (!two) plain(); else two.then(async ({ shell, ...o }) => { const first = await helper(o.play); (await import(shell)).run({ ...o, first }); }).catch((e) => { console.warn('in the page itself:', e); plain(); });
