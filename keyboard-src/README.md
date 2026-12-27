Source of the 3D keyboard section. The scene is based on the free "vibetyper" template by uberdesigner (https://uberdesigner.ai/t/vibetyper), adapted to run inside this page.

    npm install
    npx esbuild keyboard=src/main.ts book=src/book.js rings=src/rings.js --bundle --splitting --format=esm --target=es2022 --minify --define:__DEV__=false --chunk-names=three-[hash] --outdir=../public/assets

Textures are in `public/keyboard`, copy is in `public/index.html` (`#inside`), styles are in `public/assets/page.css`.
With `__DEV__=true`, `?p=0.34` holds the scroll timeline and `?t=2.1` holds the flight at that moment.

`src/book.js` is the Selected work book (`#work`). It shares one copy of three.js with the keyboard. Remove the old `public/assets/three-*.js` after a rebuild that changes its name.

`src/rings.js` is the Studio scene (`#rings`): `src/moments.json` lists its 36 screens (project, second in its video, line) in the order of `public/rings/atlas.webp`. `node figure.mjs ../public/rings/figure.bin` models the seated designer again.

`street/` made the street film (`public/video/street.mp4` and `street-tall.mp4`): `street.js` is the three.js scene, `cap.js` saves its 780 frames, `sound.py` synthesises the sound and `enc.sh` joins them. It is a record of how the film was made, and expects stills of the project videos in `clips/`.
