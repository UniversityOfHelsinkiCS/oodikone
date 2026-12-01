#!/usr/bin/env sh
set -eu


magick convert -density 300 "$1".svg "$1".png
