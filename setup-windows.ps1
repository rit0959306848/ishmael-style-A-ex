# setup-windows.ps1 - one-click setup of everything ishmael-style-A-ex needs on Windows 10/11.
# Run:  powershell -ExecutionPolicy Bypass -File setup-windows.ps1        (or right-click > Run with PowerShell)
# It installs, only if missing: Git, Python 3.12, Node.js LTS, ffmpeg (through winget), then runs the skill's
# install_deps.sh (Python packages, Thai ASR model ~700 MB, RVM model 15 MB with hash check).
# It asks before installing. Options: -Yes (no question), -DryRun (only show the plan),
#                                      -Check (install nothing: only run the machine check doctor.sh).
param([switch]$Yes, [switch]$DryRun, [switch]$Check)
$ErrorActionPreference = 'Stop'

function Have([string]$cmd) { [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function PythonWorks {
  # the Microsoft Store "python" shortcut exists on a clean Windows but is not a real Python
  cmd /c "python -c ""import sys"" >nul 2>nul"
  return ($LASTEXITCODE -eq 0)
}
function RefreshPath {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}

$need = @()
if (-not (Have 'git'))    { $need += @{ Name = 'Git';         Id = 'Git.Git' } }
if (-not (PythonWorks))   { $need += @{ Name = 'Python 3.12'; Id = 'Python.Python.3.12' } }
if (-not (Have 'node'))   { $need += @{ Name = 'Node.js LTS'; Id = 'OpenJS.NodeJS.LTS' } }
if (-not (Have 'ffmpeg')) { $need += @{ Name = 'ffmpeg';      Id = 'Gyan.FFmpeg' } }

Write-Host 'Plan:'
if ($need.Count -eq 0) { Write-Host '  0. Git, Python, Node.js and ffmpeg are already installed (skipped)' }
else { foreach ($n in $need) { Write-Host ("  0. install {0} with winget ({1})" -f $n.Name, $n.Id) } }
if ($Check) { Write-Host '  1. run skills\ishmael-style-A-ex\scripts\doctor.sh (check only, nothing is installed)' }
else { Write-Host '  1. run skills\ishmael-style-A-ex\scripts\install_deps.sh (Python packages, Thai ASR and RVM models, ComfyUI with CUDA PyTorch, Z-Image Turbo and WAN 2.2 models, about 37 GB; NVIDIA GPU needed)' }
if ($DryRun) { Write-Host '(dry run: nothing done)'; exit 0 }

if (-not $Check) {
  if ($need.Count -gt 0 -and -not (Have 'winget')) {
    Write-Host 'winget was not found. Update "App Installer" from the Microsoft Store, or install the programs by hand (see README, Requirements).'
    exit 1
  }
  if (-not $Yes) {
    $a = Read-Host 'Proceed? [y/N]'
    if ($a -notmatch '^(y|yes)$') { Write-Host 'cancelled'; exit 1 }
  }
  foreach ($n in $need) {
    Write-Host ("Installing {0} ..." -f $n.Name)
    winget install -e --id $n.Id --accept-package-agreements --accept-source-agreements
    if ($LASTEXITCODE -ne 0) { Write-Host ("winget failed for {0}" -f $n.Name); exit 1 }
  }
  RefreshPath
}

# use the Git Bash that comes with Git for Windows (the plain "bash" on PATH can be the WSL one)
$git = (Get-Command git -ErrorAction SilentlyContinue).Source
if (-not $git) { Write-Host 'Git was installed but is not visible yet: close this window, open a new one and run this script again.'; exit 1 }
# git.exe may sit in ...\Git\cmd or ...\Git\mingw64\bin: walk up until a folder has bin\bash.exe
$bash = $null
$dir = Split-Path $git
while ($dir -and -not $bash) {
  $cand = Join-Path $dir 'bin\bash.exe'
  if (Test-Path $cand) { $bash = $cand }
  else { $parent = Split-Path $dir; if (-not $parent -or $parent -eq $dir) { break }; $dir = $parent }
}
if (-not $bash) { Write-Host 'Git Bash (bin\bash.exe) was not found next to git.exe. Reinstall Git for Windows with the default options.'; exit 1 }

# Do not pass folder names on the command line (Windows PowerShell 5.1 garbles non-English letters):
# stand in the plugin folder, keep that folder for the login shell, and use a relative path.
Set-Location $PSScriptRoot
$env:CHERE_INVOKING = '1'
if ($Check) { & $bash -lc "bash skills/ishmael-style-A-ex/scripts/doctor.sh" }
else { & $bash -lc "bash skills/ishmael-style-A-ex/scripts/install_deps.sh --yes" }
if ($LASTEXITCODE -ne 0) { Write-Host 'The script above reported a problem.'; exit 1 }

Write-Host ''
Write-Host 'Done. Next: open Claude Code and say "set up ishmael-style-A-ex" (it asks for your folders), then ask for a clip.'
Write-Host 'If programs were just installed, close and reopen Claude Code first so it sees them.'
