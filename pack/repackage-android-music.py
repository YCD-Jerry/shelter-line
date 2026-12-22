"""Repackage the verified 2.0.2 APK with its built-in music enabled."""
import struct
import sys
import zipfile

source, song, output = sys.argv[1:]


def replace_once(data, old, new):
    assert len(old) == len(new) and data.count(old) == 1
    return data.replace(old, new)


with zipfile.ZipFile(source) as original, zipfile.ZipFile(output, 'w') as updated:
    for entry in original.infolist():
        if entry.filename.startswith('META-INF/'):
            continue
        data = original.read(entry)
        if entry.filename == 'AndroidManifest.xml':
            data = replace_once(data, '2.0.2'.encode('utf-16le'), '2.0.3'.encode('utf-16le'))
            data = replace_once(data, struct.pack('<I', 20002), struct.pack('<I', 20003))
        elif entry.filename == 'assets/www/game/v3/index.html':
            assert data.count(b'<html data-nosong') == 1
            data = data.replace(b'<html data-nosong', b'<html')
        updated.writestr(entry, data)
    updated.write(song, 'assets/www/audio/shelter_film_version.mp3', compress_type=zipfile.ZIP_STORED)
