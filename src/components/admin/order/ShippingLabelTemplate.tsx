import React from "react";
import type { Order } from "@/types/database";
import type { StoreInfo } from "@/types/storeSettings";
import { Barcode } from "@/components/common/Barcode";
import type { LabelPageSize } from "@/utils/printDocument";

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
  pageSize?: LabelPageSize;
  /** @deprecated Use pageSize instead */
  isThermal?: boolean;
}

const LABEL_CONTAINER_CLASSES: Record<LabelPageSize, string> = {
  "4x6": "w-[4in] h-[6in] p-[0.12in] overflow-hidden print:w-[4in] print:h-[6in] print:m-0",
  "4x4": "w-[4in] h-[4in] p-[0.1in] overflow-hidden print:w-[4in] print:h-[4in] print:m-0",
  "6x4": "w-[6in] h-[4in] p-[0.12in] overflow-hidden print:w-[6in] print:h-[4in] print:m-0",
  A5: "w-[136mm] min-h-[188mm] p-3 print:w-full print:m-0",
  A4: "w-[180mm] min-h-[240mm] p-4 print:w-full print:m-0",
  letter: "w-[7in] min-h-[9.5in] p-4 print:w-full print:m-0",
};

export const ShippingLabelTemplate: React.FC<ShippingLabelTemplateProps> = ({
  order,
  storeInfo,
  id = "shipping-label-printable",
  pageSize,
  isThermal = true,
}) => {
  const activeSize: LabelPageSize = pageSize || (isThermal ? "4x6" : "A4");
  const isCompactSquare = activeSize === "4x4";
  const isLandscapeThermal = activeSize === "6x4";
  const isSheet = activeSize === "A4" || activeSize === "A5" || activeSize === "letter";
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

  const items = order.order_items || [];
  const maxManifestItems = isCompactSquare ? 2 : isSheet ? 6 : 3;

  const carrierHeader = (
    <div className={`flex items-center justify-between border-b-2 border-black ${isCompactSquare ? "pb-1.5" : "pb-2"}`}>
      <div>
        <div className="flex items-center gap-1.5">
          <span className={`${isCompactSquare ? "text-sm" : "text-base"} font-black tracking-tighter uppercase font-heading text-black`}>
            {courierName.split("(")[0].trim().toUpperCase()}
          </span>
        </div>
        <span className="text-[8px] font-bold text-neutral-600 uppercase tracking-widest block">
          Express Logistics Network
        </span>
      </div>

      <div className="text-right">
        <span className="text-[8px] font-bold uppercase tracking-wider text-neutral-500 block">
          Routing Code
        </span>
        <span className={`${isCompactSquare ? "text-sm" : "text-base"} font-black font-mono tracking-wider border-2 border-black px-1.5 py-0.5 rounded bg-neutral-100 inline-block`}>
          {routingHubCode}
        </span>
      </div>
    </div>
  );

  const paymentBanner = (
    <div className={`${isCompactSquare ? "my-1.5" : "my-2"} border-2 border-black`}>
      {isPrepaid ? (
        <div className={`bg-black text-white px-2.5 ${isCompactSquare ? "py-1" : "py-1.5"} flex items-center justify-between`}>
          <div>
            <span className={`${isCompactSquare ? "text-xs" : "text-sm"} font-black tracking-wider uppercase`}>PREPAID</span>
            <span className="text-[8px] block text-neutral-300 font-medium">
              Do NOT collect cash from customer
            </span>
          </div>
          <div className="text-right">
            <span className="text-[9px] text-neutral-300 block">Collect:</span>
            <span className={`${isCompactSquare ? "text-sm" : "text-base"} font-black font-mono`}>₹0.00</span>
          </div>
        </div>
      ) : (
        <div className={`bg-neutral-100 text-black px-2.5 ${isCompactSquare ? "py-1" : "py-1.5"} flex items-center justify-between border-l-8 border-black`}>
          <div>
            <span className={`${isCompactSquare ? "text-xs" : "text-sm"} font-black tracking-wider uppercase text-black`}>
              CASH ON DELIVERY (COD)
            </span>
            <span className="text-[8px] block text-neutral-600 font-bold">
              Collect exact cash before handing parcel
            </span>
          </div>
          <div className="text-right">
            <span className="text-[9px] text-neutral-600 block font-bold">Collect:</span>
            <span className={`${isCompactSquare ? "text-sm" : "text-base"} font-black font-mono text-black`}>
              ₹{codAmount.toFixed(2)}
            </span>
          </div>
        </div>
      )}
    </div>
  );

  const awbBarcodeBox = (
    <div className={`border-b-2 border-black ${isCompactSquare ? "pb-1.5 pt-0.5" : "pb-2 pt-1"} text-center`}>
      <Barcode
        value={awb}
        height={isCompactSquare ? 34 : isLandscapeThermal ? 38 : isSheet ? 56 : 44}
        barWidth={isCompactSquare || isLandscapeThermal ? 1.5 : 1.8}
        displayValue={false}
      />
      <div className="mt-0.5 flex items-center justify-center gap-1.5">
        <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-500">
          AWB:
        </span>
        <span className="font-mono text-xs font-black tracking-widest text-black">
          {awb}
        </span>
      </div>
    </div>
  );

  const deliverToBlock = (
    <div className={`${isCompactSquare ? "py-1.5" : "py-2"} ${isLandscapeThermal ? "" : "border-b-2 border-black"}`}>
      <div className="flex items-start justify-between">
        <span className="text-[8px] font-black uppercase tracking-wider bg-black text-white px-1.5 py-0.5 rounded">
          SHIP TO / DELIVER TO:
        </span>
        <span className="text-[9px] font-bold text-neutral-500">
          Order #{order.order_number}
        </span>
      </div>

      <div className="mt-1 space-y-0.5">
        <p className={`${isCompactSquare ? "text-xs" : "text-sm"} font-black text-black truncate`}>
          {buyerAddress.full_name || order.customer?.full_name || "Guest Customer"}
        </p>
        <p className="text-[10px] font-semibold text-neutral-800 leading-snug line-clamp-2">
          {buyerAddress.address_line_1}
        </p>
        {buyerAddress.address_line_2 && !isCompactSquare && (
          <p className="text-[9px] text-neutral-700 leading-snug truncate">
            {buyerAddress.address_line_2}
          </p>
        )}
        <p className="text-[10px] font-bold text-black">
          {buyerAddress.city}, {buyerAddress.state}
        </p>

        <div className="flex items-center justify-between pt-1 mt-1 border-t border-neutral-300">
          <div>
            <span className="text-[8px] font-bold text-neutral-500 block uppercase">
              Destination PIN Code
            </span>
            <span className={`${isCompactSquare ? "text-lg" : "text-xl"} font-black font-mono tracking-wider text-black`}>
              {formattedPin}
            </span>
          </div>

          <div className="text-right">
            <span className="text-[8px] font-bold text-neutral-500 block uppercase">
              Recipient Phone
            </span>
            <span className="text-[11px] font-mono font-black text-black">
              {buyerAddress.phone || order.phone}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  const orderSpecsBlock = (
    <div className={`grid grid-cols-2 gap-2 ${isCompactSquare ? "py-1" : "py-1.5"} border-b-2 border-black text-[9px]`}>
      <div className="text-center border-r border-black pr-2">
        <Barcode
          value={order.order_number}
          height={isCompactSquare ? 20 : 26}
          barWidth={1.2}
          displayValue={false}
        />
        <span className="font-mono text-[8px] font-bold block mt-0.5">
          ORD: {order.order_number}
        </span>
        <span className="text-[8px] text-neutral-500">{orderDate}</span>
      </div>

      <div className="pl-1 space-y-0.5 text-[8.5px]">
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
          <span className="font-mono font-bold truncate max-w-[110px]">INV-{order.order_number}</span>
        </div>
      </div>
    </div>
  );

  const manifestBlock = (
    <div className={`${isCompactSquare ? "py-1" : "py-1.5"} border-b-2 border-black`}>
      <span className="text-[8px] font-bold uppercase tracking-wider text-neutral-500 block mb-0.5">
        Package Manifest ({items.length} Item{items.length > 1 ? "s" : ""}):
      </span>

      <div className="space-y-0.5">
        {items.slice(0, maxManifestItems).map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between text-[9.5px] border-b border-dotted border-neutral-300 pb-0.5"
          >
            <div className="truncate pr-2">
              <span className="font-bold text-black">{item.product_name}</span>
              {item.sku && (
                <span className="text-[8px] font-mono text-neutral-500 ml-1">
                  [{item.sku}]
                </span>
              )}
            </div>
            <span className="font-mono font-black shrink-0 text-right">
              Qty: {item.quantity}
            </span>
          </div>
        ))}
        {items.length > maxManifestItems && (
          <p className="text-[8px] italic text-neutral-500">
            +{items.length - maxManifestItems} more items in package
          </p>
        )}
      </div>
    </div>
  );

  const shipperFooterBlock = (
    <div>
      <div className="pt-1.5 text-[8.5px] text-neutral-700">
        <div className="flex items-center justify-between mb-0.5">
          <span className="font-bold uppercase tracking-wider text-neutral-500 text-[7.5px]">
            If Undelivered, Return To:
          </span>
          <span className="font-mono text-[7.5px] text-neutral-500">
            GSTIN: 27AABCN1234F1Z5
          </span>
        </div>

        <p className="font-bold text-black text-[9.5px] truncate">
          {legalName} ({storeName})
        </p>
        <p className="truncate">
          {storeAddress.line1}, {storeAddress.city}, {storeAddress.state} -{" "}
          <strong>{storeAddress.pincode}</strong>
        </p>
        <p className="font-mono text-neutral-600 text-[8px]">
          Support: {storePhone} | Return Hub: MH-MUM-01
        </p>
      </div>

      <div className="mt-1.5 pt-1 border-t border-black text-center text-[7.5px] text-neutral-500 font-medium">
        FRAGILE - HANDLE WITH CARE • STANDARD E-COMMERCE SHIPMENT LABEL
      </div>
    </div>
  );

  return (
    <div
      id={id}
      className={`bg-white text-black mx-auto box-border leading-tight select-none print:shadow-none ${LABEL_CONTAINER_CLASSES[activeSize]}`}
      style={{
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div className={`border-2 border-black h-full flex flex-col justify-between ${isCompactSquare ? "p-2" : "p-2.5"}`}>
        {isLandscapeThermal ? (
          <div className="grid grid-cols-2 gap-3 h-full">
            {/* Left Column: Carrier, Payment, Barcode, Consignee */}
            <div className="flex flex-col justify-between border-r-2 border-black pr-3">
              <div>
                {carrierHeader}
                {paymentBanner}
                {awbBarcodeBox}
              </div>
              {deliverToBlock}
            </div>

            {/* Right Column: Order Specs, Manifest, Return Address */}
            <div className="flex flex-col justify-between">
              <div>
                {orderSpecsBlock}
                {manifestBlock}
              </div>
              {shipperFooterBlock}
            </div>
          </div>
        ) : (
          <>
            <div>
              {carrierHeader}
              {paymentBanner}
              {awbBarcodeBox}
              {deliverToBlock}
              {orderSpecsBlock}
              {manifestBlock}
            </div>
            {shipperFooterBlock}
          </>
        )}
      </div>
    </div>
  );
};
