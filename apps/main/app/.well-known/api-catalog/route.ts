import { API_BASE_URL, API_ORIGIN, SITE_ORIGIN, jsonResponse } from '../../lib/discovery';

export const dynamic = 'force-static';

export function GET() {
  return jsonResponse(
    {
      linkset: [
        {
          anchor: API_BASE_URL,
          'service-desc': [
            {
              href: `${SITE_ORIGIN}/openapi.json`,
              type: 'application/vnd.oai.openapi+json',
            },
          ],
          'service-doc': [
            {
              href: `${SITE_ORIGIN}/docs/api`,
              type: 'text/html',
            },
          ],
          status: [
            {
              href: `${API_ORIGIN}/health`,
              type: 'application/json',
            },
          ],
        },
      ],
    },
    'application/linkset+json; charset=utf-8; profile="https://www.rfc-editor.org/info/rfc9727"',
  );
}
