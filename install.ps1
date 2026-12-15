<#
.SYNOPSIS
    Installs or updates this VS Code configuration: settings, keybindings,
    extensions and the local jk-escape extension.

.DESCRIPTION
    Safe to re-run. Files that already match are left alone, changed files are
    backed up before being replaced, installed extensions are skipped, and
    jk-escape is only rebuilt when its version changes. A failing step prints
    a warning and the rest still runs.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\install.ps1

.EXAMPLE
    .\install.ps1 -SkipExtensions      # settings and keybindings only
    .\install.ps1 -Force               # rebuild jk-escape even if up to date
#>
[CmdletBinding()]
param(
    [switch]$SkipExtensions,
    [switch]$Force
)

$repo = $PSScriptRoot
$userDir = Join-Path $env:APPDATA 'Code\User'
$warnings = New-Object System.Collections.Generic.List[string]

function Write-Step($msg) { Write-Host "==> $msg" -ForegroundColor Cyan }
function Add-Warning($msg) { $warnings.Add($msg); Write-Warning $msg }

# Runs a native command without PowerShell turning its stderr into errors.
# Returns stdout lines; the exit code is left in $LASTEXITCODE.
function Invoke-Native {
    param([string]$Exe, [string[]]$Arguments)
    $old = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try { & $Exe @Arguments 2>$null } finally { $ErrorActionPreference = $old }
}

function Test-Command($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }

# ── Settings and keybindings ─────────────────────────────────────────
Write-Step 'Settings and keybindings'
New-Item -ItemType Directory -Force $userDir | Out-Null
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
foreach ($file in 'settings.json', 'keybindings.json') {
    $source = Join-Path $repo "User\$file"
    $target = Join-Path $userDir $file
    try {
        if ((Test-Path $target) -and (Get-FileHash $target).Hash -eq (Get-FileHash $source).Hash) {
            Write-Host "    $file (up to date)"
            continue
        }
        if (Test-Path $target) {
            Copy-Item $target "$target.bak-$stamp" -ErrorAction Stop
            Write-Host "    backed up $file -> $file.bak-$stamp"
        }
        Copy-Item $source $target -Force -ErrorAction Stop
        Write-Host "    installed $file"
    } catch {
        Add-Warning "could not install ${file}: $($_.Exception.Message)"
    }
}

# ── Custom UI Style resources (loaded from %APPDATA%\Code\User\custom-ui) ──
Write-Step 'Custom UI resources'
$uiSource = Join-Path $repo 'custom-ui'
$uiTarget = Join-Path $userDir 'custom-ui'
$uiChanged = $false
try {
    New-Item -ItemType Directory -Force $uiTarget | Out-Null
    foreach ($item in Get-ChildItem $uiSource -File) {
        $dest = Join-Path $uiTarget $item.Name
        if ((Test-Path $dest) -and (Get-FileHash $dest).Hash -eq (Get-FileHash $item.FullName).Hash) {
            Write-Host "    $($item.Name) (up to date)"
            continue
        }
        Copy-Item $item.FullName $dest -Force -ErrorAction Stop
        Write-Host "    installed $($item.Name)"
        $uiChanged = $true
    }
} catch {
    Add-Warning "could not install custom-ui files: $($_.Exception.Message)"
}

if ($SkipExtensions) {
    Write-Step 'Extensions skipped'
} elseif (-not (Test-Command code)) {
    Add-Warning "'code' is not on PATH, so extensions were skipped. Reinstall VS Code with 'Add to PATH' checked, then re-run."
} else {
    # ── Marketplace extensions ───────────────────────────────────────
    Write-Step 'Extensions'
    $installed = @{}
    foreach ($line in Invoke-Native code @('--list-extensions', '--show-versions')) {
        $id, $ver = $line -split '@', 2
        if ($id) { $installed[$id.ToLower()] = $ver }
    }
    $wanted = Get-Content (Join-Path $repo 'extensions.txt') | ForEach-Object { $_.Trim() } | Where-Object { $_ }
    $added = 0
    foreach ($ext in $wanted) {
        if ($installed.ContainsKey($ext.ToLower())) { continue }
        Write-Host "    installing $ext"
        Invoke-Native code @('--install-extension', $ext) | Out-Null
        if ($LASTEXITCODE -ne 0) { Add-Warning "failed to install $ext" } else { $added++ }
    }
    Write-Host "    $added installed, $($wanted.Count - $added) already present or failed"

    # ── jk-escape (local extension, built from source) ───────────────
    Write-Step 'jk-escape'
    $src = Join-Path $repo 'extensions\jk-escape'
    if (-not (Test-Command node)) {
        Add-Warning 'Node.js is not installed, so jk-escape was skipped. Install Node.js and re-run.'
    } else {
        Push-Location $src
        try {
            Invoke-Native node @('build-manifest.js') | Out-Null
            if ($LASTEXITCODE -ne 0) { throw 'build-manifest.js failed' }
            $version = (Get-Content package.json -Raw | ConvertFrom-Json).version

            if (-not $Force -and $installed['local.jk-escape'] -eq $version) {
                Write-Host "    local.jk-escape $version (up to date)"
            } else {
                $vsix = Join-Path ([IO.Path]::GetTempPath()) "jk-escape-$version.vsix"
                Invoke-Native npx @('--yes', '@vscode/vsce', 'package', '--allow-missing-repository', '--skip-license', '--out', $vsix) | Out-Null
                if ($LASTEXITCODE -ne 0 -or -not (Test-Path $vsix)) { throw 'packaging failed (npx @vscode/vsce)' }
                Invoke-Native code @('--install-extension', $vsix, '--force') | Out-Null
                if ($LASTEXITCODE -ne 0) { throw 'code --install-extension failed' }
                Remove-Item $vsix -ErrorAction SilentlyContinue
                Write-Host "    installed local.jk-escape $version"
            }
        } catch {
            Add-Warning "jk-escape: $($_.Exception.Message)"
        } finally {
            Pop-Location
        }
    }
}

if ($warnings.Count) {
    Write-Step "Finished with $($warnings.Count) warning(s):"
    $warnings | ForEach-Object { Write-Host "    - $_" -ForegroundColor Yellow }
    exit 1
}
if ($uiChanged) {
    Write-Host ''
    Write-Host 'Custom UI files changed: in VS Code run "Custom UI Style: Reload" (C-M-x) to apply them.' -ForegroundColor Yellow
    Write-Host 'Also run it after every VS Code update, which removes the patch.' -ForegroundColor Yellow
}
Write-Step 'Done. If anything changed, fully quit and reopen VS Code.'
