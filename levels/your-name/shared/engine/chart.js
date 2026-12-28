// The chart, read once, for everything that needs it (in the page, and in Node for scripts/camsim.mjs).
// (Which chapter: the page's import map says what level/ is; in Node the environment says it: CHAPTER=ch2 node ...)
const node = typeof window === 'undefined', url = node ? new URL(`../../${process.env.CHAPTER}/level/chart.json`, import.meta.url) : import.meta.resolve('level/chart.json');
export const CHART = node ? JSON.parse((await import('node:fs')).readFileSync(url, 'utf8')) : await fetch(url, { cache: 'no-cache' }).then(r => r.json());
