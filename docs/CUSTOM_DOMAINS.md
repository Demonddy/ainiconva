# Custom domains (ainiconva.com)

Attach these hostnames to the **ainiconva** Worker so legal and support URLs work in production.

| Hostname | Purpose | App path |
| --- | --- | --- |
| `ainiconva.com` | Main app + MCP (`/mcp`) | `/` |
| `www.ainiconva.com` | Same as apex (optional redirect) | `/` |
| `terms.ainiconva.com` | Terms of Service | `/terms` |
| `privacy.ainiconva.com` | Privacy Policy | `/privacy` |
| `cookies.ainiconva.com` | Cookie Policy | `/cookies` |
| `support.ainiconva.com` | Support & FAQ | `/support` |
| `legal.ainiconva.com` | Alias → Terms | `/terms` |

## One-time setup (Cloudflare)

1. Add **ainiconva.com** to Cloudflare (DNS) on the same account as the Worker (`98663f4211dcd3797508e17907f60610`).
2. In **Workers & Pages → ainiconva → Settings → Domains & Routes**, add each hostname as a **Custom domain** (Cloudflare will create the DNS records).
3. Or from the repo (zone must already be on this account):

```bash
npx wrangler deploy
# then attach domains in the dashboard, or add to wrangler.jsonc:
# "routes": [
#   { "pattern": "ainiconva.com", "custom_domain": true },
#   { "pattern": "www.ainiconva.com", "custom_domain": true },
#   { "pattern": "terms.ainiconva.com", "custom_domain": true },
#   { "pattern": "privacy.ainiconva.com", "custom_domain": true },
#   { "pattern": "cookies.ainiconva.com", "custom_domain": true },
#   { "pattern": "support.ainiconva.com", "custom_domain": true },
#   { "pattern": "legal.ainiconva.com", "custom_domain": true }
# ]
```

4. **Supabase Auth** → Site URL `https://ainiconva.com`  
   Redirect URLs: `https://ainiconva.com/**`, `https://www.ainiconva.com/**`, and your `*.workers.dev` URL if still used.
5. Edge Function secret `ALLOWED_ORIGINS` include `https://ainiconva.com` (and www if used).
6. Email: create mailboxes (or Cloudflare Email Routing) for:
   - `support@ainiconva.com`
   - `privacy@ainiconva.com`
   - `legal@ainiconva.com`

## How routing works

- The Worker serves the SPA on every attached hostname.
- Legal subdomains map to `/terms`, `/privacy`, `/cookies`, `/support` (see `worker/index.ts` + `SubdomainLegalGate`).
- In-app footer links use subdomains when you are already on `*.ainiconva.com`; on `workers.dev` / localhost they use paths (`/terms`, etc.).

## Until DNS is live

Use the Worker URL:

- https://ainiconva.powchcharles.workers.dev/terms  
- https://ainiconva.powchcharles.workers.dev/privacy  
- https://ainiconva.powchcharles.workers.dev/cookies  
- https://ainiconva.powchcharles.workers.dev/support  

## Legal disclaimer

The Terms, Privacy, and Cookie documents are professional templates tailored to this product. Have a qualified attorney review them for your jurisdiction before relying on them in a dispute.
