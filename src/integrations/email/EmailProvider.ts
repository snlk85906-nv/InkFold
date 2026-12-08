import type { Integration } from "../IntegrationManager";

export type EmailTemplateType =
  | "order_confirmation"
  | "shipping_update"
  | "delivery_confirmation"
  | "review_request"
  | "welcome"
  | "abandoned_cart";

export interface EmailSendResult {
  success: boolean;
  id?: string;
  message?: string;
  recipient?: string;
}

export interface EmailPayload {
  to?: string;
  template_type: EmailTemplateType;
  template_id?: string;
  order_id?: string;
  user_id?: string;
  data?: Record<string, any>;
}

/**
 * Transactional Email Provider Interface.
 * PRD Section 12.9.
 */
export interface EmailProvider extends Integration {
  /** Send Order Confirmation receipt after payment or COD checkout */
  sendOrderConfirmation(orderId: string, orderData?: any): Promise<EmailSendResult>;
  /** Send Shipping Dispatch notice with AWB & tracking link */
  sendShippingUpdate(orderId: string, trackingData?: any): Promise<EmailSendResult>;
  /** Send Delivery Confirmation notice with Review CTA */
  sendDeliveryConfirmation(orderId: string, deliveryData?: any): Promise<EmailSendResult>;
  /** Send Review Request email to gather product feedback */
  sendReviewRequest(orderId: string, reviewData?: any): Promise<EmailSendResult>;
  /** Send Customer Welcome email upon registration */
  sendWelcomeEmail(email: string, name: string): Promise<EmailSendResult>;
}

// Registry for instantiated email providers
const emailProviders = new Map<string, EmailProvider>();

/**
 * Register an email provider instance.
 */
export function registerEmailProvider(provider: EmailProvider): void {
  emailProviders.set(provider.name, provider);
}

/**
 * Retrieve an email provider by name (e.g. 'resend', 'sendgrid').
 */
export function getEmailProvider(name: string): EmailProvider | undefined {
  return emailProviders.get(name);
}

/**
 * Return all registered email providers.
 */
export function getAllEmailProviders(): EmailProvider[] {
  return Array.from(emailProviders.values());
}
