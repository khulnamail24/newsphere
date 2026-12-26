# =============================================================================
# NEWSphere 1-Click Windows VPS Backup Script
# Pulls MongoDB dump + public/uploads + .env + redeploy.sh + Nginx config
# over a single SSH connection directly into D:\NEWSphere-Backups.
# =============================================================================

param(
    [string]$VpsHost = "103.107.160.106",
    [string]$VpsUser = "sphere",
    [string]$RemoteAppDir = "/var/www/newsphere",
    [string]$LocalBackupDir = "D:\NEWSphere-Backups",
    [int]$KeepDays = 30,
    [int]$KeepMinFiles = 5
)

$ErrorActionPreference = "Stop"

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  NEWSphere 1-Click Full VPS Backup" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "VPS         : $VpsUser@$VpsHost"
Write-Host "Remote Dir  : $RemoteAppDir"
Write-Host "Local Dir   : $LocalBackupDir"
Write-Host ""

# Ensure ssh is installed
if (-not (Get-Command ssh -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] OpenSSH client ('ssh') was not found on this Windows PC." -ForegroundColor Red
    Write-Host "Enable it in Settings -> Apps -> Optional Features -> OpenSSH Client." -ForegroundColor Yellow
    exit 1
}

# Create local backup directory (fallback to user profile if D: does not exist)
try {
    if (-not (Test-Path -LiteralPath $LocalBackupDir)) {
        New-Item -ItemType Directory -Path $LocalBackupDir -Force | Out-Null
    }
} catch {
    $fallbackDir = Join-Path $env:USERPROFILE "NEWSphere-Backups"
    Write-Host "[WARN] Could not create '$LocalBackupDir'. Using '$fallbackDir' instead." -ForegroundColor Yellow
    $LocalBackupDir = $fallbackDir
    New-Item -ItemType Directory -Path $LocalBackupDir -Force | Out-Null
}

$Timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm"
$LocalFile = Join-Path $LocalBackupDir "newsphere-vps-backup-$Timestamp.tar.gz"

# Build the remote bash script (all logs go to stderr so stdout stays pure .tar.gz)
$RemoteScriptTemplate = @'
set -euo pipefail
APP_DIR="__APP_DIR__"
TMPDIR="$(mktemp -d)"
trap 'rm -rf "$TMPDIR"' EXIT

if [ ! -f "$APP_DIR/scripts/export-db.mjs" ]; then
  echo "[REMOTE ERROR] Missing $APP_DIR/scripts/export-db.mjs" >&2
  echo "[REMOTE ERROR] Please pull/deploy the latest NEWSphere code on the VPS first." >&2
  exit 1
fi

echo "[REMOTE] Exporting MongoDB collections..." >&2
(cd "$APP_DIR" && node "$APP_DIR/scripts/export-db.mjs" "$TMPDIR/database.json")

mkdir -p "$TMPDIR/server-config"
if [ -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env" "$TMPDIR/server-config/.env"
  echo "[REMOTE] Included .env" >&2
fi
if [ -f "$APP_DIR/redeploy.sh" ]; then
  cp "$APP_DIR/redeploy.sh" "$TMPDIR/server-config/redeploy.sh"
  echo "[REMOTE] Included redeploy.sh" >&2
fi

mkdir -p "$TMPDIR/server-config/nginx"
COPIED_NGINX=0
for f in /etc/nginx/sites-available/*newsphere* /etc/nginx/sites-enabled/*newsphere* /etc/nginx/conf.d/*newsphere*; do
  if [ -r "$f" ] && [ -f "$f" ]; then
    cp "$f" "$TMPDIR/server-config/nginx/" 2>/dev/null || true
    COPIED_NGINX=1
  fi
done
if [ "$COPIED_NGINX" -eq 0 ]; then
  for f in /etc/nginx/sites-enabled/*; do
    if [ -r "$f" ] && [ -f "$f" ]; then
      cp "$f" "$TMPDIR/server-config/nginx/" 2>/dev/null || true
    fi
  done
fi

if [ -d "$APP_DIR/public/uploads" ] && [ -n "$(ls -A "$APP_DIR/public/uploads" 2>/dev/null || true)" ]; then
  echo "[REMOTE] Including public/uploads..." >&2
  cp -a "$APP_DIR/public/uploads" "$TMPDIR/uploads"
else
  echo "[REMOTE] No files found in public/uploads (skipping)." >&2
fi

echo "[REMOTE] Streaming compressed archive..." >&2
tar -czf - -C "$TMPDIR" .
'@

$RemoteScript = $RemoteScriptTemplate.Replace("__APP_DIR__", $RemoteAppDir).Replace("`r`n", "`n")
$RemoteScriptB64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($RemoteScript))
$RemoteCmd = "echo $RemoteScriptB64 | base64 -d | bash"

Write-Host "Connecting to VPS (enter your SSH password once if prompted)..." -ForegroundColor Yellow
Write-Host "Saving to: $LocalFile" -ForegroundColor Gray
Write-Host ""

# Use cmd.exe redirection so PowerShell 5.1 does not corrupt binary stdout
$SshTarget = "$VpsUser@$VpsHost"
$CmdLine = "ssh -o StrictHostKeyChecking=accept-new `"$SshTarget`" `"$RemoteCmd`" > `"$LocalFile`""
& cmd.exe /d /s /c $CmdLine
$ExitCode = $LASTEXITCODE

if ($ExitCode -ne 0) {
    Write-Host ""
    Write-Host "[ERROR] Backup failed (exit code: $ExitCode)." -ForegroundColor Red
    if (Test-Path -LiteralPath $LocalFile) {
        Remove-Item -LiteralPath $LocalFile -Force -ErrorAction SilentlyContinue
    }
    exit $ExitCode
}

# Validate downloaded file exists, is non-empty, and starts with gzip magic bytes (0x1F 0x8B)
if (-not (Test-Path -LiteralPath $LocalFile)) {
    Write-Host "[ERROR] Output backup file was not created." -ForegroundColor Red
    exit 1
}

$FileInfo = Get-Item -LiteralPath $LocalFile
if ($FileInfo.Length -le 100) {
    Write-Host "[ERROR] Backup file is unexpectedly small ($($FileInfo.Length) bytes). Removing." -ForegroundColor Red
    Remove-Item -LiteralPath $LocalFile -Force -ErrorAction SilentlyContinue
    exit 1
}

$Fs = [System.IO.File]::OpenRead($LocalFile)
try {
    $B1 = $Fs.ReadByte()
    $B2 = $Fs.ReadByte()
} finally {
    $Fs.Close()
}

if ($B1 -ne 0x1F -or $B2 -ne 0x8B) {
    Write-Host "[ERROR] Downloaded file is not a valid gzip archive. Removing." -ForegroundColor Red
    Remove-Item -LiteralPath $LocalFile -Force -ErrorAction SilentlyContinue
    exit 1
}

$SizeMB = [Math]::Round($FileInfo.Length / 1MB, 2)
Write-Host ""
Write-Host "[SUCCESS] Backup saved successfully!" -ForegroundColor Green
Write-Host "File : $LocalFile" -ForegroundColor Green
Write-Host "Size : $SizeMB MB ($($FileInfo.Length) bytes)" -ForegroundColor Green

# Retention cleanup: delete backups older than $KeepDays while keeping at least $KeepMinFiles newest
$AllBackups = Get-ChildItem -LiteralPath $LocalBackupDir -Filter "newsphere-vps-backup-*.tar.gz" -File |
    Sort-Object LastWriteTime -Descending

if ($AllBackups.Count -gt $KeepMinFiles) {
    $CutoffDate = (Get-Date).AddDays(-$KeepDays)
    $Candidates = $AllBackups | Select-Object -Skip $KeepMinFiles
    foreach ($OldFile in $Candidates) {
        if ($OldFile.LastWriteTime -lt $CutoffDate) {
            Remove-Item -LiteralPath $OldFile.FullName -Force -ErrorAction SilentlyContinue
            Write-Host "[CLEANUP] Removed old backup: $($OldFile.Name)" -ForegroundColor DarkGray
        }
    }
}

Write-Host ""
Write-Host "Total backups stored in '$LocalBackupDir': $((Get-ChildItem -LiteralPath $LocalBackupDir -Filter 'newsphere-vps-backup-*.tar.gz' -File).Count)" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
