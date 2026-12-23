"""Điều khiển máy Android giả lập qua adb: chụp cây giao diện, bấm theo chữ, chụp màn hình."""
import os, re, subprocess, sys, time, unicodedata
import xml.etree.ElementTree as ET
RA = os.environ.get('RA', '/tmp/ra'); os.makedirs(RA, exist_ok=True)
def adb(*a, giay=60, nhi=False):
    r = subprocess.run(['adb', *a], capture_output=True, timeout=giay)
    return r.stdout if nhi else (r.stdout + r.stderr).decode('utf-8', 'replace')
def sh(l, giay=60): return adb('shell', l, giay=giay)
def gon(s):
    s = unicodedata.normalize('NFD', (s or '').lower().replace('đ', 'd'))
    return re.sub(r'\s+', ' ', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()
def cay():
    for _ in range(4):
        sh('uiautomator dump /sdcard/c.xml')
        t = adb('exec-out', 'cat', '/sdcard/c.xml', nhi=True).decode('utf-8', 'replace')
        if '<hierarchy' in t:
            try: return ET.fromstring(t[t.index('<?xml') if '<?xml' in t else 0:])
            except ET.ParseError: pass
        time.sleep(1)
    return ET.Element('hierarchy')
def nut(goc=None):
    for n in (goc if goc is not None else cay()).iter('node'):
        yield n
def tam(n):
    a = list(map(int, re.findall(r'\d+', n.get('bounds')))); return (a[0]+a[2])//2, (a[1]+a[3])//2
def tim(mau, goc=None):
    for n in nut(goc):
        if any(re.search(mau, gon(n.get(k))) for k in ('text', 'content-desc')) or (n.get('resource-id') or '').endswith(':id/' + mau): return n
def cho(mau, giay=15):
    het = time.time() + giay
    while time.time() < het:
        n = tim(mau)
        if n is not None: return n
        time.sleep(.5)
def bam(mau, giay=15):
    n = cho(mau, giay)
    if n is None: print('KHÔNG THẤY', mau); return False
    x, y = tam(n); sh(f'input tap {x} {y}'); print('bấm', mau, '->', repr(n.get('text') or n.get('content-desc')), n.get('resource-id')); time.sleep(1.2); return True
SO = [0]
def ghi(ten):
    SO[0] += 1; ten = f'{SO[0]:02d}-{ten}'
    with open(f'{RA}/{ten}.png', 'wb') as f: f.write(adb('exec-out', 'screencap', '-p', nhi=True))
    print('=====', ten)
    for n in nut():
        t, d = n.get('text'), n.get('content-desc')
        if t or d or n.get('checkable') == 'true':
            print('  ', (n.get('class') or '').split('.')[-1], repr(t), 'desc=' + repr(d) if d else '', (n.get('resource-id') or '').split('/')[-1], 'BAM' if n.get('clickable') == 'true' else '', ('TICH' if n.get('checked') == 'true' else 'trong') if n.get('checkable') == 'true' else '', '' if n.get('enabled') == 'true' else 'KHOA', n.get('bounds'))
    sys.stdout.flush()
def chrome_san_sang():
    sh('am set-debug-app --persistent com.android.chrome')
    sh("echo 'chrome --disable-fre --no-first-run --no-default-browser-check' > /data/local/tmp/chrome-command-line")
    sh('cmd locale set-app-locales com.android.chrome --user current --locales vi-VN')
