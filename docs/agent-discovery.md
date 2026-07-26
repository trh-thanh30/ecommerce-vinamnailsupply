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

## DNS-AID deployment work

DNS-AID records cannot be published from the application repository. Add records through the
authoritative DNS provider only after choosing the supported discovery service and endpoint.
The draft uses SVCB/HTTPS ServiceMode records below `_agents` (for example,
`_index._agents.vinamnailsupply.co.uk`). Validate the exact record syntax against the deployed
endpoint and current DNS-AID draft, then enable DNSSEC for the public zone.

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
