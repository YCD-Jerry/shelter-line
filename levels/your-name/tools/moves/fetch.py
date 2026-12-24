# Takes single files out of the 100STYLE archive on Zenodo without loading the whole of it (it is large; this reads only the parts it needs).
#   python3 -I fetch.py list                      what is in it
#   python3 -I fetch.py <folder> <name> [name...] saves these files into the folder
# Which files cut.py wants is written in README.md.
import io, sys, zipfile, urllib.request, os
URL = 'https://zenodo.org/api/records/8127870/files/100STYLE.zip/content'

class Remote(io.RawIOBase):
    """a file on a web server that can be read from any place, a quarter of a megabyte at a time"""
    def __init__(self, url):
        q = urllib.request.urlopen(urllib.request.Request(url, headers={'Range': 'bytes=0-0'}), timeout=40)
        self.pos, self.size, self.url, self.kept = 0, int(q.headers['Content-Range'].split('/')[1]), q.geturl(), (0, b'')
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.pos
    def seek(self, to, whence=0): self.pos = to if whence == 0 else self.pos + to if whence == 1 else self.size + to; return self.pos
    def read(self, n=-1):
        if n < 0: n = self.size - self.pos
        at, kept = self.kept
        if not (at <= self.pos and self.pos + n <= at + len(kept)):
            end = min(self.size, self.pos + max(n, 1 << 18)) - 1
            if self.pos > end: return b''
            kept = urllib.request.urlopen(urllib.request.Request(self.url, headers={'Range': f'bytes={self.pos}-{end}'}), timeout=90).read(); at = self.pos; self.kept = (at, kept)
        d = kept[self.pos - at:self.pos - at + n]; self.pos += len(d); return d
    def readinto(self, m): d = self.read(len(m)); m[:len(d)] = d; return len(d)

z = zipfile.ZipFile(Remote(URL))
if sys.argv[1] == 'list':
    for i in z.infolist(): print(i.filename, i.compress_size, i.file_size)
else:
    for n in sys.argv[2:]:
        p = os.path.join(sys.argv[1], os.path.basename(n)); open(p, 'wb').write(z.read(n)); print(p, os.path.getsize(p))
