import { Injectable } from '@nestjs/common';
import {
  escapeCss,
  escapeCssFont,
  escapeHtml,
  formatMoney,
  resolveTemplateColors,
  truncate,
} from '../invoice-template.utils';
import type { ProFormaInvoiceRenderContext } from '../pro-forma-invoice.types';

@Injectable()
export class ProFormaInvoiceTemplate {
  renderTextLines({ document, setting }: ProFormaInvoiceRenderContext) {
    const lines = [
      setting.brand_name,
      `Seller: ${document.sellerName}`,
      `Phone: ${document.sellerPhone}`,
      `Address: ${setting.business_address}`,
      `Email: ${setting.contact_email}`,
      '',
      'PRO FORMA INVOICE',
      'DRAFT - NOT A TAX INVOICE',
      `Date: ${document.generatedAt.toLocaleDateString('en-GB')}`,
      'Invoice number: Not issued',
      '',
      `${setting.customer_label}: ${document.customerName}`,
    ];

    if (document.customerPhone) {
      lines.push(`Phone: ${document.customerPhone}`);
    }
    if (document.customerEmail) {
      lines.push(`Email: ${document.customerEmail}`);
    }
    if (document.customerAddress) {
      lines.push(`Address: ${document.customerAddress}`);
    }

    lines.push(
      '',
      `${setting.products_label}/${setting.price_label}                         ${setting.quantity_label}        ${setting.amount_label}`,
      '--------------------------------------------------------',
    );

    document.items.forEach((item) => {
      lines.push(truncate(item.name, 44));
      if (setting.show_sku && item.sku) {
        lines.push(`SKU: ${item.sku}`);
      }
      lines.push(
        `${formatMoney(item.unitPrice).padEnd(34)}${String(item.quantity).padStart(5)}${formatMoney(item.totalPrice).padStart(15)}`,
      );
      lines.push('--------------------------------------------------------');
    });

    lines.push(
      '',
      `${`${setting.subtotal_label}:`.padStart(42)} ${formatMoney(document.subtotal).padStart(12)}`,
      `${`${setting.discount_label}:`.padStart(42)} ${formatMoney(document.discountAmount).padStart(12)}`,
      `${`${setting.shipping_label}:`.padStart(42)} ${formatMoney(document.shippingFee).padStart(12)}`,
    );

    if (document.vatEnabled && document.vatAmount > 0) {
      lines.push(
        `${`VAT:`.padStart(42)} ${formatMoney(document.vatAmount).padStart(12)}`,
      );
    }

    lines.push(
      `${`${setting.grand_total_label}:`.padStart(42)} ${formatMoney(document.totalAmount).padStart(12)}`,
      '',
      'This document is a quotation only. It is not a tax invoice and does not confirm an order.',
    );

    if (document.note) {
      lines.push(`Note: ${document.note}`);
    }

    return lines;
  }

  renderHtml({ document, setting }: ProFormaInvoiceRenderContext) {
    const { primary, secondary, accent } = resolveTemplateColors(
      setting,
      setting.template_key,
    );
    const logoHtml = setting.logo_url
      ? `<img class="logo" src="${escapeHtml(setting.logo_url)}" alt="${escapeHtml(setting.brand_name)} logo" />`
      : '';
    const rows = document.items
      .map(
        (item, index) => `
          <tr>
            <td class="center">${index + 1}</td>
            <td>
              <div class="item-name">${escapeHtml(item.name)}</div>
              ${setting.show_sku && item.sku ? `<div class="muted">SKU: ${escapeHtml(item.sku)}</div>` : ''}
            </td>
            <td class="right">${formatMoney(item.unitPrice)}</td>
            <td class="center">${item.quantity}</td>
            <td class="right">${formatMoney(item.totalPrice)}</td>
          </tr>
        `,
      )
      .join('');
    const customerPhone = document.customerPhone
      ? `<div class="muted">Phone: ${escapeHtml(document.customerPhone)}</div>`
      : '';
    const customerEmail = document.customerEmail
      ? `<div class="muted">Email: ${escapeHtml(document.customerEmail)}</div>`
      : '';
    const customerAddress = document.customerAddress
      ? `<div class="muted">Address: ${escapeHtml(document.customerAddress)}</div>`
      : '';
    const vatRow =
      document.vatEnabled && document.vatAmount > 0
        ? `<div class="total-row"><span>VAT</span><span>${formatMoney(document.vatAmount)}</span></div>`
        : '';
    const noteHtml = document.note
      ? `<div class="note"><strong>Note:</strong> ${escapeHtml(document.note)}</div>`
      : '';

    return `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; }
            body { margin: 0; color: ${escapeCss(primary)}; font-family: ${escapeCssFont(setting.font_family)}, Arial, sans-serif; font-size: 13px; }
            .page { padding: 24px 28px; position: relative; }
            .draft-banner { margin-bottom: 20px; padding: 9px 12px; border: 1px solid ${escapeCss(primary)}; background: ${escapeCss(accent)}; text-align: center; font-weight: 700; letter-spacing: .12em; }
            .header { display: flex; justify-content: space-between; gap: 32px; border-bottom: 2px solid ${escapeCss(primary)}; padding-bottom: 22px; }
            .brand-line { display: flex; align-items: center; gap: 14px; margin-bottom: 8px; }
            .logo { width: 64px; height: 64px; object-fit: contain; }
            .brand { font-size: 24px; font-weight: 700; }
            .muted { color: ${escapeCss(secondary)}; font-size: 12px; line-height: 1.5; }
            .title { text-align: right; }
            .title h1 { margin: 0 0 8px; font-size: 27px; letter-spacing: .06em; }
            .title .status { font-weight: 700; color: ${escapeCss(primary)}; }
            .section { margin-top: 24px; }
            .label { color: ${escapeCss(secondary)}; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; margin-bottom: 4px; }
            .value { line-height: 1.5; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; }
            th { background: ${escapeCss(accent)}; color: ${escapeCss(primary)}; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; }
            th, td { border-bottom: 1px solid #e5e7eb; padding: 10px 8px; vertical-align: top; }
            .item-name { font-weight: 600; }
            .right { text-align: right; }
            .center { text-align: center; }
            .totals { width: 280px; margin-left: auto; margin-top: 18px; }
            .total-row { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid #e5e7eb; }
            .grand { font-size: 16px; font-weight: 700; border-bottom: 2px solid ${escapeCss(primary)}; }
            .note { margin-top: 22px; padding: 12px; background: ${escapeCss(accent)}; line-height: 1.5; }
            .footer { margin-top: 32px; border-top: 1px solid #e5e7eb; padding-top: 16px; color: ${escapeCss(secondary)}; line-height: 1.6; }
          </style>
        </head>
        <body>
          <div class="page">
            <div class="draft-banner">DRAFT · NOT A TAX INVOICE</div>
            <div class="header">
              <div>
                <div class="brand-line">${logoHtml}<div class="brand">${escapeHtml(setting.brand_name)}</div></div>
                <div class="muted">Seller: ${escapeHtml(document.sellerName)}</div>
                <div class="muted">Phone: ${escapeHtml(document.sellerPhone)}</div>
                <div class="muted">Address: ${escapeHtml(setting.business_address)}</div>
                <div class="muted">Email: ${escapeHtml(setting.contact_email)}</div>
              </div>
              <div class="title">
                <h1>PRO FORMA INVOICE</h1>
                <div class="status">Invoice number: Not issued</div>
                <div class="muted">Date: ${document.generatedAt.toLocaleDateString('en-GB')}</div>
              </div>
            </div>

            <div class="section">
              <div class="label">${escapeHtml(setting.customer_label)}</div>
              <div class="value">${escapeHtml(document.customerName)}</div>
              ${customerPhone}${customerEmail}${customerAddress}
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
              <div class="total-row"><span>${escapeHtml(setting.subtotal_label)}</span><span>${formatMoney(document.subtotal)}</span></div>
              <div class="total-row"><span>${escapeHtml(setting.discount_label)}</span><span>${formatMoney(document.discountAmount)}</span></div>
              <div class="total-row"><span>${escapeHtml(setting.shipping_label)}</span><span>${formatMoney(document.shippingFee)}</span></div>
              ${vatRow}
              <div class="total-row grand"><span>${escapeHtml(setting.grand_total_label)}</span><span>${formatMoney(document.totalAmount)}</span></div>
            </div>

            ${noteHtml}
            <div class="footer">
              This document is a quotation only. It is not a tax invoice and does not confirm an order.
            </div>
          </div>
        </body>
      </html>
    `;
  }
}
