# ให้ PlantoBox เปิดเองทุกครั้งที่เปิดเครื่อง และไม่ให้เครื่องหลับตอนเสียบปลั๊ก
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$root = Split-Path -Parent $PSScriptRoot
$startup = [Environment]::GetFolderPath('Startup')
$link = Join-Path $startup 'PlantoBox.lnk'

if (Test-Path $link) {
    $ans = Read-Host 'ตั้งให้เปิดเองไว้แล้ว ต้องการยกเลิกไหม (y/n)'
    if ($ans -eq 'y') { Remove-Item $link -Force; Write-Host 'ยกเลิกแล้ว' }
    exit 0
}

$shell = New-Object -ComObject WScript.Shell
$sc = $shell.CreateShortcut($link)
$sc.TargetPath = Join-Path $root 'PlantoBox.cmd'
$sc.WorkingDirectory = $root
$sc.WindowStyle = 7   # เปิดแบบย่อหน้าต่าง
$sc.Save()
Write-Host 'ตั้งแล้ว: เปิดเครื่องเมื่อไหร่ PlantoBox เปิดเองทุกครั้ง'

# เครื่องหลับ = กล้องหลุด ปิดการหลับเฉพาะตอนเสียบปลั๊ก (จอยังดับได้ตามปกติ)
powercfg /change standby-timeout-ac 0
powercfg /change hibernate-timeout-ac 0
Write-Host 'ตั้งไม่ให้เครื่องหลับตอนเสียบปลั๊กแล้ว'
