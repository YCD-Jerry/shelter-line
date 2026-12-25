#!/usr/bin/env node
// Can every script of the four chapters be read at all? One bracket too many and a whole chapter does not open. A few seconds, no browser.
// Run before every commit and after every merge:  node tools/syntax.cjs
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process'), root = path.join(__dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'syntax-')), all = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (!/^(vendor|node_modules|tools)$/.test(e.name)) walk(f); } else if (e.name.endsWith('.js')) all.push(f); } }; walk(root);
// (all in one go: a list of files is handed to one process, which only parses them)
const list = path.join(dir, 'list.json'), run = path.join(dir, 'run.mjs'); fs.writeFileSync(list, JSON.stringify(all));
fs.writeFileSync(run, `import vm from 'node:vm'; import fs from 'node:fs'; let bad = 0; for (const f of JSON.parse(fs.readFileSync(${JSON.stringify(list)}))) { try { new vm.SourceTextModule(fs.readFileSync(f, 'utf8'), { identifier: f }); } catch (e) { bad++; console.log(String(e.stack).split('\\n').slice(0, 1).concat(e.message).join('  ').slice(0, 400)); } } process.exitCode = bad ? 1 : 0;`);
const r = spawnSync(process.execPath, ['--experimental-vm-modules', '--no-warnings', run], { stdio: 'inherit' }); fs.rmSync(dir, { recursive: true }); console.log(r.status ? 'some scripts cannot be read' : `${all.length} scripts, all can be read`); process.exit(r.status);
