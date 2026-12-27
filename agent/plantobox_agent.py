#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PlantoBox Agent: โปรแกรมเล็กๆ รันบนอุปกรณ์ที่เปิดทิ้งไว้ในบ้าน (Raspberry Pi / มือถือ Android เก่าผ่าน Termux)
ทำหน้าที่เชื่อมกล้องในวงแลนกับเซิร์ฟเวอร์ PlantoBox บน Cloudflare โดยไม่ต้องแตะเราเตอร์ และไม่ต้องเปิด Mac

- เปิด cloudflared quick tunnel ออกไปหา Cloudflare (เชื่อมต่อขาออกอย่างเดียว)
- ทุกครั้งที่ได้ที่อยู่ tunnel ใหม่ (เปิดเครื่องใหม่ เน็ตหลุด) แจ้งเซิร์ฟเวอร์เองอัตโนมัติ
- ล็อกอินกล้องเอง (Digest) แล้วส่งภาพให้เซิร์ฟเวอร์:
    GET /snap/<camera_id>?token=...        ภาพนิ่งเร็ว (ใช้ทำภาพไลฟ์)
    GET /snap/<camera_id>?token=...&hq=1   ภาพความละเอียดสูงจาก main stream ผ่าน ffmpeg (ใช้ให้ AI วิเคราะห์)
- ถ้า cloudflared ตาย จะเปิดใหม่เอง

ตั้งค่าใน agent.json (ห้ามแชร์ มีรหัสกล้อง):
{
  "server": "https://plantoeye-api.phipbat.workers.dev",
  "token": "รหัสลับเดียวกับที่ตั้งไว้ในเซิร์ฟเวอร์ (AGENT_TOKEN)",
  "port": 8765,
  "cameras": {
    "2": { "host": "192.168.1.3", "username": "admin", "password": "..." }
  }
}
รัน: python3 plantobox_agent.py
"""
import hmac
import json
import socket
import uuid
import urllib.error
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
CFG_PATH = os.path.join(HERE, 'agent.json')
DEFAULT_SERVER = 'https://plantoeye-api.phipbat.workers.dev'
# โปรแกรมที่ดาวน์โหลดมาวางไว้ในโฟลเดอร์ bin (ตัวเปิดบน Windows ทำให้เอง)
BIN = os.path.join(HERE, 'bin')


def camera_get(cam, path, timeout=10):
    """ดึงจากกล้องด้วย Digest Auth"""
    url = f"http://{cam['host']}:{cam.get('http_port', 80)}{path}"
    mgr = urllib.request.HTTPPasswordMgrWithDefaultRealm()
    mgr.add_password(None, url, cam['username'], cam['password'])
    opener = urllib.request.build_opener(urllib.request.HTTPDigestAuthHandler(mgr))
    with opener.open(url, timeout=timeout) as res:
        return res.headers.get('Content-Type', ''), res.read()


# ------------------------------------------------------------------
# ค้นหากล้อง Hikvision ในวงแลนด้วย SADP (multicast) ไม่ต้องใช้รหัส
# ------------------------------------------------------------------
def sadp_discover(seconds=3.0):
    found = {}
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP)
    try:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 2)
        sock.bind(('', 0))
        sock.settimeout(0.5)
        probe = ('<?xml version="1.0" encoding="utf-8"?><Probe><Uuid>%s</Uuid>'
                 '<Types>inquiry</Types></Probe>' % str(uuid.uuid4()).upper()).encode()
        for _ in range(2):
            sock.sendto(probe, ('239.255.255.250', 37020))
        end = time.time() + seconds
        while time.time() < end:
            try:
                data, _addr = sock.recvfrom(65535)
            except socket.timeout:
                continue
            text = data.decode('utf-8', 'ignore')
            get = lambda k: (re.search(f'<{k}>(.*?)</{k}>', text) or [None, ''])[1]
            ip, mac = get('IPv4Address'), get('MAC').replace('-', ':').lower()
            if ip and mac:
                found[mac] = {'ip': ip, 'mac': mac, 'model': get('DeviceDescription') or 'กล้อง',
                              'port': int(get('HttpPort') or 80)}
    except OSError:
        pass
    finally:
        sock.close()
    return list(found.values())


def local_subnet():
    """IP ของเครื่องนี้ในวงแลน เช่น 192.168.1.20 → '192.168.1.'"""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('8.8.8.8', 80))
        return s.getsockname()[0].rsplit('.', 1)[0] + '.'
    finally:
        s.close()


def scan_lan(port, prefix=None):
    """ไล่เช็กทั้งวง /24 ว่าเครื่องไหนเปิดพอร์ตนี้ (สำรองเมื่อ SADP ถูกไฟร์วอลล์บล็อก)"""
    prefix = prefix or local_subnet()
    hits = []

    def probe(ip):
        try:
            with socket.create_connection((ip, port), timeout=0.6):
                hits.append(ip)
        except Exception:
            pass

    threads = [threading.Thread(target=probe, args=(f'{prefix}{i}',)) for i in range(1, 255)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    return sorted(hits, key=lambda ip: int(ip.rsplit('.', 1)[1]))


def post_json(server, path, body, timeout=20):
    req = urllib.request.Request(f'{server}{path}', data=json.dumps(body).encode(),
                                 headers={'Content-Type': 'application/json', 'User-Agent': 'PlantoBoxAgent/1.0'})
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read().decode('utf-8'))


def ask(prompt, default=''):
    value = input(f'{prompt}{f" [{default}]" if default else ""}: ').strip()
    return value or default


def setup_wizard():
    """ตั้งค่าครั้งแรก / ตั้งใหม่: หากล้อง → กรอกรหัส → เลือกว่าเป็นกล้องไหนในแอป → บันทึก agent.json"""
    import getpass
    cfg = {}
    if os.path.exists(CFG_PATH):
        with open(CFG_PATH, encoding='utf-8') as f:
            cfg = json.load(f)
    cfg.setdefault('server', DEFAULT_SERVER)
    cfg.setdefault('port', 8765)
    cameras = {}
    print('\n========== ตั้งค่ากล้อง PlantoBox ==========')

    # รหัสเชื่อมต่อเซิร์ฟเวอร์ (มีอยู่แล้วใน agent.json ถ้าก๊อปโฟลเดอร์มาทั้งโฟลเดอร์)
    app_cams = None
    while app_cams is None:
        if not cfg.get('token'):
            cfg['token'] = getpass.getpass('รหัสเชื่อมต่อเซิร์ฟเวอร์ (พิมพ์แล้วไม่แสดง): ').strip()
        try:
            app_cams = post_json(cfg['server'], '/api/agent/cameras', {'token': cfg['token']})['cameras']
        except urllib.error.HTTPError as e:
            if e.code == 403:
                print('รหัสเชื่อมต่อไม่ถูกต้อง ลองใหม่')
                cfg['token'] = ''
            else:
                print('เซิร์ฟเวอร์ตอบผิดปกติ', e.code, 'ลองใหม่ใน 5 วินาที')
                time.sleep(5)
        except Exception as e:
            print('ต่อเน็ตไม่ได้', type(e).__name__, 'ตรวจอินเทอร์เน็ตแล้วกด Enter')
            input()

    while True:
        print('\nกำลังค้นหากล้องในวงแลน...')
        found = sadp_discover()
        if not found:
            # SADP โดนไฟร์วอลล์บล็อกได้ ไล่หาเครื่องที่เปิดพอร์ตกล้อง (RTSP 554) แทน
            try:
                found = [{'ip': ip, 'mac': '', 'model': 'อุปกรณ์ที่เปิดพอร์ตกล้อง', 'port': 80} for ip in scan_lan(554)]
            except Exception:
                found = []
        for i, cam in enumerate(found, 1):
            print(f'  {i}. {cam["model"]}  IP {cam["ip"]}' + (f'  MAC {cam["mac"]}' if cam['mac'] else ''))
        if not found:
            print('  ไม่เจอกล้องอัตโนมัติ (พิมพ์ IP กล้องเองได้)')
        pick = ask('เลือกหมายเลขกล้อง หรือพิมพ์ IP กล้อง (Enter = ค้นหาใหม่)')
        if not pick:
            continue
        if pick.isdigit() and 1 <= int(pick) <= len(found):
            host, http_port = found[int(pick) - 1]['ip'], found[int(pick) - 1]['port']
        elif re.fullmatch(r'\d+\.\d+\.\d+\.\d+', pick):
            host, http_port = pick, 80
        else:
            print('ไม่ถูกต้อง')
            continue

        username = ask('ชื่อผู้ใช้กล้อง', 'admin')
        password = getpass.getpass('รหัสผ่านกล้อง (พิมพ์แล้วไม่แสดง): ')
        cam = {'host': host, 'username': username, 'password': password}
        if http_port != 80:
            cam['http_port'] = http_port
        try:
            _, body = camera_get(cam, '/ISAPI/System/deviceInfo', timeout=6)
            info = body.decode('utf-8', 'ignore')
            mac = (re.search(r'<macAddress>(.*?)</macAddress>', info) or [None, ''])[1].lower()
            model = (re.search(r'<model>(.*?)</model>', info) or [None, 'กล้อง'])[1]
            if mac:
                cam['mac'] = mac
            print(f'เชื่อมกล้องสำเร็จ: {model}')
        except urllib.error.HTTPError as e:
            print('รหัสกล้องไม่ถูกต้อง' if e.code == 401 else f'กล้องตอบผิดปกติ ({e.code})')
            continue
        except Exception as e:
            print('ต่อกล้องไม่ได้', type(e).__name__)
            continue

        print('\nกล้องในแอป:')
        for i, c in enumerate(app_cams, 1):
            state = 'ออนไลน์' if c['status'] == 'active' else 'ออฟไลน์'
            print(f'  {i}. {c["name"]}  ({c.get("farm") or "-"})  {state}')
        while True:
            slot = ask('กล้องตัวนี้คือกล้องหมายเลขไหนในแอป')
            if slot.isdigit() and 1 <= int(slot) <= len(app_cams):
                break
            print('ไม่ถูกต้อง')
        target = app_cams[int(slot) - 1]
        cameras[str(target['id'])] = cam
        print(f'ผูกกับ "{target["name"]}" แล้ว')

        if len(cameras) >= 4 or ask('เพิ่มกล้องอีกตัวไหม (y/n)', 'n').lower() != 'y':
            break

    cfg['cameras'] = cameras
    with open(CFG_PATH, 'w', encoding='utf-8') as f:
        json.dump(cfg, f, ensure_ascii=False, indent=2)
    try:
        os.chmod(CFG_PATH, 0o600)
    except OSError:
        pass
    print('บันทึกการตั้งค่าแล้ว\n')


def want_setup():
    """เปิดโปรแกรมแล้วกด S ภายใน 5 วินาที = ตั้งค่ากล้องใหม่"""
    if '--setup' in sys.argv or not os.path.exists(CFG_PATH):
        return True
    if os.name == 'nt' and sys.stdin and sys.stdin.isatty():
        import msvcrt
        print('กด S ภายใน 5 วินาทีเพื่อตั้งค่ากล้องใหม่ (ไม่กด = เริ่มเชื่อมต่อ)')
        end = time.time() + 5
        while time.time() < end:
            if msvcrt.kbhit() and msvcrt.getwch().lower() in ('s', 'ห'):
                return True
            time.sleep(0.1)
    return False


if want_setup():
    setup_wizard()
with open(CFG_PATH, encoding='utf-8') as f:
    CFG = json.load(f)


def which(name):
    for cand in (name + '.exe', name):
        local = os.path.join(BIN, cand)
        if os.path.isfile(local):
            return local
    return shutil.which(name)

TOKEN = CFG['token']
PORT = int(CFG.get('port', 8765))
SERVER = CFG['server'].rstrip('/')
CAMERAS = {str(k): v for k, v in CFG['cameras'].items()}


def log(*a):
    print(time.strftime('%Y-%m-%d %H:%M:%S'), *a, flush=True)


def find_ffmpeg():
    exe = which('ffmpeg')
    if exe:
        return exe
    try:
        import imageio_ffmpeg  # type: ignore
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


FFMPEG = find_ffmpeg()
HQ_LOCK = threading.Lock()  # เปิด RTSP ทีละครั้ง กล้องจะได้ไม่ปฏิเสธ


LAST_SCAN = {}


def rediscover(cam_id, cam):
    """กล้องเปลี่ยน IP (เราเตอร์แจกใหม่) ให้ไล่หาในวงแลนจาก MAC แล้วจำ IP ใหม่ลง agent.json"""
    mac = (cam.get('mac') or '').lower()
    if not mac or time.time() - LAST_SCAN.get(cam_id, 0) < 120:
        return False
    LAST_SCAN[cam_id] = time.time()
    try:
        prefix = local_subnet()
    except Exception:
        return False
    log(f'กล้อง {cam_id} ไม่ตอบ กำลังหาในวงแลน {prefix}0/24')
    open_hosts = [c['ip'] for c in sadp_discover(2.5) if c['mac'] == mac]
    if not open_hosts:
        open_hosts = scan_lan(cam.get('http_port', 80), prefix)

    for ip in open_hosts:
        try:
            _, body = camera_get({**cam, 'host': ip}, '/ISAPI/System/deviceInfo', timeout=4)
            if mac in body.decode('utf-8', 'ignore').lower():
                cam['host'] = ip
                CFG['cameras'][cam_id]['host'] = ip
                with open(CFG_PATH, 'w', encoding='utf-8') as f:
                    json.dump(CFG, f, ensure_ascii=False, indent=2)
                log(f'เจอกล้อง {cam_id} ที่ {ip} บันทึกแล้ว')
                return True
        except Exception:
            continue
    log(f'ไม่เจอกล้อง {cam_id} ในวงแลน ตรวจว่ากล้องเปิดอยู่และต่อเน็ตบ้านเดียวกัน')
    return False


def snapshot(cam):
    for path in ('/ISAPI/Streaming/channels/102/picture', '/ISAPI/Streaming/channels/101/picture'):
        try:
            ctype, body = camera_get(cam, path)
            if 'image' in ctype and body:
                return body
        except Exception:
            continue
    return None


def snapshot_hq(cam):
    if not FFMPEG:
        return None
    user = urllib.parse.quote(cam['username'], safe='')
    pw = urllib.parse.quote(cam['password'], safe='')
    rtsp = f"rtsp://{user}:{pw}@{cam['host']}:{cam.get('rtsp_port', 554)}/Streaming/Channels/101"
    cmd = [FFMPEG, '-hide_banner', '-loglevel', 'error', '-rtsp_transport', 'tcp', '-i', rtsp,
           '-frames:v', '1', '-vf', 'scale=1920:-2', '-q:v', '3', '-f', 'image2', '-vcodec', 'mjpeg', 'pipe:1']
    with HQ_LOCK:
        try:
            out = subprocess.run(cmd, capture_output=True, timeout=20)
        except Exception:
            return None
    return out.stdout if out.returncode == 0 and out.stdout else None


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):  # ไม่ log URL เพราะมี token
        pass

    def reply(self, code, body=b'', ctype='text/plain'):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urllib.parse.urlparse(self.path)
        q = urllib.parse.parse_qs(url.query)
        if not hmac.compare_digest(q.get('token', [''])[0], TOKEN):
            return self.reply(403, b'forbidden')
        m = re.fullmatch(r'/snap/(\d+)', url.path)
        if not m:
            return self.reply(200 if url.path == '/ping' else 404, b'ok' if url.path == '/ping' else b'not found')
        cam = CAMERAS.get(m.group(1))
        if not cam:
            return self.reply(404, b'no camera')
        img = snapshot_hq(cam) if q.get('hq', ['0'])[0] == '1' else None
        img = img or snapshot(cam)
        if not img and rediscover(m.group(1), cam):
            img = snapshot(cam)
        if not img:
            return self.reply(502, b'camera not responding')
        return self.reply(200, img, 'image/jpeg')


def register(tunnel_url):
    body = json.dumps({'token': TOKEN, 'url': tunnel_url, 'cameras': [int(k) for k in CAMERAS]}).encode()
    req = urllib.request.Request(f'{SERVER}/api/agent/register', data=body,
                                 headers={'Content-Type': 'application/json', 'User-Agent': 'PlantoBoxAgent/1.0'})
    with urllib.request.urlopen(req, timeout=20) as res:
        return res.status


def run_tunnel():
    """เปิด cloudflared ค้างไว้ อ่านที่อยู่ใหม่ แจ้งเซิร์ฟเวอร์ ตายแล้วเปิดใหม่"""
    exe = which('cloudflared')
    if not exe:
        log('ไม่พบ cloudflared ติดตั้งก่อน')
        sys.exit(1)
    while True:
        proc = subprocess.Popen([exe, 'tunnel', '--no-autoupdate', '--url', f'http://127.0.0.1:{PORT}'],
                                stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        current = {'url': None}

        def heartbeat():
            # แจ้งซ้ำทุก 5 นาที เผื่อเซิร์ฟเวอร์พลาดรอบแรก
            while proc.poll() is None:
                time.sleep(300)
                if current['url'] and proc.poll() is None:
                    try:
                        register(current['url'])
                    except Exception as e:
                        log('แจ้งเซิร์ฟเวอร์ไม่สำเร็จ', type(e).__name__)

        threading.Thread(target=heartbeat, daemon=True).start()
        for line in proc.stdout:
            m = re.search(r'https://[a-z0-9-]+\.trycloudflare\.com', line)
            if m and m.group(0) != current['url']:
                current['url'] = m.group(0)
                time.sleep(5)  # รอ tunnel พร้อมก่อน
                for attempt in range(10):
                    try:
                        register(current['url'])
                        log('เชื่อมต่อแล้ว แจ้งเซิร์ฟเวอร์สำเร็จ')
                        break
                    except Exception as e:
                        log('แจ้งเซิร์ฟเวอร์ไม่สำเร็จ ลองใหม่', type(e).__name__)
                        time.sleep(10)
        proc.wait()
        log('tunnel หลุด เปิดใหม่ใน 10 วินาที')
        time.sleep(10)


if __name__ == '__main__':
    log(f'PlantoBox Agent พอร์ต {PORT} กล้อง {", ".join(CAMERAS)} ffmpeg {"มี" if FFMPEG else "ไม่มี (ใช้ภาพปกติ)"}')
    threading.Thread(target=lambda: ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever(), daemon=True).start()
    run_tunnel()
