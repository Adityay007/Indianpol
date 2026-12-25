# IndianPol website

Live at https://indianpol.com (GitHub Pages).

- Page text and layout live in `_build/build.py`. After editing it, run `python3 _build/build.py` from this folder to rebuild every page and the sitemap.
- Styles are in `assets/site.css`, scripts in `assets/site.js`.
- Do not edit the generated `index.html` files by hand. The next build replaces them.

## The 3D constituency

- The scene is in `_build/src/world.js`; the scroll story, explore mode and game are in `_build/src/main.js`.
- After editing them: `cd _build && npm install && npm run build`. This rebuilds `assets/world.js`.
- Pictures in `assets/img` are renders of the same scene.
