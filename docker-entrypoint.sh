#!/usr/bin/env bash
set -euo pipefail

python backend/manage.py migrate --noinput
python backend/manage.py seed_initial_data

exec gunicorn --chdir backend equb_core.wsgi:application \
  --worker-class gthread \
  --bind "0.0.0.0:${PORT:-8000}" \
  --workers "${GUNICORN_WORKERS:-1}" \
  --threads "${GUNICORN_THREADS:-4}" \
  --timeout 60
