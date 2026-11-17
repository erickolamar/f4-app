# Deploie le build web sur Netlify via l'API (deploiement par zip).
# Usage : $env:NETLIFY_TOKEN = "nfp_..."; ./scripts/deploy-netlify.ps1
param(
  [string]$ZipPath = "$PSScriptRoot\..\..\mini-f4-web.zip",
  [string]$NomSite = "mini-f4"
)

$ErrorActionPreference = "Stop"

if (-not $env:NETLIFY_TOKEN) {
  throw "Variable NETLIFY_TOKEN absente."
}
if (-not (Test-Path $ZipPath)) {
  throw "Archive introuvable : $ZipPath"
}

$headers = @{ Authorization = "Bearer $($env:NETLIFY_TOKEN)" }
$api = "https://api.netlify.com/api/v1"

Write-Host "Creation du site..."
$site = Invoke-RestMethod -Method Post -Uri "$api/sites" `
  -Headers $headers `
  -Body (@{ name = $NomSite } | ConvertTo-Json) `
  -ContentType "application/json"

Write-Host "Site cree : $($site.name)"
Write-Host "Deploiement de l'archive..."
$deploy = Invoke-RestMethod -Method Post -Uri "$api/sites/$($site.id)/deploys" `
  -Headers $headers `
  -ContentType "application/zip" `
  -InFile (Resolve-Path $ZipPath)

Write-Host "Deploiement lance : $($deploy.id) (etat $($deploy.state))"

for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Seconds 3
  $etat = Invoke-RestMethod -Method Get -Uri "$api/sites/$($site.id)/deploys/$($deploy.id)" -Headers $headers
  Write-Host "  etat : $($etat.state)"
  if ($etat.state -eq "ready") { break }
  if ($etat.state -eq "error") { throw "Le deploiement a echoue." }
}

$url = "https://$($site.default_domain)"
Write-Host ""
Write-Host "URL PUBLIQUE : $url"
Write-Host "URL ADMIN    : $($site.admin_url)"
$url | Out-File -FilePath "$PSScriptRoot\..\..\url-publique.txt" -Encoding utf8
