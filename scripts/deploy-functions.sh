#!/bin/bash
set -e

PROJECT_REF="cfzyqrnbvyinqeqfnjab"

FUNCTIONS=(
  # Core Functions
  "create-checkout-order"
  "create-payment-session"
  "create-shipment"
  "generate-invoice"
  "generate-sitemap"
  "handle-payment-webhook"
  "handle-shipping-webhook"
  "handle-shopify-webhook"
  "netrava-sync"
  "send-order-email"
  "sync-order-to-shopify"
  "sync-shopify-products"

  # RTO Control Functions (Prompt 33.5)
  "compute-risk-score"
  "send-otp-verification"
  "verify-otp"
  "send-wa-confirmation"
  "handle-wa-webhook"
  "handle-ndr-webhook"
  "ndr-auto-outreach"
  "send-prepaid-link"
  "update-risk-profiles"
  "aggregate-rto-analytics"
)

echo "================================================="
echo "🚀 Deploying Cervical Pro Edge Functions (20)"
echo "🎯 Target Project: $PROJECT_REF"
echo "================================================="

for func in "${FUNCTIONS[@]}"; do
  echo "📦 Deploying $func..."
  npx supabase functions deploy "$func" --no-verify-jwt --project-ref "$PROJECT_REF"
done

echo "================================================="
echo "✅ All 20 Edge Functions successfully deployed!"
echo "================================================="
