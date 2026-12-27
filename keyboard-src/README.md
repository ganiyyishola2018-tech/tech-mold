Source of the 3D keyboard section. The scene is based on the free "vibetyper" template by uberdesigner (https://uberdesigner.ai/t/vibetyper), adapted to run inside this page.

    npm install
    npx esbuild src/main.ts --bundle --format=esm --target=es2022 --minify --define:__DEV__=false --outfile=../public/assets/keyboard.js

Textures are in `public/keyboard`, copy is in `public/index.html` (`#keyboard`), styles are in `public/assets/page.css`.
With `__DEV__=true`, `?p=0.34` holds the scroll timeline and `?t=2.1` holds the flight at that moment.
