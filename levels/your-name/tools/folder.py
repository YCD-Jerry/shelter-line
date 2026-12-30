# folder.py SITE COMMIT : what the game is made of goes into a folder named after the commit, so that a browser never mixes kept files with new ones; the page, its icons and version.json stay on top
import sys,os,re
D,C=sys.argv[1],'r-'+sys.argv[2]; os.makedirs(f'{D}/{C}')
for n in sorted(os.listdir(D)):
    if re.fullmatch(r'ch\d|shared|files\.json',n): os.rename(f'{D}/{n}',f'{D}/{C}/{n}')
p=f'{D}/index.html'; s=open(p,encoding='utf8').read()
def r(a,b,n=None):
    global s
    k=s.count(a); assert k and (n is None or k==n),(a,k); s=s.replace(a,b); print(k,a)
r('document.baseURI','HOME'); r("import('./shared/",f"import('./{C}/shared/"); r('url(shared/',f'url({C}/shared/')
r("Q = new URLSearchParams(location.search);",f"Q = new URLSearchParams(location.search), HOME = new URL('{C}/', document.baseURI).href;",1)
r("fetch('files.json'",f"fetch('{C}/files.json'")
open(p,'w',encoding='utf8').write(s)
for m in re.finditer(r"""['"(`]\.?/?(?:shared|ch\d|files\.json)[^'"`)]{0,40}""",s): print('left:',m.group(0), s[max(0,m.start()-40):m.start()].replace('\n',' '))
