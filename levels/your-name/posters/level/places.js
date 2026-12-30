// One picture at a time: ?show=1 .. 5
import { one } from './one.js';
import { two } from './two.js';
import { three } from './three.js';
import { four } from './four.js';
import { five } from './five.js';
const ALL = [one, two, three, four, five], n = +(new URLSearchParams(location.search).get('show') || 1), q = ALL[n - 1];
export const PLACES = [{ id: q.id, from: -4, keys: [[-4, ...q.light]], build: q.build }];
