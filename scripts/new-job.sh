#!/bin/bash
# Creates a private job folder under customer-jobs/ (ignored by Git) and the tracker files.
# Usage (from the repository root): npm run new-job -- <short-name> [ng|intl]
set -eu

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

SLUG="${1:-}"
MARKET="${2:-ng}"

if [ -z "$SLUG" ]; then
  echo "Usage: npm run new-job -- <short-name> [ng|intl]" >&2
  echo "Example: npm run new-job -- ada-stores ng" >&2
  exit 1
fi

case "$SLUG" in
  *[!a-z0-9-]*|-*|*-)
    echo "Use only lowercase letters, numbers and hyphens in the short name (no spaces), for example: ada-stores" >&2
    exit 1
    ;;
esac

case "$MARKET" in
  ng|intl) ;;
  *) echo "Market must be ng or intl." >&2; exit 1 ;;
esac

# Safety: refuse to create customer folders unless Git ignores them.
if command -v git >/dev/null 2>&1 && git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  if ! git check-ignore -q customer-jobs/placeholder; then
    echo "Stopped: customer-jobs/ is not ignored by Git. Add 'customer-jobs/' to .gitignore first." >&2
    exit 1
  fi
fi

TEMPLATES="docs/templates"
for t in prospects.csv jobs.csv evidence-log.csv job-time-log.csv internal-job-checklist.md; do
  if [ ! -f "$TEMPLATES/$t" ]; then
    echo "Missing template $TEMPLATES/$t" >&2
    exit 1
  fi
done

umask 077
mkdir -p customer-jobs/_tracking
for t in prospects.csv jobs.csv evidence-log.csv; do
  [ -f "customer-jobs/_tracking/$t" ] || cp "$TEMPLATES/$t" "customer-jobs/_tracking/$t"
done

JOB="customer-jobs/$(date +%Y-%m-%d)-$SLUG"
if [ -e "$JOB" ]; then
  echo "That job folder already exists: $JOB" >&2
  exit 1
fi

mkdir -p "$JOB/01-received" "$JOB/02-working" "$JOB/03-delivered"
cp "$TEMPLATES/job-time-log.csv" "$JOB/time-log.csv"
cp "$TEMPLATES/internal-job-checklist.md" "$JOB/checklist.md"

if [ "$MARKET" = "ng" ]; then PACKAGE="Nigeria Catalogue Cleanup"; else PACKAGE="International Catalogue Cleanup"; fi
cat > "$JOB/job-notes.md" <<NOTES
# Job: $SLUG
Package: $PACKAGE (see docs/PACKAGES.md for limits)
Created: $(date +%Y-%m-%d)

Private. This folder is ignored by Git. Never commit, paste or demo anything from it.

- Customer file goes in 01-received/ and is never edited.
- Work files and exports go in 02-working/.
- Final files you send go in 03-delivered/.
NOTES

echo "Created $JOB"
echo "Next: copy the customer's CSV into $JOB/01-received/"
