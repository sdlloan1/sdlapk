#!/usr/bin/env bash
# The SDL brand assets are approved and final. They must never be replaced by a
# source export, a copied-in update or a regenerated file:
#
#   * the logo        — must stay byte-for-byte identical to assets/brand-logo.png
#   * the 8 avatars   — assets/avatars/*.jpg are the source of truth; public/images
#                       must match them and src/lib/avatars.js must be the approved
#                       copy (local paths, never a remote media host)
#
# Runs automatically before every `npm run build` (npm "prebuild"), so the web
# bundle, both APKs and the Play bundle all carry the approved artwork. Anything
# that drifted is restored and the script reports what it fixed.
#
# To change these on purpose: replace assets/brand-logo.png (then copy it to
# public/logo.png and assets/android-icon.png and run
# ./scripts/build-android-icons.sh), or edit assets/avatars/avatars.js + the
# images in assets/avatars/ and copy them to src/lib/avatars.js and public/images/.
#
#   ./scripts/verify-logo.sh         (restore if changed)
#   ./scripts/verify-logo.sh --check (fail if changed, change nothing)
set -euo pipefail
cd "$(dirname "$0")/.."

APPROVED="assets/brand-logo.png"
PROTECTED="public/logo.png assets/android-icon.png"
AVATAR_SRC="assets/avatars"
AVATAR_JS_SRC="assets/avatars/avatars.js"
AVATAR_JS="src/lib/avatars.js"
MODE="${1:-restore}"
failed=0

hash_of() { sha256sum "$1" | cut -d' ' -f1; }

if [ ! -f "$APPROVED" ]; then
  echo "verify-logo: missing approved copy at $APPROVED" >&2
  exit 1
fi

approved_hash="$(hash_of "$APPROVED")"

for file in $PROTECTED; do
  if [ ! -f "$file" ]; then
    echo "verify-logo: $file is missing" >&2
    failed=1
    [ "$MODE" = "--check" ] || cp "$APPROVED" "$file"
    continue
  fi

  if [ "$(hash_of "$file")" != "$approved_hash" ]; then
    failed=1
    if [ "$MODE" = "--check" ]; then
      echo "verify-logo: $file differs from the approved logo" >&2
    else
      echo "verify-logo: $file differed from the approved logo — restored it" >&2
      cp "$APPROVED" "$file"
    fi
  fi
done

# --- Avatars -----------------------------------------------------------------
for src in "$AVATAR_SRC"/*.jpg; do
  name="$(basename "$src")"
  dest="public/images/$name"
  if [ ! -f "$dest" ]; then
    echo "verify-logo: $dest is missing" >&2
    failed=1
    [ "$MODE" = "--check" ] || { mkdir -p public/images; cp "$src" "$dest"; }
    continue
  fi
  if [ "$(hash_of "$dest")" != "$(hash_of "$src")" ]; then
    failed=1
    if [ "$MODE" = "--check" ]; then
      echo "verify-logo: $dest differs from the approved avatar" >&2
    else
      echo "verify-logo: $dest differed from the approved avatar — restored it" >&2
      cp "$src" "$dest"
    fi
  fi
done

if [ ! -f "$AVATAR_JS_SRC" ]; then
  echo "verify-logo: missing approved copy at $AVATAR_JS_SRC" >&2
  exit 1
fi

# The avatar list must point at the bundled images, never at a remote media host.
if grep -qE "https?://" "$AVATAR_JS" 2>/dev/null; then
  failed=1
  if [ "$MODE" = "--check" ]; then
    echo "verify-logo: $AVATAR_JS points at a remote host instead of public/images" >&2
  else
    echo "verify-logo: $AVATAR_JS pointed at a remote host — restored the approved copy" >&2
    cp "$AVATAR_JS_SRC" "$AVATAR_JS"
  fi
elif ! cmp -s "$AVATAR_JS_SRC" "$AVATAR_JS"; then
  failed=1
  if [ "$MODE" = "--check" ]; then
    echo "verify-logo: $AVATAR_JS differs from the approved copy" >&2
  else
    echo "verify-logo: $AVATAR_JS differed from the approved copy — restored it" >&2
    cp "$AVATAR_JS_SRC" "$AVATAR_JS"
  fi
fi

if [ "$failed" = "1" ] && [ "$MODE" = "--check" ]; then
  echo "verify-logo: brand assets changed; see the header of scripts/verify-logo.sh to change them on purpose" >&2
  exit 1
fi

echo "verify-logo: OK (logo sha256 ${approved_hash:0:12}…, 8 avatars)"
