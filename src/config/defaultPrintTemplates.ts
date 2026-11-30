export const STARTER_SHIPPING_LABEL_HTML = `<div class="label-sheet">
  <div class="header">
    <div>
      <div class="courier">{{order.courier_short}}</div>
      <div class="sub">Express Logistics</div>
    </div>
    <div class="routing">
      <span class="routing-label">ROUTING</span>
      <span class="routing-code">{{order.routing_code}}</span>
    </div>
  </div>

  <div class="barcode-box">
    {{{barcode:order.awb}}}
    <div class="awb-text">AWB: <strong>{{order.awb}}</strong></div>
  </div>

  {{#if is_cod}}
  <div class="payment-banner cod">
    <span>CASH ON DELIVERY</span>
    <strong>COLLECT ₹{{order.cod_amount}}</strong>
  </div>
  {{else}}
  <div class="payment-banner prepaid">
    <span>PREPAID</span>
    <strong>DO NOT COLLECT CASH</strong>
  </div>
  {{/if}}

  <div class="address-box">
    <div class="section-label">SHIP TO:</div>
    <div class="buyer-name">{{shipping.full_name}}</div>
    <div>{{shipping.address_line_1}}</div>
    {{#if shipping.address_line_2}}<div>{{shipping.address_line_2}}</div>{{/if}}
    <div>{{shipping.city}}, {{shipping.state}} - <strong>{{shipping.formatted_pin}}</strong></div>
    <div>Ph: {{shipping.phone}}</div>
  </div>

  <div class="manifest">
    <div class="section-label">ITEMS ({{order.items_count}}) — ORDER #{{order.order_number}}</div>
    <table>
      <thead>
        <tr>
          <th>Item</th>
          <th class="right">Qty</th>
        </tr>
      </thead>
      <tbody>
        {{#each items}}
        <tr>
          <td>{{product_name}} {{#if variant_name}}({{variant_name}}){{/if}}</td>
          <td class="right">{{quantity}}</td>
        </tr>
        {{/each}}
      </tbody>
    </table>
  </div>

  <div class="footer">
    <strong>Return To:</strong> {{store.legal_name}}, {{store.address_line_1}}, {{store.city}} - {{store.pincode}} | Ph: {{store.phone}}
  </div>
</div>`;

export const STARTER_SHIPPING_LABEL_CSS = `.label-sheet {
  width: 4in;
  min-height: 5.8in;
  padding: 0.14in;
  border: 2px solid #000;
  font-family: Arial, Helvetica, sans-serif;
  color: #000;
  background: #fff;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 11px;
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 2px solid #000;
  padding-bottom: 6px;
}
.courier { font-size: 16px; font-weight: 900; letter-spacing: -0.5px; }
.sub { font-size: 9px; text-transform: uppercase; color: #444; }
.routing { text-align: right; }
.routing-label { display: block; font-size: 8px; font-weight: 700; }
.routing-code {
  display: inline-block;
  font-family: monospace;
  font-size: 14px;
  font-weight: 900;
  border: 2px solid #000;
  padding: 2px 6px;
}
.barcode-box {
  text-align: center;
  border-bottom: 2px solid #000;
  padding-bottom: 6px;
}
.awb-text { font-family: monospace; font-size: 12px; margin-top: 4px; }
.payment-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  border: 2px solid #000;
  font-size: 12px;
}
.payment-banner.prepaid { background: #000; color: #fff; }
.payment-banner.cod { background: #f3f4f6; color: #000; border-left: 8px solid #000; }
.address-box {
  border-bottom: 1px dashed #000;
  padding-bottom: 8px;
  line-height: 1.4;
}
.section-label { font-size: 9px; font-weight: 800; text-transform: uppercase; color: #555; margin-bottom: 2px; }
.buyer-name { font-size: 13px; font-weight: 800; }
.manifest table { width: 100%; border-collapse: collapse; font-size: 10px; }
.manifest th, .manifest td { border-bottom: 1px solid #ddd; padding: 3px 0; text-align: left; }
.manifest .right { text-align: right; }
.footer {
  margin-top: auto;
  border-top: 1px solid #000;
  padding-top: 6px;
  font-size: 9px;
  color: #333;
}`;

export const STARTER_TAX_INVOICE_HTML = `<div class="invoice-sheet">
  <div class="top-bar">
    <div>
      <h1 class="store-name">{{store.store_name}}</h1>
      <div class="muted">{{store.legal_name}}</div>
      <div class="muted">{{store.address_line_1}}, {{store.city}}, {{store.state}} - {{store.pincode}}</div>
      <div class="muted">GSTIN: <strong>{{store.gstin}}</strong> | Ph: {{store.phone}}</div>
    </div>
    <div class="doc-title">
      <div class="badge">TAX INVOICE</div>
      <div><strong>Invoice #:</strong> {{invoice_number}}</div>
      <div><strong>Order #:</strong> {{order.order_number}}</div>
      <div><strong>Date:</strong> {{order.date}}</div>
    </div>
  </div>

  <div class="party-grid">
    <div class="party-box">
      <div class="box-title">BILL TO</div>
      <div class="party-name">{{billing.full_name}}</div>
      <div>{{billing.address_line_1}}</div>
      <div>{{billing.city}}, {{billing.state}} ({{billing.state_code}}) - {{billing.pin_code}}</div>
      <div>Ph: {{billing.phone}}</div>
    </div>
    <div class="party-box">
      <div class="box-title">SHIP TO</div>
      <div class="party-name">{{shipping.full_name}}</div>
      <div>{{shipping.address_line_1}}</div>
      <div>{{shipping.city}}, {{shipping.state}} ({{shipping.state_code}}) - {{shipping.pin_code}}</div>
      <div>Payment: <strong>{{order.payment_label}}</strong></div>
    </div>
  </div>

  <table class="items-table">
    <thead>
      <tr>
        <th>#</th>
        <th>Item Description</th>
        <th>HSN</th>
        <th class="right">Qty</th>
        <th class="right">Rate (₹)</th>
        <th class="right">Amount (₹)</th>
      </tr>
    </thead>
    <tbody>
      {{#each items}}
      <tr>
        <td>{{index}}</td>
        <td><strong>{{product_name}}</strong> {{#if variant_name}}<br/><small>{{variant_name}}</small>{{/if}}</td>
        <td>{{hsn}}</td>
        <td class="right">{{quantity}}</td>
        <td class="right">{{unit_price}}</td>
        <td class="right">{{total_price}}</td>
      </tr>
      {{/each}}
    </tbody>
  </table>

  <div class="summary-row">
    <div class="words-box">
      <div class="box-title">AMOUNT IN WORDS</div>
      <div>{{order.total_words}}</div>
      <div class="muted" style="margin-top:8px;">Supply Type: {{gst.supply_type}}</div>
    </div>
    <div class="totals-box">
      <div><span>Taxable Value:</span><span>₹{{gst.taxable_amount}}</span></div>
      {{#if is_inter_state}}
      <div><span>IGST ({{gst.igst_rate}}%):</span><span>₹{{gst.igst}}</span></div>
      {{else}}
      <div><span>CGST ({{gst.cgst_rate}}%):</span><span>₹{{gst.cgst}}</span></div>
      <div><span>SGST ({{gst.sgst_rate}}%):</span><span>₹{{gst.sgst}}</span></div>
      {{/if}}
      <div class="grand-total"><span>Grand Total:</span><span>₹{{order.total}}</span></div>
    </div>
  </div>

  <div class="invoice-footer">
    <div>This is a computer-generated GST tax invoice.</div>
    <div class="sig">For {{store.legal_name}}<br/><strong>Authorized Signatory</strong></div>
  </div>
</div>`;

export const STARTER_TAX_INVOICE_CSS = `.invoice-sheet {
  width: 194mm;
  padding: 12mm;
  font-family: Arial, Helvetica, sans-serif;
  font-size: 11px;
  color: #111;
  background: #fff;
}
.top-bar {
  display: flex;
  justify-content: space-between;
  border-bottom: 2px solid #111;
  padding-bottom: 10px;
  margin-bottom: 12px;
}
.store-name { font-size: 20px; font-weight: 900; margin: 0 0 4px 0; }
.muted { color: #555; font-size: 10px; line-height: 1.4; }
.doc-title { text-align: right; font-size: 11px; line-height: 1.5; }
.badge {
  display: inline-block;
  background: #111;
  color: #fff;
  font-weight: 800;
  padding: 3px 10px;
  letter-spacing: 1px;
  margin-bottom: 6px;
}
.party-grid { display: flex; gap: 12px; margin-bottom: 14px; }
.party-box {
  flex: 1;
  border: 1px solid #ccc;
  padding: 8px 10px;
  line-height: 1.45;
}
.box-title { font-size: 9px; font-weight: 800; color: #666; letter-spacing: 0.5px; margin-bottom: 4px; }
.party-name { font-weight: 800; font-size: 12px; }
.items-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
.items-table th {
  background: #f3f4f6;
  border-top: 1px solid #111;
  border-bottom: 1px solid #111;
  padding: 6px 8px;
  text-align: left;
  font-size: 10px;
}
.items-table td { border-bottom: 1px solid #e5e7eb; padding: 7px 8px; vertical-align: top; }
.right { text-align: right !important; }
.summary-row { display: flex; gap: 16px; border-top: 2px solid #111; padding-top: 10px; }
.words-box { flex: 1; font-size: 10px; }
.totals-box { width: 240px; }
.totals-box > div { display: flex; justify-content: space-between; padding: 3px 0; }
.grand-total {
  border-top: 1px solid #111;
  margin-top: 4px;
  padding-top: 6px !important;
  font-size: 13px;
  font-weight: 900;
}
.invoice-footer {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-top: 24px;
  padding-top: 10px;
  border-top: 1px dashed #ccc;
  font-size: 10px;
  color: #555;
}
.sig { text-align: right; color: #111; }`;
