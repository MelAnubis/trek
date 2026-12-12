<#
=============================================================================
 Migración completa de Trek de junglebook (Docker Desktop) al VPS.
 Ejecutar en PowerShell, en C:\003Trek\trek-main:

   1) Ensayo     (Trek sigue funcionando en casa; pruebas con el fichero hosts)
        powershell -ExecutionPolicy Bypass -File .\migracion\migrar-vps.ps1 -Fase Ensayo

   2) Definitiva (para Trek en casa, copia los datos finales y arranca en el VPS)
        powershell -ExecutionPolicy Bypass -File .\migracion\migrar-vps.ps1 -Fase Definitiva
      -> te dice qué registros DNS cambiar en Arsys.

   3) Certificados (cuando el DNS ya apunte al VPS)
        powershell -ExecutionPolicy Bypass -File .\migracion\migrar-vps.ps1 -Fase Certificados -Email tu@correo

   Ajustes   (solo repite el paso 4 en el VPS: nginx 446/8088, puente a casa, Immich)
        powershell -ExecutionPolicy Bypass -File .\migracion\migrar-vps.ps1 -Fase Ajustes

   4) Comprobar  (en cualquier momento)
        powershell -ExecutionPolicy Bypass -File .\migracion\migrar-vps.ps1 -Fase Comprobar

 La contraseña de root NO va en este script. La primera vez te la pide ssh una sola vez
 para instalar tu clave SSH en el VPS; después todo entra con la clave.
=============================================================================
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidateSet('Ensayo','Definitiva','Ajustes','Diagnostico','SecretoOneDrive','Valhalla','Certificados','Comprobar')]
  [string]$Fase,
  [string]$Servidor = 'root@vps-887782-mix.servidor.hosting',
  [string]$Proyecto = 'C:\003Trek\trek-main',
  [string]$Email = '',
  [switch]$ConValhalla,        # Valhalla propio en el VPS (con 7 GB va justo: crea 4 GB de swap)
  [switch]$SinImmich           # no cambiar la URL de Immich de los usuarios
  ,[string[]]$Excluir = @()      # dominios que dejar fuera del certificado (p. ej. -Excluir trekwanderer.info)
)

$ErrorActionPreference = 'Stop'
function Paso($m)  { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Aviso($m) { Write-Host "AVISO: $m" -ForegroundColor Yellow }
function Ok($m)    { Write-Host $m -ForegroundColor Green }

$Remota  = 'trek-migracion'
$Dir     = $PSScriptRoot
$Clave   = Join-Path $env:USERPROFILE '.ssh\id_ed25519'
$SshOpts = @('-i', $Clave, '-o', 'StrictHostKeyChecking=accept-new', '-o', 'ServerAliveInterval=30')
$Dominios = 'trekwanderer.info','www.trekwanderer.info','go.trekwanderer.info','estodobajada.com','www.estodobajada.com'

function Remoto([string]$cmd) {
  ssh @SshOpts -t $Servidor $cmd
  if ($LASTEXITCODE -ne 0) { throw "Falló en el VPS: $cmd" }
}
function RemotoTexto([string]$cmd) { (ssh @SshOpts $Servidor $cmd) -join "`n" }

# --- 0. Comprobaciones locales ----------------------------------------------------
foreach ($c in 'ssh','scp','ssh-keygen') {
  if (-not (Get-Command $c -ErrorAction SilentlyContinue)) { throw "No encuentro '$c' (OpenSSH de Windows)." }
}
if (-not (Test-Path "$Proyecto\docker-compose.yml")) { throw "No está Trek en $Proyecto" }

# --- 1. Clave SSH (una sola vez) -------------------------------------------------
Paso "Acceso SSH a $Servidor"
if (-not (Test-Path $Clave)) {
  Paso 'Creando tu clave SSH (id_ed25519, sin frase de paso)'
  New-Item -ItemType Directory -Force (Split-Path $Clave) | Out-Null
  cmd /c "ssh-keygen -q -t ed25519 -f `"$Clave`" -N `"`" -C junglebook-trek"
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $Clave)) { throw 'Falló ssh-keygen' }
}
$ErrorActionPreference = 'Continue'
ssh -i $Clave -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10 $Servidor 'true' 2>$null
$ErrorActionPreference = 'Stop'
if ($LASTEXITCODE -ne 0) {
  Aviso 'Tu clave aún no está en el VPS. Escribe la contraseña de root cuando ssh la pida (solo esta vez).'
  Get-Content "$Clave.pub" | ssh -o StrictHostKeyChecking=accept-new $Servidor "umask 077; mkdir -p ~/.ssh; tr -d '\r' >> ~/.ssh/authorized_keys"
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo instalar la clave en el VPS.' }
  ssh -i $Clave -o BatchMode=yes $Servidor 'true'
  if ($LASTEXITCODE -ne 0) { throw 'La clave sigue sin funcionar.' }
}
Ok '  SSH con clave: OK'

function SubirExtras {
  Paso 'Subiendo los ajustes del VPS'
  Remoto "mkdir -p ~/$Remota/vps"
  scp @SshOpts "$Dir\4-ajustes-vps.sh" "${Servidor}:~/$Remota/"
  if ($LASTEXITCODE -ne 0) { throw 'Falló scp de los ajustes.' }
  scp @SshOpts "$Dir\vps\nginx-vps.conf" "$Dir\vps\puente-casa.conf" "$Dir\vps\docker-compose.override.yml" "$Dir\vps\info.sh" "$Dir\vps\comprobar.sh" "$Dir\vps\swap.sh" "$Dir\vps\diagnostico.sh" "$Dir\vps\secreto-onedrive.sh" "$Dir\vps\valhalla-vps.sh" "$Dir\vps\certificados-vps.sh" "${Servidor}:~/$Remota/vps/"
  if ($LASTEXITCODE -ne 0) { throw 'Falló scp de los ajustes.' }
  Remoto "sed -i 's/\r$//' ~/$Remota/*.sh ~/$Remota/vps/*"
}

# --- 2. Cómo es el VPS -----------------------------------------------------------
SubirExtras
Paso 'Datos del VPS'
$info = RemotoTexto "bash ~/$Remota/vps/info.sh"
$vps = @{}; foreach ($l in $info -split "`n") { if ($l -match '^(\w+)=(.*)$') { $vps[$Matches[1]] = $Matches[2].Trim() } }
Write-Host ("  {0} · RAM {1} MB · disco libre {2} GB · {3} CPU · IP {4}" -f $vps.SO, $vps.RAM, $vps.DISCO, $vps.CPU, $vps.IP)
if ($vps.SO -notmatch 'Ubuntu') { Aviso 'No es Ubuntu: los scripts están probados en Ubuntu 22.04/24.04.' }
$valhalla = $ConValhalla -and ([int]$vps.DISCO -ge 30)
if ($valhalla -and [int]$vps.RAM -lt 11000) {
  Paso 'Valhalla con poca RAM: creando 4 GB de swap en el VPS'
  Remoto "bash ~/$Remota/vps/swap.sh"
}
if (-not $valhalla) { Aviso 'Sin Valhalla propio en el VPS: Trek usará el Valhalla público (para activarlo: -ConValhalla).' }
else { Ok '  Valhalla propio: sí (se construye en el VPS, 2-3 h; mientras, Trek usa el público).' }

function Exportar([switch]$Parar) {
  # Solo el backup más reciente (cada uno ocupa ~780 MB; el resto se queda en casa)
  $bk = Join-Path $env:TEMP 'trek-backup-ultimo'
  Remove-Item $bk -Recurse -Force -ErrorAction SilentlyContinue
  New-Item -ItemType Directory $bk | Out-Null
  $ultimo = Get-ChildItem "$Proyecto\data\backups\*.zip" | Sort-Object LastWriteTime | Select-Object -Last 1
  if ($ultimo) { Copy-Item $ultimo.FullName $bk; Write-Host "  Backup incluido: $($ultimo.Name)" }

  $args1 = @{ Proyecto = $Proyecto; Servidor = $Servidor; ClaveSsh = $Clave; Backups = $bk; CarpetaRemota = $Remota }
  if ($Parar) { $args1.DejarParado = $true }
  & "$Dir\1-exportar-windows.ps1" @args1
  Remove-Item $bk -Recurse -Force -ErrorAction SilentlyContinue
}

function Instalar([switch]$Forzar) {
  $o = "--paquete ~/$Remota"
  if ($Forzar)        { $o += ' --forzar' }
  if (-not $valhalla) { $o += ' --sin-valhalla' }
  Paso "Instalando en el VPS (puertos 80/443)"
  Remoto "bash ~/$Remota/2-instalar-ubuntu.sh $o"
  $o4 = "--paquete ~/$Remota"
  if ($SinImmich) { $o4 += ' --sin-immich' }
  Remoto "bash ~/$Remota/4-ajustes-vps.sh $o4"
}

function ActualizarCodigo {
  # Si /opt/trek ya existe (ensayo), 2-instalar-ubuntu.sh no toca el código: lo pongo al día
  # con el bundle recién subido (lo último commiteado en casa). No borra los ficheros del VPS.
  Paso 'Actualizando el código del VPS con el de casa'
  Remoto "if [ -d /opt/trek/.git ]; then cd /opt/trek && git fetch -q ~/$Remota/trek.bundle `$(tr -d '\r\n ' < ~/$Remota/RAMA.txt) && git reset -q --hard FETCH_HEAD && git log -1 --oneline; fi"
}

function ResolverIP([string]$d) {
  # Primero DNS públicos (sin la caché del router); si no contestan, el DNS normal del PC.
  foreach ($srv in '1.1.1.1','8.8.8.8',$null) {
    try {
      $r = if ($srv) { Resolve-DnsName $d -Type A -Server $srv -DnsOnly -QuickTimeout -ErrorAction Stop }
           else      { Resolve-DnsName $d -Type A -DnsOnly -ErrorAction Stop }
      $ip = ($r | Where-Object { $_.Type -eq 'A' } | Select-Object -First 1).IPAddress
      if ($ip) { return $ip }
    } catch { }
  }
  try { return ([System.Net.Dns]::GetHostAddresses($d) | Where-Object AddressFamily -eq 'InterNetwork' | Select-Object -First 1).IPAddressToString } catch { return $null }
}

function Pendientes {
  Write-Host @"

Pendiente a mano (no lo puedo hacer desde aquí):
  - Azure (OneDrive): añade la URI de redirección
      https://www.trekwanderer.info/api/integrations/memories/onedrive/callback
    (deja también la de :446 hasta que todo funcione).
  - Google Maps: si la clave tiene restricción por sitio web, añade https://www.trekwanderer.info/*
  - Immich sigue en casa: el VPS lo sirve en :423 con su certificado y reenvía a
    junglevpn.softether.net:423 (router de casa: 423 abierto). El certificado de casa ya da igual.
"@ -ForegroundColor Yellow
}

switch ($Fase) {

  'Ensayo' {
    Exportar
    SubirExtras
    Instalar
    Ok "`nEnsayo listo. Trek sigue funcionando en casa."
    Write-Host @"
Para probar el VPS SIN tocar el DNS, como administrador añade a C:\Windows\System32\drivers\etc\hosts:
    $($vps.IP)  www.trekwanderer.info www.estodobajada.com
y entra en  https://www.trekwanderer.info  (y en https://www.trekwanderer.info:446).
Quita esas líneas al terminar.
Ojo: mientras dura el ensayo, lo que cambies en el VPS se perderá en la migración definitiva.
"@
    Pendientes
  }

  'Definitiva' {
    $r = Read-Host "Esto PARA Trek en casa y copia los datos finales al VPS. ¿Seguir? (si/no)"
    if ($r -notin 'si','sí','s') { Write-Host 'Cancelado.'; return }
    Exportar -Parar
    SubirExtras
    ActualizarCodigo
    Instalar -Forzar
    Ok "`nTrek ya corre en el VPS con los datos de ahora mismo. En casa queda parado."
    Write-Host @"

=====================  AHORA: CAMBIA EL DNS  =====================
En Arsys (y en el registrador de cada dominio, si alguno no está en Arsys),
deja estos registros con la IP del VPS  $($vps.IP)  (registro A; si ahora son CNAME a
junglevpn.softether.net, bórralos y crea el A):

    trekwanderer.info        A   $($vps.IP)
    www.trekwanderer.info    A   $($vps.IP)
    go.trekwanderer.info     A   $($vps.IP)
    estodobajada.com         A   $($vps.IP)
    www.estodobajada.com     A   $($vps.IP)

NO cambies nada que use otro servicio de casa (Bitwarden, DocManager, patrimonio,
junglevpn.softether.net) ni rodadas.info (ya no es de Trek).
Cuando lo hayas guardado, comprueba con:  -Fase Comprobar
y, cuando todos apunten al VPS:          -Fase Certificados -Email tu@correo
Para volver atrás: en casa 'docker compose up -d' y devolver el DNS.
==================================================================
"@ -ForegroundColor Magenta
    Pendientes
  }

  'Ajustes' {
    $o4 = "--paquete ~/$Remota"
    if ($SinImmich) { $o4 += ' --sin-immich' }
    Remoto "bash ~/$Remota/4-ajustes-vps.sh $o4"
    Ok "`nAjustes del VPS aplicados."
  }

  'SecretoOneDrive' {
    $sec = Read-Host 'Pega el secreto NUEVO de OneDrive (no se mostrará)' -AsSecureString
    $plano = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
    if (-not $plano) { throw 'Secreto vacío.' }
    $plano | ssh @SshOpts $Servidor "bash ~/$Remota/vps/secreto-onedrive.sh"
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo cambiar el secreto en el VPS.' }
    $plano = $null
    Ok 'Secreto cambiado en el VPS. Cámbialo también en C:\003Trek\trek-main\.env (por si hay que volver atrás).'
  }

  'Valhalla' {
    $vdir = "$Proyecto\valhalla"
    if (-not (Test-Path $vdir)) { throw "No existe $vdir (no hay mapa construido en casa)." }
    $libre = (Get-PSDrive C).Free / 1GB
    Write-Host ("  Libre en C: {0:N1} GB (este método no escribe nada en C:)" -f $libre)
    Remoto "bash ~/$Remota/vps/valhalla-vps.sh --paquete ~/$Remota --modo preparar"
    Push-Location $Proyecto
    try {
      $ErrorActionPreference = 'Continue'; docker compose stop valhalla; $ErrorActionPreference = 'Stop'
    } finally { Pop-Location }
    Paso 'Enviando el mapa de casa al VPS por SSH, sin fichero intermedio (unos 7 GB; 10-20 min sin mostrar progreso)'
    $v = $vdir -replace '\\','/'
    # cmd /c: la tubería de cmd pasa los bytes tal cual (la de PowerShell 5.1 los estropea)
    cmd /c "docker run --rm -v ${v}:/from:ro alpine tar cf - --exclude=*.pbf -C /from . | ssh -i $Clave -o ServerAliveInterval=30 $Servidor tar xf - -C /opt/trek/valhalla"
    if ($LASTEXITCODE -ne 0) { throw 'Falló el envío del mapa (Trek sigue con el Valhalla público).' }
    Remoto "bash ~/$Remota/vps/valhalla-vps.sh --paquete ~/$Remota --modo arrancar"
    Remoto "bash ~/$Remota/4-ajustes-vps.sh --paquete ~/$Remota --sin-immich"
    Ok "`nTrek usa ya el Valhalla propio del VPS. (En casa Valhalla queda parado.)"
  }

  'Diagnostico' {
    $log = Join-Path $Proyecto 'migracion\diagnostico.txt'
    ssh @SshOpts $Servidor "bash ~/$Remota/vps/diagnostico.sh" | Tee-Object -FilePath $log
    Ok "`nGuardado en $log"
  }

  'Comprobar' {
    Paso 'DNS de los dominios'
    $listos = @()
    foreach ($d in $Dominios) {
      $ip = (ResolverIP $d)
      if ($ip -eq $vps.IP) { Ok "  ok   $d -> $ip"; $listos += $d } else { Write-Host "  falta $d -> $ip" -ForegroundColor Yellow }
    }
    Paso 'Trek en el VPS'
    Remoto "bash ~/$Remota/vps/comprobar.sh"
  }

  'Certificados' {
    if (-not $Email) { throw 'Falta -Email (para Let''s Encrypt).' }
    $listos = @()
    foreach ($d in $Dominios) {
      $ip = (ResolverIP $d)
      if ($Excluir -contains $d) { Aviso "$d excluido con -Excluir."; continue }
      if ($ip -eq $vps.IP) { $listos += $d } else { Aviso "$d aún no apunta al VPS ($ip): se queda fuera del certificado." }
    }
    if (-not ($listos -contains 'www.trekwanderer.info')) { throw 'www.trekwanderer.info aún no apunta al VPS; espera y vuelve a lanzarlo.' }
    Paso "Certificado Let's Encrypt en el VPS para: $($listos -join ', ')"
    Remoto "bash ~/$Remota/vps/certificados-vps.sh --dir /opt/trek --email $Email --dominios '$($listos -join ' ')'"
    Remoto 'cd /opt/trek && docker compose up -d nginx && docker exec trek_nginx nginx -s reload'
    Ok "`nCertificados del VPS instalados con renovación automática."
    if ($listos.Count -lt $Dominios.Count) { Aviso 'Cuando el resto de dominios apunte al VPS, vuelve a lanzar esta fase (amplía el certificado).' }
    Write-Host "Cuando todo funcione, borra el paquete con secretos:  ssh $Servidor 'rm -rf ~/$Remota'  y  C:\003Trek\migracion"
  }
}
