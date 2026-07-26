#!/usr/bin/env node
/* global console, fetch, process, URLSearchParams */
/* eslint-disable turbo/no-undeclared-env-vars */

const CLOUDFLARE_API = 'https://api.cloudflare.com/client/v4';
const DOH_ENDPOINT = 'https://cloudflare-dns.com/dns-query';
const DEFAULT_ZONE = 'vinamnailsupply.co.uk';
const DEFAULT_INDEX_PATH = '/.well-known/agent-skills/index.json';
const DEFAULT_PRIVATE_KEY = 65400;

const zoneName = process.env.DNS_AID_ZONE || DEFAULT_ZONE;
const targetName = process.env.DNS_AID_TARGET || zoneName;
const indexPath = process.env.DNS_AID_INDEX_PATH || DEFAULT_INDEX_PATH;
const privateKey = Number(process.env.DNS_AID_PRIVATE_KEY || DEFAULT_PRIVATE_KEY);
const ownerName = `_index._agents.${zoneName}`;
const verifyOnly = process.argv.includes('--verify-only');

function assertConfiguration() {
  const dnsName = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;

  if (!dnsName.test(zoneName) || !dnsName.test(targetName)) {
    throw new Error('DNS_AID_ZONE and DNS_AID_TARGET must be fully qualified DNS names.');
  }
  if (!indexPath.startsWith('/') || /\s|"/.test(indexPath)) {
    throw new Error('DNS_AID_INDEX_PATH must be an absolute path without spaces or quotes.');
  }
  if (!Number.isInteger(privateKey) || privateKey < 65280 || privateKey > 65534) {
    throw new Error('DNS_AID_PRIVATE_KEY must be in the RFC 9460 private-use range 65280-65534.');
  }
}

async function readJson(response) {
  const body = await response.json();
  if (!response.ok || body.success === false) {
    const errors = body.errors?.map(({ code, message }) => `${code}: ${message}`).join('; ');
    throw new Error(errors || `Request failed with HTTP ${response.status}.`);
  }
  return body;
}

async function cloudflare(path, init = {}) {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token) {
    throw new Error('CLOUDFLARE_API_TOKEN is required unless --verify-only is used.');
  }

  return readJson(
    await fetch(`${CLOUDFLARE_API}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...init.headers,
      },
    }),
  );
}

async function findZoneId() {
  const response = await cloudflare(`/zones?name=${encodeURIComponent(zoneName)}&status=active`);
  const zone = response.result?.find(({ name }) => name === zoneName);
  if (!zone) {
    throw new Error(`No active Cloudflare zone found for ${zoneName}.`);
  }
  return zone.id;
}

function dnsRecord() {
  return {
    type: 'SVCB',
    name: ownerName,
    ttl: 3600,
    data: {
      priority: 1,
      target: `${targetName}.`,
      value: `alpn="h2,h3" port=443 mandatory="alpn,port" ` + `key${privateKey}="${indexPath}"`,
    },
    comment: 'DNS-AID organization index; managed by scripts/publish-dns-aid.mjs',
  };
}

async function upsertRecord(zoneId) {
  const query = new URLSearchParams({ type: 'SVCB', name: ownerName });
  const current = await cloudflare(`/zones/${zoneId}/dns_records?${query}`);
  const record = dnsRecord();
  const existing = current.result?.[0];

  if (existing) {
    await cloudflare(`/zones/${zoneId}/dns_records/${existing.id}`, {
      method: 'PATCH',
      body: JSON.stringify(record),
    });
    console.log(`Updated SVCB ${ownerName}.`);
    return;
  }

  await cloudflare(`/zones/${zoneId}/dns_records`, {
    method: 'POST',
    body: JSON.stringify(record),
  });
  console.log(`Created SVCB ${ownerName}.`);
}

async function enableDnssec(zoneId) {
  let response = await cloudflare(`/zones/${zoneId}/dnssec`);
  if (response.result?.status === 'disabled') {
    response = await cloudflare(`/zones/${zoneId}/dnssec`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'active' }),
    });
  }

  const dnssec = response.result;
  console.log(`Cloudflare DNSSEC status: ${dnssec.status}.`);
  if (dnssec.status !== 'active') {
    console.log('Add this DS record at the domain registrar, then rerun verification:');
    console.log(dnssec.ds);
  }
}

async function dohQuery(name, type) {
  const query = new URLSearchParams({ name, type });
  const response = await fetch(`${DOH_ENDPOINT}?${query}`, {
    headers: { Accept: 'application/dns-json' },
  });
  if (!response.ok) {
    throw new Error(`DNS-over-HTTPS query failed with HTTP ${response.status}.`);
  }
  return response.json();
}

async function verify() {
  const [svcb, ds] = await Promise.all([dohQuery(ownerName, 'SVCB'), dohQuery(zoneName, 'DS')]);
  const svcbAnswer = svcb.Answer?.find(({ type }) => type === 64);
  const dsAnswer = ds.Answer?.find(({ type }) => type === 43);

  console.log(`DNS-AID record: ${svcbAnswer?.data || 'not visible through public DNS yet'}`);
  console.log(`DNSSEC DS: ${dsAnswer?.data || 'not visible through public DNS yet'}`);

  if (!svcbAnswer || !dsAnswer || !svcb.AD || !ds.AD) {
    process.exitCode = 2;
    console.log(
      'Verification is pending. DNS and negative-cache propagation can take up to the zone TTL.',
    );
  } else {
    console.log('DNS-AID and the DNSSEC chain validate through public DNS.');
  }
}

async function main() {
  assertConfiguration();
  if (!verifyOnly) {
    const zoneId = await findZoneId();
    await upsertRecord(zoneId);
    await enableDnssec(zoneId);
  }
  await verify();
}

main().catch((error) => {
  console.error(`DNS-AID publication failed: ${error.message}`);
  process.exitCode = 1;
});
