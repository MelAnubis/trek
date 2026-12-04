# Autodespliegue: cada cambio en `main` llega solo a Windows y al VPS

Cada máquina comprueba cada 5 minutos si `origin/main` tiene commits nuevos. Si los hay, los trae (`git merge --ff-only`) y reconstruye Trek (`docker compose up -d --build trek`). No hace falta abrir puertos ni guardar claves en GitHub: son las máquinas las que preguntan.

| | Windows (Docker Desktop) | VPS (Ubuntu) |
|---|---|---|
| Script | `autodespliegue.ps1` | `autodespliegue.sh` |
| Lo lanza | Tarea programada «Trek autodespliegue» | Temporizador systemd `trek-autodespliegue.timer` |
| Instalar (una vez) | `instalar-autodespliegue-windows.ps1` (como administrador) | `sudo bash instalar-autodespliegue-ubuntu.sh` |
| Log | `C:\003Trek\trek-main\.autodespliegue\autodespliegue.log` | `/opt/trek/.autodespliegue/autodespliegue.log` |

## Qué hace en cada vuelta

1. Si no hay commits nuevos, nada (ni siquiera escribe en el log).
2. Si el último commit tiene menos de 2 minutos, espera a la siguiente vuelta: así una tanda de `push` seguidos se despliega de una vez.
3. Si hay **cambios sin commit** en la carpeta, o la rama local **se ha separado** de `origin/main`, no toca nada y avisa (una sola vez por cada commit pendiente, no en cada vuelta).
4. Si solo cambió documentación (`*.md`, `docs/`, `wiki/`), la app Android (`mobile/`) o estos scripts: actualiza el código sin reconstruir.
5. Si no, reconstruye `trek`. Si cambió `docker-compose.yml`, aplica el compose a los servicios que ya estaban en marcha (no arranca Valhalla si no lo usas). Reinicia nginx si cambió su configuración o si Trek cambió de IP.
6. Espera hasta 5 minutos a que Trek esté **sano** (healthcheck).
   - **Sano**: borra las imágenes viejas y avisa «Desplegado …».
   - **No sano**: vuelve al commit anterior, lo reconstruye y avisa «FALLÓ …». Ese commit no se reintenta hasta que llegue otro nuevo (el arreglo).

Las dos máquinas despliegan el mismo código, pero **cada una tiene su propia base de datos**: el autodespliegue no copia datos entre ellas.

## Instalar en el VPS

```bash
cd /opt/trek && sudo git pull
```
```bash
sudo bash /opt/trek/despliegue/instalar-autodespliegue-ubuntu.sh
```

## Instalar en Windows

En PowerShell **como administrador**:

```powershell
cd C:\003Trek\trek-main
git pull origin main
powershell -ExecutionPolicy Bypass -File .\despliegue\instalar-autodespliegue-windows.ps1
```

La tarea corre con tu usuario aunque no tengas la sesión abierta, sin ventana y sin guardar tu contraseña. Docker Desktop tiene que estar arrancado. Si en el log aparece «Docker Desktop no responde» aunque esté arrancado, reinstala con `-SoloConSesion`.

## Avisos en el móvil (opcional)

Con [ntfy](https://ntfy.sh) (app gratuita, sin cuenta), elige un tema difícil de adivinar y pásalo a los dos instaladores:

```bash
sudo bash /opt/trek/despliegue/instalar-autodespliegue-ubuntu.sh --aviso https://ntfy.sh/trek-TU-TEMA-SECRETO
```
```powershell
.\despliegue\instalar-autodespliegue-windows.ps1 -AvisoUrl https://ntfy.sh/trek-TU-TEMA-SECRETO
```

Avisa de cada despliegue y de cada fallo, indicando la máquina (VPS o Windows).

## Uso diario

- **Desplegar ya** sin esperar a la siguiente vuelta:
  - VPS: `sudo systemctl start trek-autodespliegue.service`
  - Windows: `Start-ScheduledTask -TaskName "Trek autodespliegue"`
- **Forzar reconstrucción** aunque no haya commits nuevos:
  - VPS: `sudo bash /opt/trek/despliegue/autodespliegue.sh --forzar`
  - Windows: `.\despliegue\autodespliegue.ps1 -Forzar`
- **Ver qué ha hecho**:
  - VPS: `tail -f /opt/trek/.autodespliegue/autodespliegue.log`
  - Windows: `Get-Content .autodespliegue\autodespliegue.log -Tail 30 -Wait`
- **Pausarlo**:
  - VPS: `sudo systemctl stop trek-autodespliegue.timer`
  - Windows: `Disable-ScheduledTask "Trek autodespliegue"`
- **Quitarlo**:
  - VPS: `--desinstalar`
  - Windows: `-Desinstalar`

La app Android no se despliega sola. Si cambia algo nativo (GPS, cámara…), sigue reconstruyéndose a mano con `npm run cap:sync`.
