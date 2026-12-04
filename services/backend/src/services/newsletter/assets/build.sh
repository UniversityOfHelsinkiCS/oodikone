#!/usr/bin/env sh
set -eu

FILENAME="${1:-template}"

tectonic -X compile --synctex --keep-logs --keep-intermediates "$FILENAME".tex

# Needed if citations are used
# tectonic -X compile -Z search-path="$(dirname "$(kpsewhich biblatex.sty)")" --synctex --keep-logs --keep-intermediates "$FILENAME".tex
