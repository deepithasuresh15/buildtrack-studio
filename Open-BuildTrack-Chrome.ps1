param([ValidateRange(1024,65535)][int]$Port=5000,[switch]$VerifyOnly)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$loopback="http://127.0.0.1:$Port"
$url="http://localhost:$Port"

function Find-Chrome {
  $candidates=@(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  )
  foreach($key in @('HKCU:\Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe','HKLM:\Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe')){
    try { $value=(Get-Item -LiteralPath $key -ErrorAction Stop).GetValue('')
      if($value){ $candidates+=([string]$value).Trim('"') }
    } catch {}
  }
  foreach($candidate in $candidates){
    if($candidate -and (Test-Path -LiteralPath $candidate -PathType Leaf)){
      return (Resolve-Path -LiteralPath $candidate).Path
    }
  }
  throw 'Google Chrome was not found in its standard installation paths. Install Chrome or open it yourself and paste the local URL.'
}
function Ready {
  try {
    $h=Invoke-RestMethod "$loopback/api/health" -TimeoutSec 2
    $page=Invoke-WebRequest "$loopback/" -UseBasicParsing -TimeoutSec 2
    return ($h.ok -eq $true -and $page.StatusCode -eq 200 -and $page.Content -match '<title>BuildTrack')
  } catch { return $false }
}
function Port-InUse {
  $tcp=New-Object System.Net.Sockets.TcpClient
  try {
    $conn=$tcp.ConnectAsync('127.0.0.1',$Port)
    if($conn.Wait(600)){return $tcp.Connected}
    return $false
  } catch { return $false } finally {$tcp.Dispose()}
}
try {
  $chrome=Find-Chrome
  if(-not (Ready)){
    if(Port-InUse){throw "Port $Port is already occupied by a service that is not a ready BuildTrack app. No other service was stopped."}
    if(-not (Test-Path -LiteralPath (Join-Path $root 'node_modules'))){throw 'BuildTrack dependencies are missing. In VS Code run npm.cmd ci first.'}
    if(-not (Test-Path -LiteralPath (Join-Path $root 'dist\index.html'))){throw 'The production build is missing. In VS Code run npm.cmd run build first.'}
    $node=(Get-Command node.exe -ErrorAction Stop).Source
    $stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
    # PORT is scoped only to this launcher and the child server process.
    $env:PORT="$Port"
    $server=Start-Process -FilePath $node -ArgumentList '--env-file-if-exists=.env','server/index.mjs' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root "launcher-$stamp.stdout.log") -RedirectStandardError (Join-Path $root "launcher-$stamp.stderr.log") -PassThru
    $deadline=(Get-Date).AddSeconds(20)
    while((Get-Date) -lt $deadline -and -not (Ready)){
      if($server.HasExited){throw "BuildTrack exited. See launcher-$stamp.stderr.log in the project."}
      Start-Sleep -Milliseconds 500
    }
    if(-not (Ready)){throw "BuildTrack did not become ready on $url. Check the project launcher log."}
    Write-Host "Started BuildTrack on $url."
  }else{
    Write-Host "BuildTrack is already running on $url."
  }
  Write-Host "Verified Chrome: $chrome"
  if($VerifyOnly){
    Write-Host "Verification passed; no browser window opened."
    exit 0
  }
  # Launch the explicit Chrome executable, not Windows' URL handler or ChatGPT's link router.
  Start-Process -FilePath $chrome -ArgumentList $url
  Write-Host "Opened $url in Google Chrome."
  exit 0
}catch{
  Write-Host "BuildTrack launcher: $($_.Exception.Message)" -ForegroundColor Red
  exit 1
}

