# Agent discovery

The storefront publishes standards-based discovery resources for agents without advertising
capabilities that the service does not implement.

## HTTP resources

| Resource                                               | Purpose                                             |
| ------------------------------------------------------ | --------------------------------------------------- |
| `/` with `Accept: text/markdown`                       | Markdown representation of the storefront homepage  |
| `/.well-known/api-catalog`                             | RFC 9727 API catalog in JSON Linkset format         |
| `/openapi.json`                                        | OpenAPI 3.1 description of public catalog endpoints |
| `/docs/api`                                            | Human-readable public API documentation             |
| `/.well-known/agent-skills/index.json`                 | Agent Skills Discovery v0.2.0 index                 |
| `/.well-known/agent-skills/product-discovery/SKILL.md` | Product discovery skill                             |

The HTML and Markdown homepage responses include RFC 8288 `Link` headers pointing to these
resources. Browser pages register read-only search and navigation tools through WebMCP when the
browser exposes `navigator.modelContext.provideContext`.

## DNS-AID deployment

The authoritative nameservers for `vinamnailsupply.co.uk` are hosted by Cloudflare. Publish the
organization index as this ServiceMode SVCB record:

```dns
_index._agents.vinamnailsupply.co.uk. 3600 IN SVCB 1 vinamnailsupply.co.uk. alpn="h2,h3" port=443 mandatory="alpn,port" key65400="/.well-known/agent-skills/index.json"
```

`key65400` is a locally assigned key from RFC 9460's private-use range. It carries the HTTP path
to the index until DNS-AID receives an IANA-registered SvcParamKey. The record points at the
storefront because that origin serves the agent-skills index and advertises the API catalog with
HTTP `Link` headers. Do not publish `_a2a._agents` or `_mcp._agents`; neither protocol endpoint
currently exists.

The repository includes an idempotent Cloudflare publisher. Create a scoped API token with Zone
Read, DNS Edit, and DNSSEC Edit access to this zone, then run:

```bash
CLOUDFLARE_API_TOKEN='<token>' pnpm dns-aid:publish
```

The token is read only from the process environment. Do not add it to an env file or GitHub
Actions unless DNS publication becomes part of a separately approved infrastructure workflow.
The command creates or updates the SVCB record, enables Cloudflare DNSSEC, and prints the DS
record when it still needs to be installed at the registrar.

After the registrar shows DNSSEC as active and caches have expired, verify:

```bash
pnpm dns-aid:verify
```

Successful verification requires a public SVCB answer, a public DS answer, and the authenticated
data (`AD`) bit for both DNS-over-HTTPS responses. A pending result exits with status 2 because
the previous NXDOMAIN response can remain cached for the zone's negative-cache TTL.

## Capabilities intentionally not advertised

- OAuth/OIDC discovery and `auth.md`: the API uses first-party customer JWT authentication and
  is not an OAuth authorization server or agent-registration service.
- MCP Server Card: there is no MCP transport endpoint.
- x402 and MPP: checkout uses the existing customer payment flow; API routes are not machine
  payment paywalls.
- UCP and ACP: the storefront does not implement either commerce protocol.

Do not add well-known documents for these protocols until their underlying endpoints, security
model, and operational ownership exist. Discovery metadata is a contract, not just an audit
marker.
