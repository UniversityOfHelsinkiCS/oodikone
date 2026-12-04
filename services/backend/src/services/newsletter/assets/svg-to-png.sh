#!/usr/bin/env sh
set -eu

if command -v magick >/dev/null 2>&1; then
  magick -density 300 "$1".svg "$1".png
else
  convert -density 300 "$1".svg "$1".png
fi
