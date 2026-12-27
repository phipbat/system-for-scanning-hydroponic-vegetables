# PlantoBox Agent

This program connects the camera on your home network to the PlantoBox server on Cloudflare. Run it on a device that stays on at home, so the Mac doesn't need to be on and the router doesn't need to change.

- It opens a tunnel out to Cloudflare by itself. Outbound only, so the router is never touched.
- Every time the device restarts or the internet drops, the tunnel address changes. The program reports the new address to the server automatically, so nobody has to re-enter it in the app.
- The server gets two kinds of image through it:
  - a quick image for the live view
  - a full-resolution 1920 image from the main stream, for AI analysis

Only one device should run this program at a time. Whichever device reported its address last is the one the server uses.

## คอมพิวเตอร์ Windows (ง่ายที่สุด)

1. ก๊อปโฟลเดอร์ `agent` ทั้งโฟลเดอร์ไปไว้ในคอมที่บ้าน (ต่อเน็ตวงเดียวกับกล้อง)
   ถ้าก๊อปมาทั้งโฟลเดอร์ ไฟล์ `agent.json` จะติดมาด้วย ไม่ต้องกรอกรหัสเชื่อมต่อใหม่
2. ดับเบิลคลิก `PlantoBox.cmd`
   - ครั้งแรกจะดาวน์โหลดสิ่งที่ต้องใช้เอง (Python แบบพกพา, cloudflared, ffmpeg) ไม่ต้องติดตั้งอะไร
   - ถ้ายังไม่เคยตั้งค่า จะค้นหากล้องในวงแลนให้เลือก กรอกชื่อผู้ใช้/รหัสกล้อง แล้วเลือกว่าเป็นกล้องไหนในแอป
   - Windows ถามเรื่องไฟร์วอลล์ให้กด "อนุญาต"
3. เปิดหน้าต่างค้างไว้ แอปดูกล้องได้ทั้งในวงแลนและนอกบ้าน
4. (แนะนำ) ดับเบิลคลิก `PlantoBox-Autostart.cmd` ให้เปิดเองทุกครั้งที่เปิดเครื่อง และไม่ให้เครื่องหลับตอนเสียบปลั๊ก

ตั้งค่ากล้องใหม่ (เปลี่ยนกล้อง เปลี่ยนรหัส เพิ่มกล้อง): ดับเบิลคลิก `PlantoBox-Setup.cmd`
หรือเปิด `PlantoBox.cmd` แล้วกด S ภายใน 5 วินาที

กล้องเปลี่ยน IP (ย้ายสายแลน/เราเตอร์แจกใหม่): ไม่ต้องทำอะไร โปรแกรมหากล้องจาก MAC แล้วจำ IP ใหม่เอง
ตัวเชื่อมปิดไปเกิน 11 นาที แอปจะขึ้นกล้องเป็นออฟไลน์ เปิดกลับมาแล้วออนไลน์เอง

เครื่อง Mac / Raspberry Pi / Linux: `python3 plantobox_agent.py` (ครั้งแรกจะเข้าหน้าตั้งค่าเอง, ตั้งใหม่ใช้ `--setup`)

## Files

- `plantobox_agent.py`: the program. It uses only standard Python, with no extra libraries to install.
- `agent.json`: settings. It holds the camera password and the secret token, so don't share it and don't commit it to git. Copy it from the Mac that set up the system.

## Install on a Raspberry Pi (Raspberry Pi OS)

```bash
sudo apt update && sudo apt install -y python3 ffmpeg
# cloudflared for ARM64 (32-bit Pi: use cloudflared-linux-arm instead)
curl -L -o cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64
sudo install cloudflared /usr/local/bin/
mkdir -p ~/plantobox && cd ~/plantobox   # put plantobox_agent.py and agent.json here
python3 plantobox_agent.py               # test: you should see "เชื่อมต่อแล้ว แจ้งเซิร์ฟเวอร์สำเร็จ"
```

To make it start every time the device boots, create `/etc/systemd/system/plantobox.service`:

```ini
[Unit]
Description=PlantoBox Agent
After=network-online.target
Wants=network-online.target

[Service]
WorkingDirectory=/home/pi/plantobox
ExecStart=/usr/bin/python3 /home/pi/plantobox/plantobox_agent.py
Restart=always
RestartSec=10
User=pi

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now plantobox
journalctl -u plantobox -f   # view the log
```

## Install on an old Android phone (Termux)

1. Install **Termux** and **Termux:Boot** from F-Droid. The Play Store versions are outdated.
2. In Termux:

```bash
pkg update && pkg install -y python ffmpeg cloudflared
termux-wake-lock                          # keep running while the screen is off
mkdir -p ~/plantobox && cd ~/plantobox    # put plantobox_agent.py and agent.json here
python plantobox_agent.py
```

3. To make it start every time the phone boots:

```bash
mkdir -p ~/.termux/boot
printf '#!/data/data/com.termux/files/usr/bin/sh\ntermux-wake-lock\ncd ~/plantobox && python plantobox_agent.py >> agent.log 2>&1\n' > ~/.termux/boot/plantobox
chmod +x ~/.termux/boot/plantobox
```

4. Phone settings:
   - Turn off battery optimization for Termux.
   - Leave it plugged in.
   - Connect to the same Wi-Fi as the camera.

## Checking it works

- The log should say "เชื่อมต่อแล้ว แจ้งเซิร์ฟเวอร์สำเร็จ".
- The camera page in the app should show a live image.
- If it says "camera not responding", the device can't reach the camera. Check that the camera has power, the LAN cable is plugged in, and the IP in `agent.json` is correct.
