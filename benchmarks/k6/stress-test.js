import { TARGET_VUS } from './lib/config.js';
import { browseCatalog } from './lib/scenario.js';

const step = Math.max(50, Math.floor(TARGET_VUS / 4));

export const options = {
  scenarios: {
    catalog_stress: {
      executor: 'ramping-vus',
      stages: [
        { duration: '2m', target: step },
        { duration: '3m', target: step },
        { duration: '2m', target: step * 2 },
        { duration: '3m', target: step * 2 },
        { duration: '2m', target: step * 3 },
        { duration: '3m', target: step * 3 },
        { duration: '2m', target: TARGET_VUS },
        { duration: '5m', target: TARGET_VUS },
        { duration: '2m', target: 0 },
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: {
    checks: ['rate>0.90'],
    http_req_failed: ['rate<0.10'],
    http_req_duration: ['p(95)<2000', 'p(99)<5000'],
  },
};

export default function () {
  browseCatalog();
}
