#!/usr/bin/env bash
set -Eeuo pipefail

# Run this script from any directory after copying/cloning the project to the VPS.
PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required. Install Docker Engine and the Compose plugin first." >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose v2 is required (docker compose)." >&2
  exit 1
fi

echo "Building and starting Nossa História on port 4342..."
docker compose up -d --build --remove-orphans
docker compose ps
echo
echo "Deploy finished. Open http://<IP-DA-VPS>:4342"
echo "Make sure TCP port 4342 is allowed by the VPS firewall/security group."
