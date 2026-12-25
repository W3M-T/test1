#!/usr/bin/env bash
# CC0 HDRIs from Poly Haven, used for image-based lighting and the sky.
set -euo pipefail
cd "$(dirname "$0")/../public/assets/sky"
get() { [ -s "$1.hdr" ] || curl -sfL -m 60 -o "$1.hdr" "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/$3/$2_$3.hdr"; }
get dusk qwantani_dusk_2_puresky 2k & get night qwantani_night_puresky 2k & get golden qwantani_sunset_puresky 2k & get noon kloofendal_48d_partly_cloudy_puresky 2k & wait
ls -la
