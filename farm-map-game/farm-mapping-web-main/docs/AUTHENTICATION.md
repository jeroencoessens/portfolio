# Authentication — Cloudflare Access

The site is a static bundle served by Caddy; there is no backend and therefore no
request-time code of our own to authenticate against. Access solves this by
authenticating *in front of* Railway, so the gate covers the HTML, the JS, and
all ~737 MB of predictions under `/data/*` alike. A login implemented inside the
React app would not: `/data/world_v9_round3/points.geojson` is a plain URL, and
anyone who knows it would bypass the UI entirely.

**What this gets you:** a hosted login page, an allowlist of specific email
addresses, one-time PIN sign-in (no passwords, no accounts to provision),
per-user audit logs, and instant revocation. Free up to 50 users. The React app
needs no changes at all — the browser carries Cloudflare's session cookie, so
`fetch()` of data files just works once signed in.

Two layers, and you need both:

| Layer | Enforces | Configured in |
| --- | --- | --- |
| Cloudflare Access | Only allowlisted emails reach the site | Cloudflare dashboard |
| Origin lock | Requests must have come *through* Cloudflare | `Caddyfile` + Railway env var |

The second layer matters because Railway's edge routes on the `Host` header
alone. Without it, anyone who learns the origin address can send
`Host: animalfarmingatlas.org` straight to Railway and skip Access completely.

---

## Current configuration

Provisioned 2026-08-14. None of these are secrets; the origin lock secret is
deliberately not recorded here (see below).

| | |
| --- | --- |
| Site | `animalfarmingatlas.org`, `www.animalfarmingatlas.org` |
| Team domain | `animalfarmingatlas.cloudflareaccess.com` |
| Account ID | `2da64ef71a687afa0d7e8c199a127fc9` |
| Zone ID | `95a2ac40c0aef7aa1af833ef6310cfce` |
| Access application | `488ebdf2-df5e-4e66-be05-7d34e74ffc6d` |
| Access **AUD tag** | `11b5acf1de6b638cc05946239ddf203a2dfc2b48a435d2315c9fd9ede927a554` |
| Policy | `d6b4c19e-d989-4779-a485-3dfb9ca172f4` ("Allowlisted collaborators"), **reusable** |
| One-time PIN IdP | `03d65e78-72f5-4da7-9903-ae6b8d761510` |
| Transform ruleset | `d5cba8b940ef496c838b722a17d4a3a1` |
| Session duration | 24h |
| SSL/TLS mode | Full (plus Always Use HTTPS, min TLS 1.2) |

Allowlisted: `filipmateuszzawadka@gmail.com`, `jeroen.coessens@gmail.com`,
`rachel.e.mason1@gmail.com`, `mt83@soas.ac.uk`, `zh12@soas.ac.uk`.

The policy is **reusable** (account-scoped), not legacy (application-scoped).
It was created inline with the application on 2026-08-14 and converted on
2026-08-17 via `PUT .../policies/$POLICY_ID/make_reusable`. The distinction
matters only if a second Access application is ever added — legacy policies
cannot be attached to newly created applications, so the allowlist would have
had to be duplicated and kept in sync by hand. The policy ID did not change.

The **origin lock secret is not stored in this repo**. It exists in exactly two
places — the Cloudflare Transform Rule and Railway's `ORIGIN_LOCK_SECRET`
variable — and those two must always match.

---

## Setup

### 1. Domain onto Cloudflare

Access only works on hostnames that Cloudflare proxies, so the domain has to use
Cloudflare's nameservers. A CNAME at some other DNS host will not do.

**Registering through Cloudflare Registrar** ([dashboard →
Domains → Register](https://dash.cloudflare.com/?to=/:account/domains/register))
is the short path: domains bought there use Cloudflare for authoritative DNS
automatically, so the zone is active immediately and there is nothing to
repoint. 300+ TLDs, sold at cost with no markup.

> Registrations are **non-refundable** — the fee goes straight to the registry on
> purchase, so a typo or the wrong TLD is money gone. Check the spelling before
> confirming.

**If the domain is registered elsewhere**, add it to Cloudflare first
(**Domains → Onboard a domain**, apex domain, **Free** plan), then replace the
nameservers at your registrar with the pair Cloudflare gives you — copied
exactly, or DNS will not resolve. Propagation is usually under an hour and
Cloudflare emails you when the zone goes active. Note that a domain registered
in the last 60 days cannot be transferred to Cloudflare (an ICANN rule), though
you do not need to transfer it — pointing the nameservers is enough.

### 2. Point the hostname at Railway

In Railway: **service → Settings → Networking → Custom Domain**, enter the
hostname you want (e.g. `map.example.org`). Railway shows you a CNAME target
like `abc123.up.railway.app`.

In Cloudflare **DNS → Records**, add:

- Type `CNAME`, Name `map`, Target `<the Railway target>`
- Proxy status **Proxied** (orange cloud) — grey cloud means no Access

Then **SSL/TLS → Overview** and set the mode to **Full**.

> Use **Full**, not **Full (strict)**. Railway provisions its own certificate and
> Full (strict) will fail unless you install a Cloudflare origin certificate on
> Railway, which it has no mechanism for. This causes 525 handshake errors.

### 3. Close the Railway back door

Still in **Railway → Settings → Networking**, delete the generated
`*.up.railway.app` domain, leaving only the custom one. That address is public
and unprotected; as long as it exists it is an unauthenticated route to
everything.

Deleting it narrows the hole but does not close it — Railway's edge will still
serve a spoofed `Host` header. Step 5 closes it properly.

### 4. Access application and policy

**Zero Trust → Integrations → Identity providers → Add new → One-time PIN.**
That is the whole identity-provider setup; there is nothing to register and no
OAuth client to create.

**Zero Trust → Access → Applications → Add an application → Self-hosted:**

- **Application domain:** `map.example.org`
- **Session duration:** 24 hours is a reasonable default (see the rough edge below)

Add one policy:

- **Action:** Allow
- **Include → Emails →** the exact addresses you are inviting

> Include **Emails** (or **Emails ending in**, for a whole organisation). Never
> leave the include rule as **Everyone** — combined with one-time PIN that means
> any address on earth can request a code and get in.

Copy the **Application Audience (AUD) Tag** from the app's settings and keep it;
a future backend needs it to validate tokens.

### 5. Origin lock

Generate a secret:

```bash
openssl rand -hex 32
```

**Cloudflare → Rules → Transform Rules → Modify Request Header → Create rule:**

- **If:** Hostname equals `map.example.org`
- **Then → Set static:** header `X-Origin-Lock`, value `<the secret>`

**Railway → service → Variables:** add `ORIGIN_LOCK_SECRET` = the same value, and
redeploy.

Do the Cloudflare rule *first*. If the header is not arriving when the variable
goes live, every request 403s, including yours — see Recovery below.

> **The lock only exists in deployed code.** Railway builds from `origin/main`,
> so setting `ORIGIN_LOCK_SECRET` against an image built before this commit does
> nothing at all — the variable is read by `docker-entrypoint.sh`, which that
> image does not contain. Symptom: the variable is set, the deploy is green, and
> the origin still answers `200` to a spoofed `Host`. Push first, then set the
> variable. Verify with the Host-spoof check under Verify, not with the
> dashboard.

Once set, `docker-entrypoint.sh` installs `caddy/origin-lock.caddy` into the
`conf.d/` directory that `Caddyfile` imports, and Caddy rejects anything lacking
the header. With the variable unset the snippet is not installed and the site
serves normally, which is what keeps local `docker run` working.

### 6. Verify

```bash
# Through Cloudflare: redirects to the Access login page
curl -sI https://map.example.org/ | head -1

# Straight to origin, spoofing the Host header: must be 403
curl -sI --resolve map.example.org:443:<railway-ip> https://map.example.org/ | head -1

# Data files are gated too, not just the UI
curl -s https://map.example.org/data/registry.json | head -c 100
```

Then open the site in a private window: you should get Cloudflare's login page,
receive a PIN by email, and land on the map. Try an address that is *not* on the
allowlist — Cloudflare should refuse to send a code at all.

---

## Operations

**Add or remove someone:** edit the email list in the Access policy
(**Zero Trust → Access → Policies → Allowlisted collaborators**, or
`PATCH /accounts/$ACCOUNT_ID/access/policies/$POLICY_ID`). Removal takes effect
on their next request; to kill a live session immediately, use
**Zero Trust → Access → Sessions → Revoke**. A new person needs no account
provisioning — they visit the site and receive a one-time PIN.

**Let someone else manage the allowlist:** invite them under **Manage Account →
Members** with the **Cloudflare Access** role ("Can edit Cloudflare Access").
That is the narrowest role that covers Access apps and policies — it does not
grant DNS, SSL, or the origin-lock Transform Rule, all of which
**Administrator** would. Two caveats: the role is account-wide rather than
per-application, so it also covers any Access app added later; and there is no
"can add, but only from a fixed list" tier, so it is a trust decision rather
than a technical boundary.

**Rotate the origin secret:** update the Transform Rule first, then the Railway
variable. There is a brief window during the redeploy where the two disagree and
requests 403.

**Recovery if you lock yourself out:** delete `ORIGIN_LOCK_SECRET` in Railway and
redeploy. The lock disables itself and the site is reachable again (unprotected
at the origin, but still behind Access) while you debug the Transform Rule.

**PINs not arriving:** have the recipient check spam, and allowlist
`noreply@notify.cloudflare.com`. Codes expire 10 minutes after being requested.

---

## Known rough edge

If someone's Access session expires while the tab is open, background `fetch()`
calls for data files get redirected to the login page rather than returning a
clean 401, so the app surfaces a data-loading error instead of prompting a
re-login. A page refresh fixes it. A longer session duration makes it rarer; a
proper fix means detecting the redirect in `src/lib/api.ts` and reloading.

## Note for the future classification backend

Access forwards a signed JWT to the origin on every authenticated request, in the
`Cf-Access-Jwt-Assertion` header (also a `CF_Authorization` cookie, but the
header is the one to validate — the cookie is not guaranteed on non-browser
requests). Validate it against
`https://<team-name>.cloudflareaccess.com/cdn-cgi/access/certs`, matching the
token's `kid` to a key in `public_certs` and checking that `aud` equals the AUD
tag from step 4 and `iss` is your team domain. The verified `email` claim is then
a trustworthy identity for attributing classifications, with no session or
password handling of our own.

Two design notes if that gets built:

- Put the API on this same hostname under `/api/*`, reverse-proxied by Caddy to a
  second Railway service. One origin means one Access application covers both,
  cookies stay same-origin, and there is no CORS work.
- Key the users table on your own UUID and treat email as a mutable lookup
  attribute, so someone changing address does not orphan their classifications.

Scripts and notebooks that need to reach such an API can authenticate with an
Access **service token** (`CF-Access-Client-Id` / `CF-Access-Client-Secret`
headers plus a Service Auth policy) rather than a browser login.
