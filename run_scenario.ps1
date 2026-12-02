$ErrorActionPreference = 'Stop'
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw 'Node.js 22 or newer is required to run the scenario analysis.' }
$major = [int]((& node --version).TrimStart('v').Split('.')[0])
if ($major -lt 22) { throw "Node.js 22+ is required. Found $(& node --version)." }
Set-Location $PSScriptRoot
& node scripts/scenario.mjs
exit $LASTEXITCODE

