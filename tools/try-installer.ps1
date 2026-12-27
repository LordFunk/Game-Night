# Runs on the Windows computer of GitHub: installs the game, starts it, connects like a phone, updates it, removes it.
$ErrorActionPreference = 'Stop'
$setup = Resolve-Path 'dist/Install Game Night.exe'; $dir = "$env:ProgramFiles\Game Night"; $exe = "$dir\Game Night.exe"
$music = Join-Path ([Environment]::GetFolderPath('MyMusic')) 'GameNightSongs'; $version = (Get-Content package.json | ConvertFrom-Json).version
function Check($what, $ok) { if (-not $ok) { throw "NOT OK: $what" }; Write-Host "ok: $what" }
function Picture($name) { Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $p = New-Object Drawing.Bitmap $b.Width, $b.Height; [Drawing.Graphics]::FromImage($p).CopyFromScreen(0, 0, 0, 0, $p.Size); $p.Save("$PWD\dist\$name.png") }
function Info { for ($i = 0; $i -lt 60; $i++) { try { return Invoke-RestMethod 'http://127.0.0.1:3000/api/info' -TimeoutSec 2 } catch { Start-Sleep 1 } }; Picture 'no-answer'; Get-Process | Where-Object { $_.MainWindowTitle } | Format-Table Name, MainWindowTitle | Out-String | Write-Host; Get-Process 'Game Night' -ErrorAction SilentlyContinue | Format-Table Id, CPU | Out-String | Write-Host; Get-Content out.txt, err.txt -ErrorAction SilentlyContinue | Write-Host; Get-NetTCPConnection -State Listen | Where-Object LocalPort -In 3000..3005 | Format-Table LocalPort, OwningProcess | Out-String | Write-Host; throw 'NOT OK: the game does not answer' }
function Quit { Get-Process 'Game Night' -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 3 }
function Rules { @(Get-NetFirewallRule -DisplayName 'Game Night' -ErrorAction SilentlyContinue) }

# somebody who has the old version: a folder in C:\Games with a song, and an icon on the desktop
New-Item -ItemType Directory -Force 'C:\Games\Game Night\Songs\Music quiz', 'C:\Games\Game Night\app' | Out-Null
Set-Content 'C:\Games\Game Night\Songs\Music quiz\Queen - Old Song.mp3' 'not really music'; Set-Content 'C:\Games\Game Night\app\Game Night.exe' 'old'
$link = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Game Night.lnk'; $l = (New-Object -ComObject WScript.Shell).CreateShortcut($link); $l.TargetPath = 'C:\Games\Game Night\app\Game Night.exe'; $l.Save()

# and a song in the folder of version 1.0
$v1 = Join-Path ([Environment]::GetFolderPath('MyMusic')) 'Game Night'; New-Item -ItemType Directory -Force "$v1\Songs\Reverse music quiz", "$v1\Musical chairs music" | Out-Null
Set-Content "$v1\Songs\Reverse music quiz\Abba - One.mp3" 'not really music'; Set-Content "$v1\Musical chairs music\walk.mp3" 'not really music'

Start-Process $setup -ArgumentList '/S' -Wait
Check 'the program is installed' (Test-Path $exe)
Check 'icon on the desktop' (Test-Path "$env:PUBLIC\Desktop\Game Night.lnk")
Check 'icon in the start menu' (Test-Path "$env:ProgramData\Microsoft\Windows\Start Menu\Programs\Game Night.lnk")
$r = Rules; Check 'one firewall rule, allowed, for every kind of network' ($r.Count -eq 1 -and $r[0].Action -eq 'Allow' -and $r[0].Enabled -eq 'True' -and $r[0].Profile -eq 'Any')
Check 'only for devices in the same network' (($r[0] | Get-NetFirewallAddressFilter).RemoteAddress -match 'LocalSubnet')

Start-Process $exe -RedirectStandardOutput out.txt -RedirectStandardError err.txt; $i = Info
Check "the game runs, version $($i.version)" ($i.version -eq $version)
$page = Invoke-WebRequest $i.joinUrl -UseBasicParsing; Check "a phone gets the page at $($i.joinUrl)" ($page.StatusCode -eq 200)
Start-Sleep 12; Picture 'started'
Check 'songs of version 1.0 came along' ((Test-Path "$music\Reverse music quiz\Abba - One.mp3") -and (Test-Path "$music\Musical chairs\walk.mp3") -and (Test-Path "$v1\Songs\Reverse music quiz\Abba - One.mp3"))
$sl = Join-Path ([Environment]::GetFolderPath('Desktop')) 'GameNightSongs.lnk'; Check 'icon for the songs' ((Test-Path $sl) -and (New-Object -ComObject WScript.Shell).CreateShortcut($sl).TargetPath -eq $music)
Check 'old songs came along' (Test-Path "$music\Music quiz\Queen - Old Song.mp3"); Check 'old icon is gone' (-not (Test-Path $link)); Check 'old songs are still in the old place' (Test-Path 'C:\Games\Game Night\Songs\Music quiz\Queen - Old Song.mp3')
$data = "$env:APPDATA\game-night-platform\data"; Check 'players and points are in the usual place' (Test-Path $data)

# an update, while the game is still open
Set-Content "$data\keep-me.txt" 'x'; Start-Process $setup -ArgumentList '/S' -Wait
Check 'after an update the songs are there' (Test-Path "$music\Music quiz\Queen - Old Song.mp3"); Check 'the icon for the songs is still there' (Test-Path $sl); Check 'and the points' (Test-Path "$data\keep-me.txt"); Check 'still one firewall rule' ((Rules).Count -eq 1)
Quit; Start-Process $exe; Check 'it starts again' ((Info).version -eq $version); Quit

# by hand: the question about the desktop icon, answered with No
Add-Type -AssemblyName System.Windows.Forms; Start-Process $setup
for ($i = 0; $i -lt 90; $i++) { Start-Sleep 1; $ask = Get-Process | Where-Object { $_.ProcessName -like 'Install Game Night*' -and $_.MainWindowTitle }; if ($ask -and (Test-Path $exe) -and (Rules).Count -eq 1 -and $i -gt 20) { break } }
Start-Sleep 5; Picture 'question'; $ask | Format-Table Name, MainWindowTitle | Out-String | Write-Host
(New-Object -ComObject WScript.Shell).AppActivate(($ask | Select-Object -First 1).Id) | Out-Null; Start-Sleep 1; [System.Windows.Forms.SendKeys]::SendWait('n')
Check 'after the question the game starts by itself' ((Info).version -eq $version); Start-Sleep 5; Picture 'after-no'
Check 'No means no icon on the desktop' (-not (Test-Path "$env:PUBLIC\Desktop\Game Night.lnk")); Check 'but it is in the start menu' (Test-Path "$env:ProgramData\Microsoft\Windows\Start Menu\Programs\Game Night.lnk"); Quit

$un = Get-ChildItem $dir -Filter 'Uninstall*.exe' | Select-Object -First 1; Start-Process $un.FullName -ArgumentList '/S' -Wait; Start-Sleep 8
Check 'removed again' (-not (Test-Path $exe)); Check 'the firewall rule is gone' ((Rules).Count -eq 0); Check 'songs and points stay' ((Test-Path "$music\Music quiz\Queen - Old Song.mp3") -and (Test-Path "$data\keep-me.txt"))
