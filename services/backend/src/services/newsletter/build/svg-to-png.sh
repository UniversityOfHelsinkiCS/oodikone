#!/usr/bin/env sh
set -eu


magick -density 300 "$1".svg "$1".png
