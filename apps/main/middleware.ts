import { NextRequest, NextResponse } from 'next/server';

const MAINTENANCE_PATH = '/maintenance';
const MARKDOWN_MEDIA_TYPE = 'text/markdown';
const AGENT_DISCOVERY_LINKS = [
  '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
  '</openapi.json>; rel="service-desc"; type="application/vnd.oai.openapi+json"',
  '</docs/api>; rel="service-doc"; type="text/html"',
  '</.well-known/agent-skills/index.json>; rel="service-meta"; type="application/json"',
  '</>; rel="alternate"; type="text/markdown"',
].join(', ');

const HOMEPAGE_MARKDOWN = `# Vietnam Nail Supply UK

Professional nail products, tools, gels, acrylics, and accessories for nail technicians, with UK delivery.

## Shop

- [Browse all products](/shop)
- [Search products](/search)
- [New products](/new-product)
- [Sale products](/sale)
- [Product categories](/product-category)
- [Brands](/brands)

## Customer information

- [Shipping information](/shipping)
- [Frequently asked questions](/faqs)
- [Contact us](/contact)
- [About Vietnam Nail Supply UK](/about)

## Agent and API discovery

- [API catalog](/.well-known/api-catalog)
- [OpenAPI description](/openapi.json)
- [API documentation](/docs/api)
- [Agent skills index](/.well-known/agent-skills/index.json)

Prices and availability are returned by the live product API and may change.
`;

function isMaintenanceEnabled() {
  return process.env.MAINTENANCE_MODE === 'true';
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === '/' &&
    request.headers.get('accept')?.toLowerCase().includes(MARKDOWN_MEDIA_TYPE)
  ) {
    return new NextResponse(HOMEPAGE_MARKDOWN, {
      headers: {
        'Content-Type': `${MARKDOWN_MEDIA_TYPE}; charset=utf-8`,
        Link: AGENT_DISCOVERY_LINKS,
        Vary: 'Accept',
        'x-markdown-tokens': String(Math.ceil(HOMEPAGE_MARKDOWN.length / 4)),
      },
    });
  }

  if (!isMaintenanceEnabled() || pathname.startsWith(MAINTENANCE_PATH)) {
    return NextResponse.next();
  }

  return NextResponse.rewrite(new URL(MAINTENANCE_PATH, request.url));
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)'],
};
