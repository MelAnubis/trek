#!/usr/bin/env bash
# Instala el mantenimiento mensual en el VPS (como root). Es seguro relanzarlo.
#   bash instalar-mantenimiento-vps.sh
set -euo pipefail
ORIG="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
[[ $EUID -eq 0 ]] || { echo "Ejecútalo como root." >&2; exit 1; }

install -m 755 "$ORIG/mantenimiento-vps.sh" /usr/local/sbin/trek-mantenimiento
sed -i 's/\r$//' /usr/local/sbin/trek-mantenimiento

cat > /etc/systemd/system/trek-mantenimiento.service <<'EOF'
[Unit]
Description=Mantenimiento mensual de Trek (apt, limpieza de Docker, comprobaciones)
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/trek-mantenimiento
TimeoutStartSec=3h
EOF

cat > /etc/systemd/system/trek-mantenimiento.timer <<'EOF'
[Unit]
Description=Mantenimiento de Trek el primer domingo de cada mes

[Timer]
OnCalendar=Sun *-*-01..07 05:00:00
Persistent=false
RandomizedDelaySec=5min

[Install]
WantedBy=timers.target
EOF

# Comprobación automática al arrancar, solo si el reinicio lo pidió el mantenimiento
cat > /etc/systemd/system/trek-mantenimiento-check.service <<'EOF'
[Unit]
Description=Comprobación de Trek tras el reinicio del mantenimiento
After=docker.service network-online.target
Wants=network-online.target
ConditionPathExists=/var/log/trek-mantenimiento/.comprobar-tras-reinicio

[Service]
Type=oneshot
ExecStart=/usr/local/sbin/trek-mantenimiento --solo-comprobar
ExecStartPost=/bin/rm -f /var/log/trek-mantenimiento/.comprobar-tras-reinicio

[Install]
WantedBy=multi-user.target
EOF

# Limitar el tamaño de los logs de los contenedores (si aún no hay daemon.json)
if [[ ! -f /etc/docker/daemon.json ]]; then
  echo '{ "log-driver": "json-file", "log-opts": { "max-size": "20m", "max-file": "3" } }' > /etc/docker/daemon.json
  echo "Creado /etc/docker/daemon.json (logs de contenedores: 3 x 20 MB). Se aplica cuando Docker se reinicie, a los contenedores recreados."
fi

systemctl daemon-reload
systemctl enable --now trek-mantenimiento.timer
systemctl enable trek-mantenimiento-check.service
systemctl list-timers trek-mantenimiento.timer --no-pager
