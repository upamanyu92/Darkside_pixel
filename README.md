# Darkside Pixel

Upamanyu's photographs from across India, laid out as one long railway line. Every place is a station board in Hindi, English and the local script.

Live: https://upamanyu92.github.io/Darkside_pixel/

Every photo carries a train ticket with a short imagined story. Visitors punch the tickets, a finished station gets a green signal, and a button reads the story out like a station announcement. A switch hides the stories and leaves only the photos. Punched tickets and that choice are remembered only in the visitor's own browser.

Plain HTML, CSS and JavaScript. No framework, no tracking, no external requests.

## Preview

```sh
python3 -m http.server 8000
```

## Add a photo or a station

`index.html` is generated, so edit `tools/stations.py` instead.

1. Put a JPG in `photos/`, for example `photos/hampi-river.jpg`. Git ignores that folder. Portraits of 27:32 (1080 × 1275) line up best; end the name in `-wide` for a panorama of about 1.7:1.
2. Add it to a station in `tools/stations.py`: file name, time, and a description for people who cannot see it. Give it a title and a short story in `tools/stories.py`. A new station also needs its name in the local script.
3. Build (Python 3.9+ and Pillow):
   ```sh
   python3 tools/build.py
   ```

The build makes web-sized copies in `img/` and strips the camera data, including any GPS location.

## Licences

Photographs © Upamanyu, all rights reserved. Mukta, Noto Sans and Doto are under the SIL Open Font License, included in `fonts/`.
