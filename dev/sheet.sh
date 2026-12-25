#!/bin/bash
# sheet.sh out.jpg cols width height in1 in2 ... : contact sheet
o=$1; c=$2; W=$3; H=$4; shift 4; n=$#; a=(); f=""; for i in $(seq 0 $((n-1))); do a+=(-i "${@:$((i+1)):1}"); f+="[$i]scale=$W:$H,setsar=1[v$i];"; done
l=""; ly=""; for i in $(seq 0 $((n-1))); do l+="[v$i]"; ly+="$((i%c*W))_$((i/c*H))|"; done
if [ $n = 1 ]; then ffmpeg -y -loglevel error "${a[@]}" $o; else ffmpeg -y -loglevel error "${a[@]}" -filter_complex "$f${l}xstack=inputs=$n:layout=${ly%|}:fill=black" -frames:v 1 $o; fi
