<#
.SYNOPSIS
  Autodespliegue de Trek (Windows / Docker Desktop).

.DESCRIPTION
  Mira si hay commits nuevos en origin/main y, si los hay, los trae y reconstruye
  Trek. Si Trek no queda sano, vuelve a la version anterior.
  Lo lanza una tarea programada cada 5 minutos (instalar-autodespliegue-windows.ps1);
  tambien se puede lanzar a mano:
    powershell -ExecutionPolicy Bypass -File C:\003Trek\trek-main\despliegue\autodespliegue.ps1

  Es el gemelo de autodespliegue.sh (VPS): las dos maquinas siguen la misma rama
  y hacen lo mismo, cada una con su base de datos.

.PARAMETER Forzar
  Reconstruye aunque no haya commits nuevos.
#>
[CmdletBinding()]
param(
  [string]$Proyecto = '',          # por defecto, la carpeta que contiene despliegue\
  [string]$Rama = 'main',
  [int]$EsperaMin = 2,          # el ultimo commit tiene que tener esta edad (no desplegar a medias una tanda de push)
  [string]$AvisoUrl = '',       # p. ej. https://ntfy.sh/tu-tema-secreto
  [string]$Nombre = 'Windows',
  [switch]$Forzar
)

$ErrorActionPreference = 'Continue'
# Windows PowerShell 5.1 deja $PSScriptRoot vacio en los valores por defecto de param(): se calcula aqui
if (-not $Proyecto) {
  $aqui = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
  $Proyecto = Split-Path -Parent $aqui
}
# Git y Docker Desktop en el PATH aunque la tarea arranque con un entorno minimo
foreach ($d in "$env:ProgramFiles\Git\cmd", "$env:ProgramFiles\Docker\Docker\resources\bin") {
  if ((Test-Path $d) -and ($env:Path -notlike "*$d*")) { $env:Path = "$d;$env:Path" }
}

$Estado = Join-Path $Proyecto '.autodespliegue'
$Log = Join-Path $Estado 'autodespliegue.log'
New-Item -ItemType Directory -Force -Path $Estado | Out-Null

function Log([string]$m) {
  $l = '{0} {1}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $m
  Add-Content -Path $Log -Value $l -Encoding UTF8
  Write-Host $l
}
function Aviso([string]$m) {
  Log $m
  if ($AvisoUrl) {
    try { Invoke-RestMethod -Method Post -Uri $AvisoUrl -Headers @{ Title = "Trek ($Nombre)" } -Body ([Text.Encoding]::UTF8.GetBytes($m)) -TimeoutSec 10 | Out-Null } catch { }
  }
}
# Aviso de un bloqueo (cambios sin commit, rama separada) solo la primera vez para cada commit
# pendiente; las vueltas siguientes salen sin decir nada hasta que cambie el commit o el motivo.
function Bloqueo([string]$motivo, [string]$m) {
  $clave = "$Nuevo $motivo"
  $previa = if (Test-Path "$Estado\bloqueado") { (Get-Content "$Estado\bloqueado" -Raw).Trim() } else { '' }
  if ($previa -ne $clave) { Set-Content "$Estado\bloqueado" $clave -Encoding ASCII; Aviso $m }
  exit 1
}
# Comando externo con su salida al log (via cmd para que stderr no se convierta en errores de PowerShell)
function Run([string]$cmd) {
  cmd /c "$cmd >> `"$Log`" 2>&1"
  return ($LASTEXITCODE -eq 0)
}

# Una sola ejecucion a la vez
try { $lock = [IO.File]::Open((Join-Path $Estado 'lock'), 'OpenOrCreate', 'ReadWrite', 'None') } catch { exit 0 }

try {
  Set-Location $Proyecto
  if ((Test-Path $Log) -and (Get-Item $Log).Length -gt 1MB) {
    $cola = Get-Content $Log -Tail 2000 -Encoding UTF8; Set-Content $Log $cola -Encoding UTF8
  }

  docker info *> $null
  if ($LASTEXITCODE -ne 0) { Log 'Docker Desktop no responde (no arrancado?); lo intento en la proxima'; exit 1 }

  $actual = (git rev-parse --abbrev-ref HEAD).Trim()
  if ($actual -ne $Rama) { Log "El repo esta en la rama '$actual', no en '$Rama': no despliego"; exit 1 }

  git fetch --quiet origin $Rama 2>$null
  if ($LASTEXITCODE -ne 0) { Log 'git fetch fallo (sin red?)'; exit 1 }
  $Antes = (git rev-parse HEAD).Trim()
  $Nuevo = (git rev-parse "origin/$Rama").Trim()

  if ($Antes -eq $Nuevo -and -not $Forzar) { exit 0 }

  if ($Antes -ne $Nuevo) {
    $fallido = if (Test-Path "$Estado\fallido") { (Get-Content "$Estado\fallido" -Raw).Trim() } else { '' }
    if ($fallido -eq $Nuevo -and -not $Forzar) { exit 0 }   # ya fallo: espera a otro commit
    $edad = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds() - [long](git log -1 --format=%ct $Nuevo)
    if ($edad -lt $EsperaMin * 60 -and -not $Forzar) { exit 0 }
    git diff --quiet HEAD
    if ($LASTEXITCODE -ne 0) { Bloqueo 'sin-commit' "Hay cambios sin commit en ${Proyecto}: no despliego $($Nuevo.Substring(0,7)) (git status para verlos)" }
    git merge --quiet --ff-only "origin/$Rama" 2>$null
    if ($LASTEXITCODE -ne 0) { Bloqueo 'separada' "La rama local se ha separado de origin/${Rama}: no despliego $($Nuevo.Substring(0,7)) (arreglalo a mano)" }
    Remove-Item "$Estado\bloqueado" -ErrorAction SilentlyContinue
  }

  $script:Cambios = @(git diff --name-only $Antes HEAD)
  $titulo = (git log --format=%s -1 HEAD)
  Log "Desplegando $($Antes.Substring(0,7)) -> $($Nuevo.Substring(0,7)): $titulo"

  # Hace falta reconstruir? No si solo cambio documentacion, la app Android o estos scripts.
  $ignorar = '^(docs/|wiki/|mobile/|migracion/|despliegue/|\.github/)|^[^/]+\.(md|txt|patch)$|^(arte|server)/.*\.md$'
  $necesitaBuild = $Forzar -or (@($script:Cambios | Where-Object { $_ -notmatch $ignorar }).Count -gt 0)

  function IpTrek { (docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' trek_app 2>$null) }
  function EsperarSano {
    $st = ''
    for ($i = 0; $i -lt 60; $i++) {   # hasta 5 minutos
      $st = (docker inspect -f '{{.State.Health.Status}}' trek_app 2>$null)
      if ($st -eq 'healthy') { return $true }
      Start-Sleep -Seconds 5
    }
    Log "Trek no queda sano (estado: $st)"
    return $false
  }
  function Desplegar {
    $ipAntes = IpTrek
    if ($script:Cambios -contains 'docker-compose.yml') {
      # Cambio el compose: se aplica a los servicios que ya estaban en marcha
      $serv = @(docker compose ps --services --status running)
      if ($serv.Count -eq 0) { $serv = @('trek', 'nginx') }
      if (-not (Run "docker compose up -d --build $($serv -join ' ')")) { return $false }
    } else {
      if (-not (Run 'docker compose up -d --build trek')) { return $false }
    }
    if (-not (EsperarSano)) { return $false }
    # nginx resuelve trek_app al arrancar: si cambio de IP, o cambio su config, se reinicia
    if ((IpTrek) -ne $ipAntes -or @($script:Cambios | Where-Object { $_ -like 'nginx/*' }).Count -gt 0) {
      if (-not (Run 'docker compose restart nginx')) { return $false }
    }
    return $true
  }

  if (-not $necesitaBuild) {
    if (@($script:Cambios | Where-Object { $_ -like 'nginx/*' }).Count -gt 0) { Run 'docker compose restart nginx' | Out-Null }
    Log 'Sin cambios que afecten a la imagen: codigo actualizado, sin reconstruir'
    Remove-Item "$Estado\fallido" -ErrorAction SilentlyContinue
    exit 0
  }

  if (Desplegar) {
    Remove-Item "$Estado\fallido" -ErrorAction SilentlyContinue
    Run 'docker image prune -f' | Out-Null
    Aviso "Desplegado $($Nuevo.Substring(0,7)): $titulo"
    exit 0
  }

  # --- Fallo: vuelta a la version anterior ---
  Run 'docker compose logs --tail 60 trek' | Out-Null
  Set-Content "$Estado\fallido" $Nuevo -Encoding ASCII
  if ($Antes -ne $Nuevo) {
    git reset --quiet --keep $Antes
    $script:Cambios = @(git diff --name-only $Nuevo $Antes)
    if (Desplegar) { Aviso "FALLO el despliegue de $($Nuevo.Substring(0,7)); vuelto a $($Antes.Substring(0,7)), que funciona. Log: $Log" }
    else { Aviso "FALLO el despliegue de $($Nuevo.Substring(0,7)) y TAMPOCO arranca $($Antes.Substring(0,7)). Revisa ya! Log: $Log" }
  } else {
    Aviso "FALLO la reconstruccion forzada de $($Nuevo.Substring(0,7)). Log: $Log"
  }
  exit 1
}
finally {
  if ($lock) { $lock.Dispose() }
}
