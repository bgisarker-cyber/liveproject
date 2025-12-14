module.exports = {
  apps: [{
    name: "bgi-api",
    script: "uvicorn",
    args: "app.main:app --host 127.0.0.1 --port 8000",
    cwd: "/var/www/backend",
    interpreter: "./venv/bin/python"
  }]
}
