import { TARGET_VUS, WARMUP_VUS } from './lib/config.js';
import { browseCatalog } from './lib/scenario.js';

export const options = {
  scenarios: {
    catalog_spike: {
      executor: 'ramping-vus',
      stages: [
        { duration: '1m', target: WARMUP_VUS },
        { duration: '30s', target: TARGET_VUS },
        { duration: '2m', target: TARGET_VUS },
        { duration: '30s', target: WARMUP_VUS },
        { duration: '1m', target: 0 },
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
