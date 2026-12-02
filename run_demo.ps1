param(
    [ValidateSet('all', 'setup', 'dashboard', 'mbr', 'quality', 'migration', 'reconcile', 'scenario', 'verify')]
    [string]$Demo = 'dashboard',
    [string]$Month = '2025-12'
)

$ErrorActionPreference = 'Stop'
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    throw 'Node.js 22 or newer is required to run the demos.'
}

$nodeVersion = (& node --version).TrimStart('v')
$nodeMajorVersion = [int]$nodeVersion.Split('.')[0]
if ($nodeMajorVersion -lt 22) {
    throw "Node.js 22 or newer is required for built-in SQLite. Found $nodeVersion."
}

Set-Location $PSScriptRoot

function Invoke-NodeScript {
    param([string[]]$Arguments)

    & node @Arguments
    if ($LASTEXITCODE -ne 0) {
        exit $LASTEXITCODE
    }
}

if ($Demo -in @('all', 'setup', 'migration', 'quality', 'reconcile', 'verify')) {
    Invoke-NodeScript @('scripts/setup.mjs')
}

if ($Demo -in @('all', 'dashboard', 'verify')) {
    Invoke-NodeScript @('scripts/dashboard.mjs')
}

if ($Demo -in @('all', 'mbr', 'verify')) {
    Invoke-NodeScript @('scripts/mbr.mjs', '--month', $Month)
}

if ($Demo -in @('all', 'scenario', 'verify')) {
    Invoke-NodeScript @('scripts/scenario.mjs')
}

if ($Demo -in @('all', 'migration', 'quality', 'verify')) {
    Invoke-NodeScript @('scripts/run-sql.mjs', 'quality')
}

if ($Demo -in @('all', 'migration', 'reconcile', 'verify')) {
    Invoke-NodeScript @('scripts/run-sql.mjs', 'reconcile')
}

if ($Demo -eq 'verify') {
    Invoke-NodeScript @('scripts/verify.mjs', $Month)
}

Write-Host "Completed demo '$Demo'. See the outputs folder."

