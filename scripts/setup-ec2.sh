#!/usr/bin/env bash
# Prepara uma instância Ubuntu: Docker + Compose plugin, grupo docker e swap de 2 GB persistente.
set -euo pipefail

if [[ $EUID -eq 0 ]]; then
  echo "Execute como usuário comum (o script usa sudo quando necessário)." >&2
  exit 1
fi

echo ">> Instalando Docker Engine e Compose plugin..."
sudo apt-get update -y
sudo apt-get install -y ca-certificates curl gnupg git
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor --yes -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
# shellcheck disable=SC1091
. /etc/os-release
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update -y
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker

echo ">> Adicionando ${USER} ao grupo docker..."
sudo usermod -aG docker "$USER"

if ! sudo swapon --show | grep -q '/swapfile'; then
  echo ">> Criando swap de 2 GB..."
  sudo fallocate -l 2G /swapfile || sudo dd if=/dev/zero of=/swapfile bs=1M count=2048
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab > /dev/null
  echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-swappiness.conf > /dev/null
  sudo sysctl -p /etc/sysctl.d/99-swappiness.conf
else
  echo ">> Swap já configurado."
fi

echo
echo "Pronto! Saia e entre novamente na sessão SSH para usar o docker sem sudo."
docker --version || true
sudo docker compose version || true
