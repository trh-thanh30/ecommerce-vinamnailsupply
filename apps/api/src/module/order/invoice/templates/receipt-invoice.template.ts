import { Injectable } from '@nestjs/common';
import {
  calculateInvoiceNetAmount,
  formatInvoiceDocumentDate,
  resolveInvoiceNumber,
} from '@repo/shared/core';
import {
  escapeCss,
  escapeCssFont,
  escapeHtml,
  formatMoney,
  getInvoicePaymentSummary,
  getInvoiceVatLine,
  getInvoiceCustomerInfo,
  getInvoiceSellerInfo,
  getPaymentBreakdownTextLines,
  renderPaymentBreakdownHtml,
  truncate,
} from '../invoice-template.utils';
import {
  InvoiceRenderContext,
  InvoiceTemplate,
  InvoiceTemplateKey,
} from '../types/invoice.types';
import { resolveTemplateColors } from '../invoice-template.utils';

@Injectable()
export class ReceiptInvoiceTemplate implements InvoiceTemplate {
  readonly key: InvoiceTemplateKey = 'receipt';

  renderTextLines({ order, setting, hidePaymentBlock }: InvoiceRenderContext) {
    const invoiceDate = formatInvoiceDocumentDate(order);
    const { customerName, phone, address, email } = getInvoiceCustomerInfo({
      order,
    });
    const { sellerName, sellerPhone } = getInvoiceSellerInfo({ order });
    const vatLine = getInvoiceVatLine({ order });
    const netAmount = calculateInvoiceNetAmount(
      order.total_amount,
      vatLine?.amount,
    );
    const paymentSummary = getInvoicePaymentSummary({ order });
    const lines: string[] = [
      setting.brand_name,
      `Seller By: ${sellerName}`,
      `Phone: ${sellerPhone}`,
      `Address: ${setting.business_address}`,
      setting.contact_email ? `Email: ${setting.contact_email}` : '',
      setting.invoice_title,
      `${setting.invoice_number_label}: ${resolveInvoiceNumber(order.invoice_number)}`,
      `${setting.invoice_date_label}: ${invoiceDate}`,
      '',
      setting.customer_label,
      `Name: ${customerName}`,
    ];

    if (phone) lines.push(`Phone: ${phone}`);
    if (email) lines.push(`Email: ${email}`);
    if (address) lines.push(`Address: ${address}`);

    lines.push(
      '--------------------------------------------------------',
      `${setting.products_label}/${setting.price_label}           ${setting.quantity_label}       ${setting.amount_label}`,
    );

    order.items.forEach((item) => {
      lines.push(truncate(item.name, 54));
      if (setting.show_sku && item.sku) {
        lines.push(`SKU: ${item.sku}`);
      }
      if (item.line_note) {
        lines.push(`Note: ${item.line_note}`);
      }
      lines.push(
        `${formatMoney(item.unit_price).padEnd(24)}${String(item.quantity).padStart(8)}${formatMoney(item.total_price).padStart(15)}`,
      );
      lines.push('--------------------------------------------------------');
    });

    lines.push('');
    lines.push(
      `${`${setting.discount_label}:`.padStart(36)} ${formatMoney(order.discount_amount).padStart(12)}`,
    );
    lines.push(
      `${`${setting.shipping_label}:`.padStart(36)} ${formatMoney(order.shipping_fee).padStart(12)}`,
    );
    if (vatLine) {
      lines.push(
        `${`${vatLine.label}:`.padStart(36)} ${formatMoney(vatLine.amount).padStart(12)}`,
      );
    }
    lines.push(`${'NET:'.padStart(36)} ${formatMoney(netAmount).padStart(12)}`);
    lines.push(
      `${`${setting.grand_total_label}:`.padStart(36)} ${formatMoney(order.total_amount).padStart(12)}`,
    );
    if (!hidePaymentBlock) {
      lines.push(
        ...getPaymentBreakdownTextLines(
          paymentSummary,
          setting.payment_label,
          36,
        ),
      );
    }
    lines.push('');
    lines.push(`${setting.sold_by_label}: ${setting.seller_name}`);
    if (setting.footer_note) {
      lines.push(setting.footer_note);
    }

    return lines;
  }

  renderHtml({
    order,
    setting,
    hidePaymentBlock,
    format,
  }: InvoiceRenderContext) {
    const invoiceDate = formatInvoiceDocumentDate(order);
    const { customerName, phone, address, email } = getInvoiceCustomerInfo({
      order,
    });
    const { sellerName, sellerPhone } = getInvoiceSellerInfo({ order });
    const vatLine = getInvoiceVatLine({ order });
    const netAmount = calculateInvoiceNetAmount(
      order.total_amount,
      vatLine?.amount,
    );
    const paymentSummary = getInvoicePaymentSummary({ order });
    const { primary, secondary } = resolveTemplateColors(setting, this.key);
    const isThermal = format === 'THERMAL_80';
    const logoHtml = setting.logo_url
      ? `<img class="logo" src="${escapeHtml(setting.logo_url)}" alt="${escapeHtml(setting.brand_name)} logo" />`
      : '';
    const rows = order.items
      .map(
        (item, i) => `
          <tr>
            <td colspan="3" class="item-name">
              <span class="stt">${i + 1}.</span>
              ${escapeHtml(item.name)}
              ${setting.show_sku && item.sku ? `<div class="muted">SKU: ${escapeHtml(item.sku)}</div>` : ''}
              ${item.line_note ? `<div class="line-note">${escapeHtml(item.line_note)}</div>` : ''}
            </td>
          </tr>
          <tr class="item-values">
            <td>${formatMoney(item.unit_price)}</td>
            <td class="center">${item.quantity}</td>
            <td class="right">${formatMoney(item.total_price)}</td>
          </tr>
        `,
      )
      .join('');

    return `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; }
            @page { size: ${isThermal ? '80mm auto' : 'A4'}; margin: ${isThermal ? '0' : '18mm 16mm'}; }
            body {
              margin: 0;
              color: ${escapeCss(primary)};
              font-family: ${escapeCssFont(setting.font_family)}, Georgia, serif;
              font-size: ${isThermal ? '10px' : '14px'};
              line-height: 1.2;
            }
            .receipt {
              width: ${isThermal ? '72mm' : '420px'};
              max-width: 100%;
              margin: 0 auto;
              padding: ${isThermal ? '4mm 0 6mm' : '18px 0 28px'};
            }
            .header { text-align: center; }
            .logo { display: block; width: ${isThermal ? '38px' : '72px'}; height: ${isThermal ? '38px' : '72px'}; object-fit: contain; margin: 0 auto 8px; }
            .brand { font-size: ${isThermal ? '14px' : '18px'}; font-weight: 700; margin-bottom: 3px; }
            .muted { color: ${escapeCss(secondary)}; }
            .title { font-size: ${isThermal ? '16px' : '22px'}; font-weight: 800; letter-spacing: .02em; margin-top: 12px; }
            .customer { margin-top: ${isThermal ? '10px' : '18px'}; }
            .customer div { margin-bottom: 2px; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; }
            thead th {
              border-top: 1px dashed ${escapeCss(primary)};
              border-bottom: 1px dashed ${escapeCss(primary)};
              padding: ${isThermal ? '3px 0' : '5px 0'};
              font-size: ${isThermal ? '9px' : '14px'};
              text-align: left;
            }
            td { padding: 2px 0; vertical-align: top; overflow-wrap: anywhere; }
            .stt { font-weight: 700; margin-right: 4px; }
            .item-name { padding-top: 6px; }
            .line-note { margin: 3px 0 0 20px; color: ${escapeCss(secondary)}; font-size: ${isThermal ? '9px' : '12px'}; font-weight: 400; line-height: 1.35; white-space: pre-wrap; overflow-wrap: anywhere; }
            .item-values td { border-bottom: 1px dashed ${escapeCss(primary)}; padding-bottom: ${isThermal ? '4px' : '5px'}; }
            .center { text-align: center; }
            .right { text-align: right; }
            .totals { width: ${isThermal ? '100%' : '245px'}; margin: ${isThermal ? '16px 0 0' : '34px 0 0 auto'}; font-weight: 700; break-inside: avoid; }
            .total-row { display: grid; grid-template-columns: 1fr ${isThermal ? '70px' : '90px'}; gap: ${isThermal ? '8px' : '16px'}; margin-bottom: ${isThermal ? '5px' : '7px'}; }
            .total-row span:first-child { text-align: right; }
            .total-row span:last-child { text-align: right; }
            .net { font-size: 10px; }
            .grand { border-top: 1px solid ${escapeCss(primary)}; padding-top: 5px; }
            .footer {
              margin-top: ${isThermal ? '18px' : '50px'};
              text-align: center;
              font-style: italic;
              color: ${escapeCss(primary)};
            }
          </style>
        </head>
        <body>
          <main class="receipt">
            <section class="header">
              ${logoHtml}
              <div class="brand">${escapeHtml(setting.brand_name)}</div>
              <div>Seller By: ${escapeHtml(sellerName)}</div>
              <div>Phone: ${escapeHtml(sellerPhone)}</div>
              <div>Address: ${escapeHtml(setting.business_address)}</div>
              <div>Email: ${escapeHtml(setting.contact_email)}</div>
              <div class="title">${escapeHtml(setting.invoice_title)}</div>
              <div>${escapeHtml(setting.invoice_number_label)}: ${escapeHtml(resolveInvoiceNumber(order.invoice_number))}</div>
              <div>${escapeHtml(setting.invoice_date_label)}: ${invoiceDate}</div>
            </section>

            <section class="customer">
              <div>${escapeHtml(setting.customer_label)}</div>
              <div>Name: ${escapeHtml(customerName)}</div>
              ${phone ? `<div>Phone: ${escapeHtml(phone)}</div>` : ''}
              ${email ? `<div>Email: ${escapeHtml(email)}</div>` : ''}
              ${address ? `<div>Address: ${escapeHtml(address)}</div>` : ''}
            </section>

            <table>
              <thead>
                <tr>
                  <th>${escapeHtml(setting.products_label)}/${escapeHtml(setting.price_label)}</th>
                  <th class="center">${escapeHtml(setting.quantity_label)}</th>
                  <th class="right">${escapeHtml(setting.amount_label)}</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>

            <section class="totals">
              <div class="total-row"><span>${escapeHtml(setting.discount_label)}:</span><span>${formatMoney(order.discount_amount)}</span></div>
              <div class="total-row"><span>${escapeHtml(setting.shipping_label)}:</span><span>${formatMoney(order.shipping_fee)}</span></div>
              ${
                vatLine
                  ? `<div class="total-row"><span>${escapeHtml(vatLine.label)}:</span><span>${formatMoney(vatLine.amount)}</span></div>`
                  : ''
              }
              <div class="total-row net"><span>NET:</span><span>${formatMoney(netAmount)}</span></div>
              <div class="total-row grand"><span>${escapeHtml(setting.grand_total_label)}:</span><span>${formatMoney(order.total_amount)}</span></div>
              ${
                hidePaymentBlock
                  ? ''
                  : renderPaymentBreakdownHtml(
                      paymentSummary,
                      setting.payment_label,
                    )
              }
            </section>

            <section class="footer">
              <span>${escapeHtml(setting.sold_by_label)}: ${escapeHtml(setting.seller_name)}</span>
              ${setting.footer_note ? `<span> | ${escapeHtml(setting.footer_note)}</span>` : ''}
            </section>
          </main>
        </body>
      </html>
    `;
  }
}
