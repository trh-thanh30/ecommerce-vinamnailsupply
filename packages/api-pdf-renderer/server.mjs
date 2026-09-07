import { createServer } from 'node:http';
import process from 'node:process';
import puppeteer from 'puppeteer-core';

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '0.0.0.0';
const maxBodyBytes = Number(process.env.PDF_MAX_BODY_BYTES ?? 10 * 1024 * 1024);
const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH ?? '/usr/bin/chromium';

let browserPromise;

const getBrowser = async () => {
  if (!browserPromise) {
    browserPromise = puppeteer
      .launch({
        executablePath,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
        headless: true,
      })
      .then((browser) => {
        browser.once('disconnected', () => {
          browserPromise = undefined;
        });
        return browser;
      })
      .catch((error) => {
        browserPromise = undefined;
        throw error;
      });
  }

  return browserPromise;
};

const readJsonBody = async (request) => {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      throw Object.assign(new Error('Request body too large'), {
        statusCode: 413,
      });
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Invalid JSON body'), { statusCode: 400 });
  }
};

const renderPdf = async (html, format = 'A4') => {
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setContent(html, {
      waitUntil: 'networkidle0',
      timeout: 30_000,
    });

    const pdfOptions =
      format === 'THERMAL_80'
        ? await buildThermalPdfOptions(page)
        : {
            format: 'A4',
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
    await page.close();
  }
};

const buildThermalPdfOptions = async (page) => {
  const contentHeightPx = await page.evaluate(() =>
    Math.max(document.body.scrollHeight, document.documentElement.scrollHeight),
  );
  const contentHeightMm = Math.max(40, (contentHeightPx * 25.4) / 96 + 4);

  return {
    width: '80mm',
    height: `${contentHeightMm}mm`,
    printBackground: true,
    margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
  };
};

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/health') {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end('{"status":"ok"}');
    return;
  }

  if (request.method !== 'POST' || request.url !== '/render') {
    response.writeHead(404, { 'content-type': 'application/json' });
    response.end('{"message":"Not found"}');
    return;
  }

  try {
    const body = await readJsonBody(request);
    if (!body || typeof body.html !== 'string' || body.html.length === 0) {
      response.writeHead(400, { 'content-type': 'application/json' });
      response.end('{"message":"html is required"}');
      return;
    }

    const pdf = await renderPdf(body.html, body.format);
    response.writeHead(200, {
      'content-type': 'application/pdf',
      'content-length': String(pdf.length),
    });
    response.end(pdf);
  } catch (error) {
    const statusCode = typeof error?.statusCode === 'number' ? error.statusCode : 500;
    console.error('PDF render failed:', error);
    response.writeHead(statusCode, { 'content-type': 'application/json' });
    response.end(
      JSON.stringify({
        message: statusCode === 500 ? 'PDF render failed' : error.message,
      }),
    );
  }
});

const shutdown = async () => {
  server.close();
  const browser = await browserPromise?.catch(() => undefined);
  await browser?.close();
};

process.once('SIGTERM', () => {
  void shutdown();
});
process.once('SIGINT', () => {
  void shutdown();
});

server.listen(port, host, () => {
  console.log(`PDF renderer listening on http://${host}:${port}`);
});
