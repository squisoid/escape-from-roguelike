#!/bin/sh
# Треки особых миссий из Gemini: срезать тишину в конце (иначе на петле провал), выровнять громкость (-20.5 LUFS), сжать в MP3 80 кбит/с.
# sh tools/cut_music.sh <папка с исходниками>   → music/m-*.mp3
set -e; D=$1
one() { # исходник, имя, где обрезать (с)
  I=$(ffmpeg -hide_banner -nostats -t $3 -i "$D/$1.mp3" -af ebur128 -f null - 2>&1 | awk '/^ +I:/{i=$2}END{print i}')
  ffmpeg -v error -y -t $3 -i "$D/$1.mp3" -map 0:a -map_metadata -1 -af "volume=$(awk "BEGIN{print -20.5-($I)}")dB" -ar 44100 -b:a 80k "music/m-$2.mp3"
}
one hardened_perimeter siege 180 &
one piston_teeth chase 179.6 &
one pinned_under_iron heli 177 &
one the_heavy_gauge final 180 &
one under_the_searchlight captive 171.2 &
one the_rooftop_wait sniper 150 &
one heavy_hull_impact grom 173.7 &
one steel_under_pressure train 180 &
wait
