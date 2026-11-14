import { integrationManager } from "./IntegrationManager";
import { googleAnalytics } from "./google/GoogleAnalytics";
import { metaPixel } from "./meta/MetaPixel";
import { searchConsole } from "./google/SearchConsole";
import { googleTagManager } from "./google/GoogleTagManager";
import { razorpayProvider } from "./payment/RazorpayProvider";
import { stripeProvider } from "./payment/StripeProvider";
import { codProvider } from "./payment/CODProvider";
import { shiprocketProvider } from "./logistics/ShiprocketProvider";
import { resendProvider } from "./email/ResendProvider";

// Register default built-in integrations into manager
integrationManager.register(googleAnalytics);
integrationManager.register(metaPixel);
integrationManager.register(searchConsole);
integrationManager.register(googleTagManager);
integrationManager.register(razorpayProvider);
integrationManager.register(stripeProvider);
integrationManager.register(codProvider);
integrationManager.register(shiprocketProvider);
integrationManager.register(resendProvider);

export * from "./IntegrationManager";
export * from "./google/GoogleAnalytics";
export * from "./meta/MetaPixel";
export * from "./google/SearchConsole";
export * from "./google/GoogleTagManager";
export * from "./payment/PaymentProvider";
export * from "./payment/RazorpayProvider";
export * from "./payment/StripeProvider";
export * from "./payment/CODProvider";
export * from "./logistics/LogisticsProvider";
export * from "./logistics/ShiprocketProvider";
export * from "./shopify/shopifyTypes";
export * from "./shopify/ShopifySync";
export * from "./shopify/ShopifyCheckout";
export * from "./email/EmailProvider";
export * from "./email/ResendProvider";
