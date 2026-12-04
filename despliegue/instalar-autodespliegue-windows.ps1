<#
.SYNOPSIS
  Instala el autodespliegue de Trek en Windows: una tarea programada que cada
  5 minutos lanza despliegue\autodespliegue.ps1, sin ventana.

.DESCRIPTION
  Ejecutalo en PowerShell COMO ADMINISTRADOR (una sola vez):
    cd C:\003Trek\trek-main
    powershell -ExecutionPolicy Bypass -File .\despliegue\instalar-autodespliegue-windows.ps1

  La tarea corre con tu usuario, este o no abierta la sesion (no guarda tu
  contrasena). Docker Desktop tiene que estar arrancado: si no lo esta, la
  tarea lo anota en el log y lo intenta en la siguiente vuelta.

.EXAMPLE
  .\despliegue\instalar-autodespliegue-windows.ps1 -AvisoUrl https://ntfy.sh/tu-tema-secreto
.EXAMPLE
  .\despliegue\instalar-autodespliegue-windows.ps1 -Desinstalar
#>
[CmdletBinding()]
param(
  [string]$Proyecto = '',          # por defecto, la carpeta que contiene despliegue\
  [string]$Rama = 'main',
  [string]$AvisoUrl = '',
  [int]$CadaMin = 5,
  [switch]$SoloConSesion,   # si con la sesion cerrada no ve Docker Desktop: corre solo con tu sesion abierta
  [switch]$Desinstalar
)
$ErrorActionPreference = 'Stop'
# Windows PowerShell 5.1 deja $PSScriptRoot vacio en los valores por defecto de param(): se calcula aqui
if (-not $Proyecto) {
  $aqui = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
  $Proyecto = Split-Path -Parent $aqui
}
$Tarea = 'Trek autodespliegue'

$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) { throw 'Abre PowerShell como administrador (clic derecho > Ejecutar como administrador).' }

if ($Desinstalar) {
  Unregister-ScheduledTask -TaskName $Tarea -Confirm:$false -ErrorAction SilentlyContinue
  Write-Host "Tarea '$Tarea' quitada."
  return
}

if (-not (Test-Path "$Proyecto\docker-compose.yml") -or -not (Test-Path "$Proyecto\.git")) { throw "$Proyecto no es el repo de Trek." }
foreach ($c in 'git', 'docker') { if (-not (Get-Command $c -ErrorAction SilentlyContinue)) { throw "No encuentro '$c' en el PATH." } }

Push-Location $Proyecto
try {
  $actual = (git rev-parse --abbrev-ref HEAD).Trim()
  if ($actual -ne $Rama) { throw "El repo esta en la rama '$actual'. Pasa a '$Rama' (git checkout $Rama) y vuelve a lanzarlo." }
  git diff --quiet HEAD
  if ($LASTEXITCODE -ne 0) { Write-Warning 'Hay cambios sin commit en el repo: el autodespliegue NO desplegara hasta que los quites (git status / git stash).' }
} finally { Pop-Location }

$script = Join-Path $Proyecto 'despliegue\autodespliegue.ps1'
$argumentos = "-NoProfile -NonInteractive -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$script`" -Proyecto `"$Proyecto`" -Rama $Rama -Nombre Windows"
if ($AvisoUrl) { $argumentos += " -AvisoUrl `"$AvisoUrl`"" }

$accion = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $argumentos -WorkingDirectory $Proyecto
$disparador = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
  -RepetitionInterval (New-TimeSpan -Minutes $CadaMin) -RepetitionDuration (New-TimeSpan -Days 3650)
# S4U: corre con tu usuario sin sesion abierta y sin guardar contrasena (ni ventana)
$usuario = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$tipo = if ($SoloConSesion) { 'Interactive' } else { 'S4U' }
$principal = New-ScheduledTaskPrincipal -UserId $usuario -LogonType $tipo -RunLevel Highest
$ajustes = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable `
  -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 1)

Register-ScheduledTask -TaskName $Tarea -Action $accion -Trigger $disparador -Principal $principal -Settings $ajustes `
  -Description "Despliega en Docker Desktop los commits nuevos de origin/$Rama de Trek (despliegue\autodespliegue.ps1)." -Force | Out-Null

Write-Host ''
Write-Host "Listo: la tarea '$Tarea' comprueba origin/$Rama cada $CadaMin min y despliega lo nuevo." -ForegroundColor Green
Write-Host '  Desplegar ya:    Start-ScheduledTask -TaskName "Trek autodespliegue"'
Write-Host "  Forzar rebuild:  powershell -ExecutionPolicy Bypass -File `"$script`" -Forzar"
Write-Host "  Ver que hace:    Get-Content `"$Proyecto\.autodespliegue\autodespliegue.log`" -Tail 30 -Wait"
Write-Host '  Si el log dice que Docker no responde aunque esta arrancado, reinstala con -SoloConSesion'
Write-Host '  Quitarla:        .\despliegue\instalar-autodespliegue-windows.ps1 -Desinstalar'
