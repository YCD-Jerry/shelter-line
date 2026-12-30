#!/bin/bash
# Bakes many places, one after the other:   all.sh jobs.txt      one a line: chapter place at from to only [more for bake.py]
#   ch2 hallway 361 359.2 367.6 355,366
# -> /tmp/bl/bake/ch2_hallway.npz (what is there already is left alone). About two and a half minutes each on four cores
cd "$(dirname "$0")/../.."; O=${OUT:-/tmp/bl/bake}; mkdir -p $O
while read -r ch id at b0 b1 only more; do [ -z "$ch" ] || [ "${ch:0:1}" = "#" ] && continue; f=$O/${ch}_$id; [ -s $f.npz ] && continue; [ -e $O/stop ] && break
  rm -rf /tmp/bl/d_$ch$id; node tools/bake/dump.cjs --ch $ch --at $at --only $only --place $id --out /tmp/bl/d_$ch$id --size 960x540 > $f.log 2>&1 < /dev/null && /tmp/bl/bin/python tools/bake/bake.py --dir /tmp/bl/d_$ch$id --from $b0 --to $b1 --out $f.npz --spp ${SPP:-48} $more >> $f.log 2>&1 < /dev/null; [ -z "$KEEP" ] && rm -rf /tmp/bl/d_$ch$id; echo "$(date -u +%H:%M:%S) $ch $id $(tail -1 $f.log | cut -c1-150)" >> $O/all.log
done < "$1"
