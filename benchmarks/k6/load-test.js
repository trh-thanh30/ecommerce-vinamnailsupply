import { TARGET_VUS, WARMUP_VUS } from './lib/config.js';
import { browseCatalog } from './lib/scenario.js';

export const options = {
  scenarios: {
    catalog_load: {
      executor: 'ramping-vus',
      stages: [
        { duration: '2m', target: WARMUP_VUS },
        { duration: '5m', target: TARGET_VUS },
        { duration: '10m', target: TARGET_VUS },
        { duration: '2m', target: 0 },
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: {
    checks: ['rate>0.95'],
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<1000', 'p(99)<2000'],
  },
};

export default function () {
  browseCatalog();
}
