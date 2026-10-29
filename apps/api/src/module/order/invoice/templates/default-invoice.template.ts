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
export class DefaultInvoiceTemplate implements InvoiceTemplate {
  readonly key: InvoiceTemplateKey = 'default';

  renderTextLines({ order, setting, hidePaymentBlock }: InvoiceRenderContext) {
    const invoiceDate = formatInvoiceDocumentDate(order);
    const paymentSummary = getInvoicePaymentSummary({ order });
    const { customerName, phone, address, email } = getInvoiceCustomerInfo({
      order,
    });
    const { sellerName, sellerPhone } = getInvoiceSellerInfo({ order });
    const vatLine = getInvoiceVatLine({ order });
    const netAmount = calculateInvoiceNetAmount(
      order.total_amount,
      vatLine?.amount,
    );

    const lines: string[] = [
      setting.brand_name,
      `Seller By: ${sellerName}`,
      `Phone: ${sellerPhone}`,
      `Address: ${setting.business_address}`,
      `Email: ${setting.contact_email}`,
      '',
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
      '',
      `${setting.products_label}/${setting.price_label}                         ${setting.quantity_label}        ${setting.amount_label}`,
      '--------------------------------------------------------',
    );

    order.items.forEach((item) => {
      lines.push(truncate(item.name, 44));
      if (setting.show_sku && item.sku) {
        lines.push(`SKU: ${item.sku}`);
      }
      if (item.line_note) {
        lines.push(`Note: ${item.line_note}`);
      }
      lines.push(
        `${formatMoney(item.unit_price).padEnd(34)}${String(item.quantity).padStart(5)}${formatMoney(item.total_price).padStart(15)}`,
      );
      lines.push('--------------------------------------------------------');
    });

    lines.push('');
    lines.push(
      `${`${setting.subtotal_label}:`.padStart(42)} ${formatMoney(order.subtotal).padStart(12)}`,
    );
    lines.push(
      `${`${setting.discount_label}:`.padStart(42)} ${formatMoney(order.discount_amount).padStart(12)}`,
    );
    lines.push(
      `${`${setting.shipping_label}:`.padStart(42)} ${formatMoney(order.shipping_fee).padStart(12)}`,
    );
    if (vatLine) {
      lines.push(
        `${`${vatLine.label}:`.padStart(42)} ${formatMoney(vatLine.amount).padStart(12)}`,
      );
    }
    lines.push(`${'NET:'.padStart(42)} ${formatMoney(netAmount).padStart(12)}`);
    lines.push(
      `${`${setting.grand_total_label}:`.padStart(42)} ${formatMoney(order.total_amount).padStart(12)}`,
    );

    if (!hidePaymentBlock) {
      lines.push(
        ...getPaymentBreakdownTextLines(
          paymentSummary,
          setting.payment_label,
          42,
        ),
      );
    }

    lines.push('');
    lines.push(`${setting.sold_by_label}: ${setting.seller_name}`);
    if (!hidePaymentBlock && setting.payment_note) {
      lines.push(setting.payment_note);
    }
    lines.push(setting.footer_note);

    return lines;
  }

  renderHtml({ order, setting, hidePaymentBlock }: InvoiceRenderContext) {
    const invoiceDate = formatInvoiceDocumentDate(order);
    const paymentSummary = getInvoicePaymentSummary({ order });
    const { customerName, phone, address, email } = getInvoiceCustomerInfo({
      order,
    });
    const { sellerName, sellerPhone } = getInvoiceSellerInfo({ order });
    const vatLine = getInvoiceVatLine({ order });
    const netAmount = calculateInvoiceNetAmount(
      order.total_amount,
      vatLine?.amount,
    );
    const { primary, secondary, accent } = resolveTemplateColors(
      setting,
      this.key,
    );
    const logoHtml = setting.logo_url
      ? `<img class="logo" src="${escapeHtml(setting.logo_url)}" alt="${escapeHtml(setting.brand_name)} logo" />`
      : '';
    const rows = order.items
      .map(
        (item, i) => `
          <tr>
            <td class="center">${i + 1}</td>
            <td>
              <div class="item-name">${escapeHtml(item.name)}</div>
              ${setting.show_sku && item.sku ? `<div class="muted">SKU: ${escapeHtml(item.sku)}</div>` : ''}
              ${item.line_note ? `<div class="line-note">${escapeHtml(item.line_note)}</div>` : ''}
            </td>
            <td class="right">${formatMoney(item.unit_price)}</td>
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
            body { margin: 0; color: ${escapeCss(primary)}; font-family: ${escapeCssFont(setting.font_family)}, Arial, sans-serif; font-size: 13px; }
            .invoice-page { padding: 24px 28px; }
            .header { display: flex; justify-content: space-between; gap: 32px; border-bottom: 2px solid ${escapeCss(primary)}; padding-bottom: 22px; }
            .brand-line { display: flex; align-items: center; gap: 14px; margin-bottom: 8px; }
            .logo { width: 64px; height: 64px; object-fit: contain; }
            .brand { font-size: 24px; font-weight: 700; margin-bottom: 8px; }
            .brand-line .brand { margin-bottom: 0; }
            .muted { color: ${escapeCss(secondary)}; font-size: 12px; line-height: 1.5; }
            .title { text-align: right; }
            .title h1 { margin: 0 0 8px; font-size: 28px; letter-spacing: 1px; }
            .section { margin-top: 24px; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
            .label { color: ${escapeCss(secondary)}; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 4px; }
            .value { line-height: 1.5; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; }
            th { background: ${escapeCss(accent)}; color: ${escapeCss(primary)}; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; }
            th, td { border-bottom: 1px solid #e5e7eb; padding: 10px 8px; vertical-align: top; }
            .item-name { font-weight: 600; }
            .line-note { margin-top: 4px; color: ${escapeCss(secondary)}; font-size: 12px; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere; }
            .right { text-align: right; }
            .center { text-align: center; }
            .totals { width: 280px; margin-left: auto; margin-top: 18px; }
            .total-row { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid #e5e7eb; }
            .net { font-size: 11px; }
            .grand { font-size: 16px; font-weight: 700; border-bottom: 2px solid ${escapeCss(primary)}; }
            .footer { margin-top: 32px; border-top: 1px solid #e5e7eb; padding-top: 16px; color: ${escapeCss(secondary)}; line-height: 1.6; }
          </style>
        </head>
        <body>
          <div class="invoice-page">
            <div class="header">
              <div>
                <div class="brand-line">
                  ${logoHtml}
                  <div class="brand">${escapeHtml(setting.brand_name)}</div>
                </div>
                <div class="muted">Seller By: ${escapeHtml(sellerName)}</div>
                <div class="muted">Phone: ${escapeHtml(sellerPhone)}</div>
                <div class="muted">Address: ${escapeHtml(setting.business_address)}</div>
                <div class="muted">Email: ${escapeHtml(setting.contact_email)}</div>
              </div>
              <div class="title">
                <h1>${escapeHtml(setting.invoice_title)}</h1>
                <div class="muted">${escapeHtml(setting.invoice_number_label)}: ${escapeHtml(resolveInvoiceNumber(order.invoice_number))}</div>
                <div class="muted">${escapeHtml(setting.invoice_date_label)}: ${invoiceDate}</div>
              </div>
            </div>

            <div class="section grid">
              <div>
                <div class="label">${escapeHtml(setting.customer_label)}</div>
                <div class="value">Name: ${escapeHtml(customerName)}</div>
                ${phone ? `<div class="muted">Phone: ${escapeHtml(phone)}</div>` : ''}
                ${email ? `<div class="muted">Email: ${escapeHtml(email)}</div>` : ''}
                ${address ? `<div class="muted">Address: ${escapeHtml(address)}</div>` : ''}
              </div>
              ${
                hidePaymentBlock || !setting.payment_note
                  ? ''
                  : `<div>
                      <div class="label">${escapeHtml(setting.payment_label)}</div>
                      <div class="muted">${escapeHtml(setting.payment_note)}</div>
                    </div>`
              }
            </div>

            <table>
              <thead>
                <tr>
                  <th class="center" width="40">No.</th>
                  <th align="left">${escapeHtml(setting.products_label)}</th>
                  <th class="right">${escapeHtml(setting.price_label)}</th>
                  <th class="center">${escapeHtml(setting.quantity_label)}</th>
                  <th class="right">${escapeHtml(setting.amount_label)}</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>

            <div class="totals">
              <div class="total-row"><span>${escapeHtml(setting.subtotal_label)}</span><span>${formatMoney(order.subtotal)}</span></div>
              <div class="total-row"><span>${escapeHtml(setting.discount_label)}</span><span>${formatMoney(order.discount_amount)}</span></div>
              <div class="total-row"><span>${escapeHtml(setting.shipping_label)}</span><span>${formatMoney(order.shipping_fee)}</span></div>
              ${
                vatLine
                  ? `<div class="total-row"><span>${escapeHtml(vatLine.label)}</span><span>${formatMoney(vatLine.amount)}</span></div>`
                  : ''
              }
              <div class="total-row net"><span>NET</span><span>${formatMoney(netAmount)}</span></div>
              <div class="total-row grand"><span>${escapeHtml(setting.grand_total_label)}</span><span>${formatMoney(order.total_amount)}</span></div>
              ${hidePaymentBlock ? '' : renderPaymentBreakdownHtml(paymentSummary, setting.payment_label)}
            </div>

            <div class="footer">
              <div>${escapeHtml(setting.sold_by_label)}: ${escapeHtml(setting.seller_name)}</div>
              <div>${escapeHtml(setting.footer_note)}</div>
            </div>
          </div>
        </body>
      </html>
    `;
  }
}
