import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { invoiceConfig } from 'app/config';
import { existsSync } from 'node:fs';
import type { InvoicePdfFormat } from './types/invoice.types';

@Injectable()
export class InvoicePdfRendererService {
  constructor(
    @Inject(invoiceConfig.KEY)
    private readonly invoiceCfg: ConfigType<typeof invoiceConfig>,
  ) {}

  async createHtmlPdf(html: string, format: InvoicePdfFormat = 'A4') {
    if (this.invoiceCfg.rendererUrl) {
      const response = await fetch(`${this.invoiceCfg.rendererUrl}/render`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
        },
        body: JSON.stringify({ html, format }),
        signal: AbortSignal.timeout(45_000),
      });

      if (!response.ok) {
        throw new Error(
          `PDF renderer failed with status ${response.status}: ${await response.text()}`,
        );
      }

      return Buffer.from(await response.arrayBuffer());
    }

    const executablePath = this.getChromiumExecutablePath();

    if (!executablePath) {
      throw new Error('Chromium executable not found');
    }

    const puppeteer = await import('puppeteer-core');
    const browser = await puppeteer.launch({
      executablePath,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: true,
    });

    try {
      const page = await browser.newPage();
      await page.setContent(html, {
        waitUntil: 'networkidle0',
      });

      const pdfOptions =
        format === 'THERMAL_80'
          ? await this.buildThermalPdfOptions(page)
          : {
              format: 'A4' as const,
              printBackground: true,
              margin: {
                top: '18mm',
                right: '16mm',
                bottom: '18mm',
                left: '16mm',
              },
            };

      return Buffer.from(await page.pdf(pdfOptions));
    } finally {
      await browser.close();
    }
  }

  private async buildThermalPdfOptions(page: import('puppeteer-core').Page) {
    const contentHeightPx = await page.evaluate(() =>
      Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      ),
    );
    const contentHeightMm = Math.max(40, (contentHeightPx * 25.4) / 96 + 4);

    return {
      width: '80mm',
      height: `${contentHeightMm}mm`,
      printBackground: true,
      margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
    } as const;
  }

  createSimplePdf(lines: string[]) {
    const linesPerPage = 52;
    const pages = Array.from(
      { length: Math.ceil(lines.length / linesPerPage) || 1 },
      (_, index) =>
        lines.slice(index * linesPerPage, (index + 1) * linesPerPage),
    );
    const objects: string[] = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    ];
    const pageObjectIds: number[] = [];

    pages.forEach((pageLines) => {
      const pageObjectId = objects.length + 1;
      const contentObjectId = pageObjectId + 1;
      const content = [
        'BT',
        '/F1 11 Tf',
        '50 790 Td',
        '14 TL',
        ...pageLines.map((line, index) => {
          const prefix = index === 0 ? '' : 'T* ';
          return `${prefix}(${this.escapePdfText(line)}) Tj`;
        }),
        'ET',
      ].join('\n');

      pageObjectIds.push(pageObjectId);
      objects.push(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectId} 0 R >>`,
      );
      objects.push(
        `<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`,
      );
    });

    objects[1] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjectIds.length} >>`;

    let pdf = '%PDF-1.4\n';
    const offsets = [0];

    objects.forEach((object, index) => {
      offsets.push(Buffer.byteLength(pdf, 'latin1'));
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });

    const xrefOffset = Buffer.byteLength(pdf, 'latin1');
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += '0000000000 65535 f \n';
    offsets.slice(1).forEach((offset) => {
      pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
    });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    return Buffer.from(pdf, 'latin1');
  }

  private getChromiumExecutablePath() {
    const configured = this.invoiceCfg.chromiumExecutablePath;

    if (configured && existsSync(configured)) {
      return configured;
    }

    return [
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    ].find((path) => existsSync(path));
  }

  private escapePdfText(value: string) {
    return value
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .replace(/£/g, '\\243');
  }
}
