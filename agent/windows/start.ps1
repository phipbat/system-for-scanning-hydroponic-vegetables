# PlantoBox: เตรียมโปรแกรมที่ต้องใช้ (ครั้งแรกครั้งเดียว) แล้วเปิดตัวเชื่อมกล้องค้างไว้
# ไม่ต้องติดตั้ง Python เอง ทุกอย่างอยู่ในโฟลเดอร์นี้ (runtime\ และ bin\)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$root = Split-Path -Parent $PSScriptRoot
$bin = Join-Path $root 'bin'
$pyDir = Join-Path $root 'runtime\python'
$py = Join-Path $pyDir 'python.exe'
New-Item -ItemType Directory -Force $bin | Out-Null

function Get-File($url, $out) {
    Write-Host "กำลังดาวน์โหลด $(Split-Path $out -Leaf) ..."
    Invoke-WebRequest -Uri $url -OutFile $out -UseBasicParsing
}

try {
    if (-not (Test-Path $py)) {
        $zip = Join-Path $env:TEMP 'plantobox-python.zip'
        Get-File 'https://www.python.org/ftp/python/3.12.8/python-3.12.8-embed-amd64.zip' $zip
        New-Item -ItemType Directory -Force $pyDir | Out-Null
        Expand-Archive -Path $zip -DestinationPath $pyDir -Force
        Remove-Item $zip -Force
    }
    if (-not (Test-Path (Join-Path $bin 'cloudflared.exe'))) {
        Get-File 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' (Join-Path $bin 'cloudflared.exe')
    }
} catch {
    Write-Host "ดาวน์โหลดไม่สำเร็จ: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host 'ตรวจอินเทอร์เน็ตแล้วเปิดใหม่อีกครั้ง'
    exit 1
}

# ffmpeg ใช้ดึงภาพชัด (2560x1440) ให้ AI วิเคราะห์ ไม่มีก็ยังใช้งานได้ด้วยภาพปกติ
if (-not (Test-Path (Join-Path $bin 'ffmpeg.exe'))) {
    try {
        Write-Host 'ดาวน์โหลดตัวช่วยภาพชัด (ประมาณ 120 MB ครั้งแรกครั้งเดียว) ...'
        $zip = Join-Path $env:TEMP 'plantobox-ffmpeg.zip'
        $tmp = Join-Path $env:TEMP 'plantobox-ffmpeg'
        Get-File 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip' $zip
        Expand-Archive -Path $zip -DestinationPath $tmp -Force
        Get-ChildItem $tmp -Recurse -Filter 'ffmpeg.exe' | Select-Object -First 1 | Copy-Item -Destination $bin
        Remove-Item $zip, $tmp -Recurse -Force
    } catch {
        Write-Host 'ดาวน์โหลดตัวช่วยภาพชัดไม่สำเร็จ ใช้ภาพปกติไปก่อน' -ForegroundColor Yellow
    }
}

$env:PYTHONIOENCODING = 'utf-8'
$env:PYTHONUTF8 = '1'
$agent = Join-Path $root 'plantobox_agent.py'
$first = $args
while ($true) {
    & $py $agent @first
    $first = @()
    Write-Host 'ตัวเชื่อมกล้องหยุดทำงาน เปิดใหม่ใน 10 วินาที (ปิดหน้าต่างนี้ถ้าต้องการหยุด)' -ForegroundColor Yellow
    Start-Sleep -Seconds 10
}
