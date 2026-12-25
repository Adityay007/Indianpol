# IndianPol website

Live at https://indianpol.com, served by GitHub Pages from the `main` branch.

## Change some text

1. Open the page in `_build/pages/`. For example, the homepage is `home.html`.
2. Edit it, then run this from the repository root: `python3 _build/build.py`
3. Commit everything, including the rebuilt pages.

Do not edit the finished pages (`index.html` and the others outside `_build`). The next build replaces them.

## Where things are

| Path | What it holds |
| --- | --- |
| `_build/pages/` | One file per page, with its title and description at the top |
| `_build/parts/` | Pieces several pages share: header, footer, form, phone screens |
| `_build/roles.json` | The MLA, MP, councillor, panchayat and party tabs |
| `_build/form.json` | The choices in the form's dropdowns |
| `_build/src/map.js` | The 3D constituency map |
| `_build/src/site.js` | Everything that responds to a tap: map views, game, calculator, form |
| `_build/src/site.css` | Colours, type and layout. The colours are listed at the top |
| `assets/brand/` | The IndianPol logo |
| `assets/media/` | The 90-second story and its cover picture |

After changing anything in `_build/src/`, run `cd _build && npm install && npm run build`, then `python3 _build/build.py`.

## The demo form

- It posts to Formspree (`https://formspree.io/f/mbdeawgv`), then opens WhatsApp with the same details.
- The field names are `name`, `mobile`, `role`, `state`, `constituency` and `challenge`. `setup` is added when a visitor picks problems in "Custom solutions".
- To change the WhatsApp number, search for `918052902267` in `_build`.

## Good to know

- Phones without 3D support get a flat version of the map.
- Visitors who ask their device for less motion get still maps.
- The names, numbers and villages shown on the site are samples.
