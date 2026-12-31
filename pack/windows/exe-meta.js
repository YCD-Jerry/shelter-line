// Give Shelter.exe (Electron's exe, renamed) the game's icon and name, so Windows shows "Shelter" and the icon in the
// taskbar, the Start menu, Explorer and Task Manager instead of Electron's. Pure JavaScript (resedit): no Wine needed.
//   node pack/windows/exe-meta.js path/to/Shelter.exe pack/icon/shelter.ico 1.0.0 [name shown]
import fs from 'node:fs';
import path from 'node:path';
import * as PE from 'pe-library';
import * as ResEdit from 'resedit';

const [exePath, icoPath, version, shown = 'Shelter'] = process.argv.slice(2);
if (!exePath || !icoPath || !/^\d+\.\d+\.\d+$/.test(version || '')) {
  console.error('usage: node exe-meta.js Shelter.exe shelter.ico 1.0.0');
  process.exit(2);
}
const exe = PE.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
const res = PE.NtExecutableResource.from(exe);

// the icon: the exe's first icon group is the one Windows shows
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
if (!groups.length) throw new Error('no icon in the exe');
const ico = ResEdit.Data.IconFile.from(fs.readFileSync(icoPath));
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, groups[0].id, groups[0].lang, ico.icons.map(i => i.data));

// the names in the version information
const info = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0];
const names = {
  CompanyName: 'ycdjry', FileDescription: shown, ProductName: shown, InternalName: path.basename(exePath, '.exe'),
  OriginalFilename: path.basename(exePath), LegalCopyright: '© 2026 ycdjry', FileVersion: version, ProductVersion: version,
};
for (const lang of info.getAllLanguagesForStringValues()) {
  info.setStringValues(lang, names);
  for (const key of Object.keys(info.getStringValues(lang))) if (!(key in names)) info.removeStringValue(lang, key);
}
info.setFileVersion(version + '.0');
info.setProductVersion(version + '.0');
info.outputToResourceEntries(res.entries);
res.outputResource(exe);
fs.writeFileSync(exePath, Buffer.from(exe.generate()));
console.log(`${exePath}: icon (${ico.icons.length} sizes) and names set, version ${version}`);
