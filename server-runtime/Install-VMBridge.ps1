param([string]$Root='C:\TrollArena')
$ErrorActionPreference='Stop'
$relay=[IO.Path]::GetFullPath((Join-Path $Root 'Relay'))
if($relay -ne 'C:\TrollArena\Relay'){throw 'Review deployment paths before using a different VM layout.'}
$gateway=Join-Path $relay 'gateway.cjs'
$node=(Get-Content (Join-Path $Root 'ControlPanel\WebUpdate\web-apps.json') -Raw|ConvertFrom-Json).Node
$overview=Invoke-RestMethod 'http://127.0.0.1:8787/api/overview' -TimeoutSec 15
$health=Invoke-RestMethod 'http://127.0.0.1:13200/api/relay/health' -TimeoutSec 10
if($overview.active -or $overview.rooms.Count -or $health.rooms -or $health.connections){throw 'Wait until management jobs and game rooms are idle.'}
$text=[IO.File]::ReadAllText($gateway)
$marker='// SERVER_MANAGER_WEB_BRIDGE_V1'
if(!$text.Contains($marker)){
  $anchor='const server = http.createServer((req,res) => {'
  $route="  const create = req.method === 'POST' && pathname === '/api/rooms';"
  if(($text.Split(@($anchor),[StringSplitOptions]::None).Count -ne 2) -or !$text.Contains($route)){throw 'Gateway layout changed; review patch anchors.'}
  $declaration=@'
// SERVER_MANAGER_WEB_BRIDGE_V1
const serverManagerProxy = require('./server-manager-proxy.cjs').createServerManagerProxy({
  backendOrigin: upstream, audit: (event, details) => log(event, details)
});
'@
  $hook=@'
  if (pathname === '/api/admin/server-manager' || pathname.startsWith('/api/admin/server-manager/')) {
    void serverManagerProxy(req,res).catch(() => reply(res,502,{message:'Server manager unavailable.'}));
    return;
  }
'@
  $text=$text.Replace($anchor,$declaration+[Environment]::NewLine+$anchor).Replace($route,$hook+[Environment]::NewLine+$route)
}
$stamp=Get-Date -Format 'yyyyMMdd-HHmmss'
$backup=Join-Path $relay ('BridgeBackups\'+$stamp)
New-Item -ItemType Directory -Path $backup|Out-Null
$names=@('gateway.cjs','manager-agent-client.cjs','server-manager-proxy.cjs')
foreach($name in $names){$p=Join-Path $relay $name;if(Test-Path -LiteralPath $p){Copy-Item -LiteralPath $p -Destination (Join-Path $backup $name)}}
$candidate=Join-Path $backup 'gateway.candidate.cjs'
[IO.File]::WriteAllText($candidate,$text,(New-Object Text.UTF8Encoding($false)))
foreach($file in @($candidate,(Join-Path $PSScriptRoot 'manager-agent-client.cjs'),(Join-Path $PSScriptRoot 'server-manager-proxy.cjs'))){
  & $node --check $file
  if($LASTEXITCODE){throw 'Node syntax check failed; live relay unchanged.'}
}
$listener=Get-NetTCPConnection -LocalPort 13200 -State Listen|Select-Object -First 1
$owned=Get-CimInstance Win32_Process -Filter ("ProcessId="+$listener.OwningProcess)
if($owned.Name -ne 'node.exe' -or $owned.CommandLine -notlike '*C:\TrollArena\Relay\gateway.cjs*'){throw 'Unexpected relay listener owner.'}
function Stop-VerifiedRelayProcess($Expected) {
  try { Stop-Process -Id $Expected.ProcessId -Force -ErrorAction Stop }
  catch {
    # Stopping the scheduled task may finish terminating its child concurrently.
    $remaining=Get-CimInstance Win32_Process -Filter ("ProcessId="+$Expected.ProcessId) -ErrorAction SilentlyContinue
    if($remaining -and $remaining.CreationDate -eq $Expected.CreationDate){throw}
  }
}
try {
  Stop-ScheduledTask 'TrollArena-Relay'
  $process=Get-CimInstance Win32_Process -Filter ("ProcessId="+$owned.ProcessId) -ErrorAction SilentlyContinue
  if($process -and $process.CreationDate -eq $owned.CreationDate){Stop-VerifiedRelayProcess $process}
  Copy-Item -LiteralPath $candidate -Destination $gateway -Force
  foreach($name in @('manager-agent-client.cjs','server-manager-proxy.cjs')){
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination (Join-Path $relay $name) -Force
  }
  Start-ScheduledTask 'TrollArena-Relay'
  $ready=$false
  for($i=0;$i -lt 20;$i++){Start-Sleep 1;try{$h=Invoke-RestMethod 'http://127.0.0.1:13200/api/relay/health' -TimeoutSec 2;if($h.relay -eq 'running'){$ready=$true;break}}catch{}}
  if(!$ready){throw 'Relay health check failed'}
  $request=[Net.HttpWebRequest]::Create('http://127.0.0.1:13200/api/admin/server-manager/overview')
  $status=0
  try{$response=$request.GetResponse();$status=[int]$response.StatusCode;$response.Close()}catch [Net.WebException] {$response=$_.Exception.Response;if($response){$status=[int]$response.StatusCode;$response.Close()}}
  if($status -ne 401){throw ('Expected anonymous denial, got '+$status)}
}catch{
  $failure=$_.Exception.Message
  Stop-ScheduledTask 'TrollArena-Relay'
  $newListener=Get-NetTCPConnection -LocalPort 13200 -State Listen -ErrorAction SilentlyContinue|Select-Object -First 1
  if($newListener){$process=Get-CimInstance Win32_Process -Filter ("ProcessId="+$newListener.OwningProcess);if($process.Name -eq 'node.exe' -and $process.CommandLine -like '*C:\TrollArena\Relay\gateway.cjs*'){Stop-VerifiedRelayProcess $process}}
  foreach($name in $names){$old=Join-Path $backup $name;if(Test-Path -LiteralPath $old){Copy-Item -LiteralPath $old -Destination (Join-Path $relay $name) -Force}}
  Start-ScheduledTask 'TrollArena-Relay'
  throw ('Bridge activation rolled back: '+$failure)
}
@{Phase='ServerManagerBridgeInstalled';Backup=$backup;AnonymousStatus=$status;Files=@($names|ForEach-Object {@{Name=$_;Hash=(Get-FileHash -LiteralPath (Join-Path $relay $_)).Hash}})}|ConvertTo-Json -Depth 5|Set-Content (Join-Path $relay 'bridge-install.json') -Encoding UTF8
Write-Output 'Bridge installed; relay healthy; anonymous requests denied.'
