#!/bin/sh
# Enable the Cloudflare origin lock when a secret is configured.
#
# Caddyfile has no conditionals, so the choice is made here: the lock snippet is
# copied into the imported conf.d/ directory only when ORIGIN_LOCK_SECRET is
# set. Caddy treats a glob matching no files as a no-op, so an unset variable
# leaves the site serving normally rather than 403-ing every request — which
# keeps `docker run` smoke tests working.
set -eu

AVAILABLE=/etc/caddy/available/origin-lock.caddy
ENABLED=/etc/caddy/conf.d/origin-lock.caddy

mkdir -p /etc/caddy/conf.d
rm -f "$ENABLED"

if [ -n "${ORIGIN_LOCK_SECRET:-}" ]; then
	cp "$AVAILABLE" "$ENABLED"
	echo "origin-lock: enabled (direct-to-origin requests will be rejected)"
else
	echo "origin-lock: DISABLED — ORIGIN_LOCK_SECRET is unset, origin serves any request"
fi

exec "$@"
