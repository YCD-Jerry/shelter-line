import struct, sys, zipfile
from pathlib import Path
source, stage, output = sys.argv[1:]
stage = Path(stage)

def replace_once(data, old, new):
    assert len(old) == len(new) and data.count(old) == 1
    return data.replace(old, new)

with zipfile.ZipFile(source) as original, zipfile.ZipFile(output, 'w') as updated:
    for entry in original.infolist():
        if entry.filename.startswith(('META-INF/', 'assets/www/')):
            continue
        data = original.read(entry)
        if entry.filename == 'AndroidManifest.xml':
            data = replace_once(data, '2.0.3'.encode('utf-16le'), '2.0.5'.encode('utf-16le'))
            data = replace_once(data, struct.pack('<I', 20003), struct.pack('<I', 20005))
        updated.writestr(entry, data)
    for file in sorted(stage.rglob('*')):
        if file.is_file():
            path = 'assets/www/' + file.relative_to(stage).as_posix()
            method = zipfile.ZIP_STORED if file.suffix == '.mp3' else zipfile.ZIP_DEFLATED
            updated.write(file, path, compress_type=method)
