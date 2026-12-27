# enc.sh frames out crf maxrate
ffmpeg -v error -y -framerate 30 -i out/$1/%04d.jpg -i street.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf $3 -maxrate $4 -bufsize 8M -profile:v high -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 112k -shortest -movflags +faststart $2
