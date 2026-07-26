import { jsonResponse } from '../../../lib/discovery';

export const dynamic = 'force-static';

export function GET() {
  return jsonResponse({
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    skills: [
      {
        name: 'product-discovery',
        type: 'skill-md',
        description: 'Find nail products and product categories sold by Vietnam Nail Supply UK.',
        url: '/.well-known/agent-skills/product-discovery/SKILL.md',
        digest: 'sha256:f1b514701744e19e18368d79527ed2dbdf470f87900c4d85403b33c252719e3a',
      },
    ],
  });
}
