#!/usr/bin/env bash
#
# Pack the given directories and encrypt them with TRACE_PASSPHRASE (AES-256,
# gpg symmetric), for the debug_traces CI runs. Traces and screenshots contain
# login request bodies, tokens and filled-in password fields, and this repo's
# artifacts are public, so they are only ever uploaded in this encrypted form.
#
#   bash scripts/encrypt-traces.sh <out.tar.gz.gpg> <dir> [dir...]
#
# Directories that don't exist are skipped; with none left, nothing is written
# (the upload step then finds no file). The passphrase is read from the
# environment and handed to gpg through a file descriptor, never as an argument,
# so it never shows in the process list or the log.
#
# Decrypt locally:  gpg --decrypt <file>.tar.gz.gpg | tar -xz
set -euo pipefail

out="$1"
shift

if [ -z "${TRACE_PASSPHRASE:-}" ]; then
  echo "::error::TRACE_PASSPHRASE is not set; refusing to write unencrypted traces."
  exit 1
fi

dirs=()
for d in "$@"; do
  [ -d "$d" ] && dirs+=("$d")
done
if [ ${#dirs[@]} -eq 0 ]; then
  echo "No trace data to encrypt (none of: $*)."
  exit 0
fi

tar -czf - "${dirs[@]}" |
  gpg --batch --yes --quiet --pinentry-mode loopback \
    --symmetric --cipher-algo AES256 \
    --passphrase-fd 3 3< <(printf '%s' "$TRACE_PASSPHRASE") \
    --output "$out"

echo "Encrypted ${dirs[*]} -> $out ($(du -h "$out" | cut -f1)). Kept for 2 days; decrypt with:"
echo "  gpg --decrypt $out | tar -xz"
