#!/bin/bash
cd /var/www/backend
source /var/www/backend/venv/bin/activate
exec uvicorn app.main:app --host 127.0.0.1 --port 8000
