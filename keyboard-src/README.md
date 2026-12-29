Source of the 3D keyboard section. The scene is based on the free "vibetyper" template by uberdesigner (https://uberdesigner.ai/t/vibetyper), adapted to run inside this page.

    npm install
    npx esbuild keyboard=src/main.ts book=src/book.js hero=src/hero.js --bundle --splitting --format=esm --target=es2022 --minify --define:__DEV__=false --chunk-names=three-[hash] --outdir=../public/assets

Textures are in `public/keyboard`, copy is in `public/index.html` (`#inside`), styles are in `public/assets/page.css`.
With `__DEV__=true`, `?p=0.34` holds the scroll timeline and `?t=2.1` holds the flight at that moment.

`src/book.js` is the Selected work book (`#work`). It shares one copy of three.js with the keyboard. Remove the old `public/assets/three-*.js` after a rebuild that changes its name.

The Studio scene (`#rings`) is a rendered film: `public/video/rings.mp4` (1600x900) and `rings-tall.mp4` (720x1280), 918 frames at 30 fps, no sound. `rings-film/rings.js` is the three.js scene followed by the film's timeline (what the cursor does, and when); `src/moments.json` lists its 36 screens in the order of `rings-film/atlas.webp`. `rings-film/film.html` is the page it is filmed on (its paths point at the page as it was in commit 3392f80, plus a folder of frames cut from the project videos at 15 fps, 1160x800) and `rings-film/cap.js` saves one picture per frame for ffmpeg. The figure comes from `figure.mjs`.

`street/` made the street film (`public/video/street.mp4` and `street-tall.mp4`): `street.js` is the three.js scene, `cap.js` saves its 780 frames, `sound.py` synthesises the sound and `enc.sh` joins them. It is a record of how the film was made, and expects stills of the project videos in `clips/`.

`src/hero.js` is the hero (`#hero`): the head, its arms, the tunnel and the three places behind it. `node head.mjs ../public/hero/head.bin` bakes the shape of the head. `public/hero/still*.webp` show while it loads and where there is no WebGL; `cards.webp` holds the ten project pictures. The keycap film it replaced is in commit 43d32b6.
