# Darkside Pixel

A photography site by Upamanyu. Every photo has a clock time, so the page runs as one day: scroll from 5:08 am to midnight and the sky behind the photos changes with the light.

Plain HTML, CSS and JavaScript. No framework, no tracking, no external requests. It works on GitHub Pages as it is.

## Preview

```sh
python3 -m http.server 8000
```

## Add or change a photo

`index.html` is generated, so edit `tools/content.json` instead.

1. Put a JPG in `photos/`, for example `photos/hampi-river.jpg`. Git ignores that folder. Portrait 4:5 fits best; end the name in `-wide` for a panorama.
2. Add an entry in time order:
   ```json
   {"t": "17:40", "place": "Hampi, Karnataka", "text": "What happened.", "img": [["hampi-river", "Describe the photo for people who cannot see it"]]}
   ```
3. Build (Python 3.9+ and Pillow):
   ```sh
   python3 tools/build.py
   ```

The build makes web-sized copies in `img/` and strips the camera data, including any GPS location.

Row kinds in `content.json`: `solo` (with `side`), `duo`, `set` (several frames), `wide` (panorama) and `compare` (before and after).

## Licences

Photographs © Upamanyu, all rights reserved. Anybody and Literata are under the SIL Open Font License, included in `fonts/`.
