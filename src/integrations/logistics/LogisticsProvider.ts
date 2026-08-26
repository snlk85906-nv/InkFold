import type { Integration } from "../IntegrationManager";

/**
 * Result returned from a PIN code serviceability check.
 */
export interface ServiceabilityResult {
  serviceable: boolean;
  pinCode: string;
  city?: string;
  state?: string;
  estimatedDays?: number;
  codAvailable?: boolean;
  couriers?: Array<{
    name: string;
    rate: number;
    estimatedDays: number;
  }>;
  message?: string;
}

/**
 * Parameters for querying real-time shipping rates.
 */
export interface ShippingRateParams {
  pickupPinCode?: string;
  deliveryPinCode: string;
  weightInKg: number;
  cod: boolean;
  declaredValue?: number;
}

/**
 * Courier rate calculation response.
 */
export interface ShippingRate {
  courier: string;
  courierCompanyId?: number | string;
  rate: number;
  estimatedDays: number;
  cod_available: boolean;
  rating?: number;
}

/**
 * Result returned after creating a shipment on courier network.
 */
export interface ShipmentResult {
  success: boolean;
  shipmentId: string;
  orderId: string;
  awb: string;
  courier: string;
  trackingUrl: string;
  labelUrl?: string;
  manifestUrl?: string;
  message?: string;
}

/**
 * Single checkpoint activity in shipment tracking timeline.
 */
export interface TrackingActivity {
  date: string;
  status: string;
  activity: string;
  location: string;
}

/**
 * Structured live tracking information.
 */
export interface TrackingInfo {
  awb: string;
  courier: string;
  currentStatus: string;
  origin?: string;
  destination?: string;
  estimatedDeliveryDate?: string;
  activities: TrackingActivity[];
  trackingUrl: string;
}

/**
 * Interface that all logistics and courier aggregator providers must implement.
 * PRD Section 12.7.
 */
export interface LogisticsProvider extends Integration {
  /** Check if a customer delivery PIN code is serviceable */
  checkServiceability(pinCode: string, weightInKg?: number): Promise<ServiceabilityResult>;
  /** Get shipping rate comparison from available couriers */
  getShippingRates(params: ShippingRateParams): Promise<ShippingRate[]>;
  /** Create a forward shipment and generate AWB (Air Waybill) */
  createShipment(orderId: string, orderData?: any): Promise<ShipmentResult>;
  /** Retrieve live tracking milestones for an AWB */
  getTrackingInfo(awb: string): Promise<TrackingInfo>;
  /** Generate printable Shipping Label PDF URL */
  generateLabel(shipmentId: string): Promise<string>;
  /** Cancel an active shipment before dispatch */
  cancelShipment(shipmentId: string): Promise<boolean>;
}

// Registry for instantiated logistics providers
const logisticsProviders = new Map<string, LogisticsProvider>();

/**
 * Register a logistics provider instance.
 */
export function registerLogisticsProvider(provider: LogisticsProvider): void {
  logisticsProviders.set(provider.name, provider);
}

/**
 * Retrieve a logistics provider by name (e.g. 'shiprocket', 'delhivery', 'nimbuspost').
 */
export function getLogisticsProvider(name: string): LogisticsProvider | undefined {
  return logisticsProviders.get(name);
}

/**
 * Return all registered logistics providers.
 */
export function getAllLogisticsProviders(): LogisticsProvider[] {
  return Array.from(logisticsProviders.values());
}
