#!/usr/bin/env bash
# Holt Fraunces und Karla von Google und legt sie unter public/fonts/ ab.
#
# Wird nur gebraucht, wenn sich die Schriften oder ihre Schnitte aendern —
# ausgeliefert wird immer die lokale Kopie, damit keine Besucher-IP bei einem
# Dritten landet. Danach public/fonts.css pruefen: die unicode-range-Angaben
# kommen aus der Antwort von Google und koennen sich mit ihr aendern.
set -euo pipefail
cd "$(dirname "$0")/.."

UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0 Safari/537.36'
URL='https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Karla:wght@400;500;700&display=swap'

tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
curl -sS -m 30 -A "$UA" "$URL" -o "$tmp"

mkdir -p public/fonts
# Beides sind Variable Fonts: je Familie und Subset genau eine Datei.
for eintrag in "Fraunces:fraunces" "Karla:karla"; do
  familie=${eintrag%%:*}; datei=${eintrag##*:}
  for subset in latin latin-ext; do
    url=$(awk -v f="$familie" -v s="/* $subset */" '
      $0 == s { treffer=1 } treffer && /font-family/ && $0 ~ f { drin=1 }
      drin && /url\(/ { match($0, /https:[^)]+/); print substr($0, RSTART, RLENGTH); exit }
      /^\/\* / && $0 != s { treffer=0; drin=0 }
    ' "$tmp")
    [ -n "$url" ] || { echo "Kein Treffer: $familie $subset" >&2; exit 1; }
    curl -sS -m 60 "$url" -o "public/fonts/$datei-$subset.woff2"
    echo "public/fonts/$datei-$subset.woff2"
  done
done
echo "Fertig. public/fonts.css von Hand pruefen (unicode-range)."
