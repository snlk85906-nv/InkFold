# Supabase Edge Functions Deployment Script (PowerShell for Windows)
# Project Reference: cfzyqrnbvyinqeqfnjab

$functions = @(
  # Core Functions
  "create-checkout-order",
  "create-payment-session",
  "create-shipment",
  "generate-invoice",
  "generate-sitemap",
  "handle-payment-webhook",
  "handle-shipping-webhook",
  "handle-shopify-webhook",
  "netrava-sync",
  "send-order-email",
  "sync-order-to-shopify",
  "sync-shopify-products",

  # RTO Control Functions (Prompt 33.5)
  "compute-risk-score",
  "send-otp-verification",
  "verify-otp",
  "send-wa-confirmation",
  "handle-wa-webhook",
  "handle-ndr-webhook",
  "ndr-auto-outreach",
  "send-prepaid-link",
  "update-risk-profiles",
  "aggregate-rto-analytics"
)

Write-Host "=================================================" -ForegroundColor Cyan
Write-Host "🚀 Deploying Cervical Pro Edge Functions (20)" -ForegroundColor Cyan
Write-Host "🎯 Target Project: cfzyqrnbvyinqeqfnjab" -ForegroundColor Cyan
Write-Host "=================================================" -ForegroundColor Cyan

# Test if supabase command is in PATH, otherwise use npx supabase
$supabaseCmd = "supabase"
if (-not (Get-Command supabase -ErrorAction SilentlyContinue)) {
  Write-Host "ℹ️ Global supabase CLI not found in PATH, using 'npx supabase'..." -ForegroundColor Yellow
  $supabaseCmd = "npx supabase"
}

$successCount = 0
$failedCount = 0

foreach ($func in $functions) {
  Write-Host "📦 Deploying function: $func..." -ForegroundColor Yellow
  if ($supabaseCmd -eq "npx supabase") {
    npx supabase functions deploy $func --no-verify-jwt --project-ref cfzyqrnbvyinqeqfnjab
  } else {
    supabase functions deploy $func --no-verify-jwt --project-ref cfzyqrnbvyinqeqfnjab
  }
  
  if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Successfully deployed $func" -ForegroundColor Green
    $successCount++
  } else {
    Write-Host "❌ Failed to deploy $func" -ForegroundColor Red
    $failedCount++
  }
}

Write-Host "-------------------------------------------------" -ForegroundColor Cyan
Write-Host "🎉 Deployment finished! Deployed: $successCount | Failed: $failedCount" -ForegroundColor Cyan
Write-Host "=================================================" -ForegroundColor Cyan
