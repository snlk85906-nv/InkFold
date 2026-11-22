import React from "react";
import type { Order } from "@/types/database";
import type { StoreInfo } from "@/types/storeSettings";
import { Barcode } from "@/components/common/Barcode";

interface ShippingLabelTemplateProps {
  order: Order & {
    order_items?: any[];
    customer?: {
      full_name?: string | null;
      email?: string | null;
      phone?: string | null;
    } | null;
  };
  storeInfo?: StoreInfo | null;
  id?: string;
  isThermal?: boolean; // 4x6" thermal mode vs A4 mode
}

export const ShippingLabelTemplate: React.FC<ShippingLabelTemplateProps> = ({
  order,
  storeInfo,
  id = "shipping-label-printable",
  isThermal = true,
}) => {
  const storeName = storeInfo?.store_name || "NETRAVA";
  const legalName = storeInfo?.legal_name || "NETRAVA Tech Pvt. Ltd.";
  const storeAddress = storeInfo?.address || {
    line1: "123 Health Innovation Boulevard",
    line2: "Medical Tech Park",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400001",
    country: "India",
  };
  const storePhone = storeInfo?.contact_phone || "+91-9876543210";

  const buyerAddress = order.shipping_address || ({} as any);
  const awb = order.tracking_number || "SR898004652";
  const courierName = order.carrier || "Delhivery Express (via Shiprocket)";

  const isPrepaid = order.payment_status === "paid" || order.payment_method !== "cod";
  const codAmount = isPrepaid ? 0 : order.total;

  const destinationPin = buyerAddress.pin_code || "583102";
  // Format pincode with space like "583 102"
  const formattedPin =
    destinationPin.length === 6
      ? `${destinationPin.slice(0, 3)} ${destinationPin.slice(3)}`
      : destinationPin;

  // Sorting / Routing Hub Mock (Standard courier routing code: 3-letter city code + first 3 digits of pin)
  const destCity = buyerAddress.city || "BLR";
  const routingHubCode = `${destCity.slice(0, 3).toUpperCase()}/${destinationPin.slice(0, 3)}`;

  const orderDate = new Date(order.created_at).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <div
      id={id}
      className={`bg-white text-black p-4 border-2 border-black mx-auto shadow-sm print:border-2 print:shadow-none print:m-0 text-[11px] leading-tight select-none ${
        isThermal
          ? "w-[384px] min-h-[576px] max-w-[400px]" // 4" x 6" standard thermal label aspect ratio
          : "max-w-[500px]"
      }`}
      style={{
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* ── 1. Top Carrier & Routing Hub Header ── */}
      <div className="flex items-center justify-between border-b-2 border-black pb-2">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-base font-black tracking-tighter uppercase font-heading text-black">
              {courierName.split("(")[0].trim().toUpperCase()}
            </span>
          </div>
          <span className="text-[9px] font-bold text-neutral-600 uppercase tracking-widest block">
            Express Logistics Network
          </span>
        </div>

        <div className="text-right">
          <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-500 block">
            Routing Code
          </span>
          <span className="text-base font-black font-mono tracking-wider border-2 border-black px-1.5 py-0.5 rounded bg-neutral-100">
            {routingHubCode}
          </span>
        </div>
      </div>

      {/* ── 2. Payment Status Banner (PREPAID vs COD) ── */}
      <div className="my-2 border-2 border-black">
        {isPrepaid ? (
          <div className="bg-black text-white px-3 py-1.5 flex items-center justify-between">
            <div>
              <span className="text-sm font-black tracking-wider uppercase">PREPAID</span>
              <span className="text-[9px] block text-neutral-300 font-medium">
                Do NOT collect cash from customer
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-neutral-300 block">Collect:</span>
              <span className="text-base font-black font-mono">₹0.00</span>
            </div>
          </div>
        ) : (
          <div className="bg-neutral-100 text-black px-3 py-1.5 flex items-center justify-between border-l-8 border-black">
            <div>
              <span className="text-sm font-black tracking-wider uppercase text-black">
                CASH ON DELIVERY (COD)
              </span>
              <span className="text-[9px] block text-neutral-600 font-bold">
                Collect exact cash before handing parcel
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-neutral-600 block font-bold">Collect:</span>
              <span className="text-base font-black font-mono text-black">
                ₹{codAmount.toFixed(2)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ── 3. Primary AWB Barcode Box ── */}
      <div className="border-b-2 border-black pb-2.5 pt-1 text-center">
        <Barcode value={awb} height={48} barWidth={1.8} displayValue={false} />
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
            AWB:
          </span>
          <span className="font-mono text-sm font-black tracking-widest text-black">
            {awb}
          </span>
        </div>
      </div>

      {/* ── 4. Deliver To (Consignee) Destination Details ── */}
      <div className="py-2.5 border-b-2 border-black">
        <div className="flex items-start justify-between">
          <span className="text-[9px] font-black uppercase tracking-wider bg-black text-white px-1.5 py-0.5 rounded">
            SHIP TO / DELIVER TO:
          </span>
          <span className="text-[10px] font-bold text-neutral-500">
            Order #{order.order_number}
          </span>
        </div>

        <div className="mt-1.5 space-y-0.5">
          <p className="text-sm font-black text-black">
            {buyerAddress.full_name || order.customer?.full_name || "Guest Customer"}
          </p>
          <p className="text-[11px] font-semibold text-neutral-800 leading-snug">
            {buyerAddress.address_line_1}
          </p>
          {buyerAddress.address_line_2 && (
            <p className="text-[10px] text-neutral-700 leading-snug">
              {buyerAddress.address_line_2}
            </p>
          )}
          <p className="text-[11px] font-bold text-black">
            {buyerAddress.city}, {buyerAddress.state}
          </p>

          {/* Destination PIN Code in Giant Bold Callout */}
          <div className="flex items-center justify-between pt-1 mt-1 border-t border-neutral-300">
            <div>
              <span className="text-[9px] font-bold text-neutral-500 block uppercase">
                Destination PIN Code
              </span>
              <span className="text-2xl font-black font-mono tracking-wider text-black">
                {formattedPin}
              </span>
            </div>

            <div className="text-right">
              <span className="text-[9px] font-bold text-neutral-500 block uppercase">
                Recipient Phone
              </span>
              <span className="text-xs font-mono font-black text-black">
                📞 {buyerAddress.phone || order.phone}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 5. Secondary Order # Barcode & Shipment Specs ── */}
      <div className="grid grid-cols-2 gap-2 py-2 border-b-2 border-black text-[10px]">
        {/* Order Barcode */}
        <div className="text-center border-r border-black pr-2">
          <Barcode
            value={order.order_number}
            height={28}
            barWidth={1.3}
            displayValue={false}
          />
          <span className="font-mono text-[9px] font-bold block mt-0.5">
            ORD: {order.order_number}
          </span>
          <span className="text-[8px] text-neutral-500">{orderDate}</span>
        </div>

        {/* Weight & Dimension specs */}
        <div className="pl-1 space-y-0.5 text-[9px]">
          <div className="flex justify-between">
            <span className="text-neutral-500">Weight:</span>
            <span className="font-bold font-mono">0.45 KG</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Dimensions:</span>
            <span className="font-mono">22x16x7 CM</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Pieces:</span>
            <span className="font-bold">1 of 1</span>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Invoice Ref:</span>
            <span className="font-mono font-bold">INV-{order.order_number.slice(-6)}</span>
          </div>
        </div>
      </div>

      {/* ── 6. Item Manifest / Contents Box ── */}
      <div className="py-2 border-b-2 border-black">
        <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-500 block mb-1">
          Package Manifest ({(order.order_items || []).length} Item
          {(order.order_items || []).length > 1 ? "s" : ""}):
        </span>

        <div className="space-y-1">
          {(order.order_items || []).slice(0, 3).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between text-[10px] border-b border-dotted border-neutral-300 pb-0.5"
            >
              <div className="truncate pr-2">
                <span className="font-bold text-black">{item.product_name}</span>
                {item.sku && (
                  <span className="text-[9px] font-mono text-neutral-500 ml-1">
                    [{item.sku}]
                  </span>
                )}
              </div>
              <span className="font-mono font-black shrink-0 text-right">
                Qty: {item.quantity}
              </span>
            </div>
          ))}
          {(order.order_items || []).length > 3 && (
            <p className="text-[9px] italic text-neutral-500">
              +{(order.order_items || []).length - 3} more items in package
            </p>
          )}
        </div>
      </div>

      {/* ── 7. Shipper / Return Address (Return If Undelivered) ── */}
      <div className="pt-2 text-[9px] text-neutral-700">
        <div className="flex items-center justify-between mb-0.5">
          <span className="font-bold uppercase tracking-wider text-neutral-500 text-[8px]">
            If Undelivered, Return To (Shipper Details):
          </span>
          <span className="font-mono text-[8px] text-neutral-500">
            GSTIN: 27AABCN1234F1Z5
          </span>
        </div>

        <p className="font-bold text-black text-[10px]">{legalName} ({storeName})</p>
        <p>
          {storeAddress.line1}, {storeAddress.city}, {storeAddress.state} -{" "}
          <strong>{storeAddress.pincode}</strong>
        </p>
        <p className="font-mono text-neutral-600">
          Support Tel: {storePhone} | Return Hub: MH-MUM-01
        </p>
      </div>

      {/* ── 8. Courier Disclaimer ── */}
      <div className="mt-2 pt-1 border-t border-black text-center text-[8px] text-neutral-500 font-medium">
        ⚡ FRAGILE - HANDLE WITH CARE • STANDARD E-COMMERCE SHIPMENT LABEL
      </div>
    </div>
  );
};
