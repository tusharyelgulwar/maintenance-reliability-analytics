param([string]$Month='2025-12')
& (Join-Path $PSScriptRoot 'run_demo.ps1') -Demo mbr -Month $Month
exit $LASTEXITCODE

