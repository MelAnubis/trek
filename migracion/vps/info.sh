#!/usr/bin/env bash
# Datos básicos del VPS (los lee migrar-vps.ps1)
. /etc/os-release
echo "SO=$PRETTY_NAME"
echo "RAM=$(awk '/MemTotal/{print int($2/1024)}' /proc/meminfo)"
echo "DISCO=$(df -BG --output=avail / | tail -1 | tr -dc 0-9)"
echo "CPU=$(nproc)"
echo "IP=$(curl -fsS4 --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I | cut -d' ' -f1)"
echo "SSHPORT=$( { sshd -T 2>/dev/null || true; } | awk '/^port /{print $2; exit}')"
