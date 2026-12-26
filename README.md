# IUK-Player 1.0.0
Music player with a detachable 16-band analyser, 16-band equalizer with presets, echo, fading, themes, skins, playlists and YouTube audio.

## Author
**Iqbal Uddin Khan**, Assistant Professor, DIT, FEST, HU
Email: iqbalsound@yahoo.com · [LinkedIn](https://www.linkedin.com/in/iqbaluddinkhan/) · [GitHub](https://github.com/iqbalsound)

## Install (from Releases)
    sudo apt install ./IUK-Player-1.0.0-amd64.deb
    sudo dnf install ./IUK-Player-1.0.0-x86_64.rpm
Windows: run the `.msi` (unsigned, so SmartScreen may warn). YouTube on Linux needs Python 3.11 or newer.

## Develop
Needs Node 22.12+ and Python 3.11+.

    npm ci && npm test && npm start

If the sandbox error appears:

    sudo chown root:root node_modules/electron/dist/chrome-sandbox && sudo chmod 4755 node_modules/electron/dist/chrome-sandbox

## Release
    git push -u origin main
    git tag v1.0.0 && git push origin v1.0.0

## Shortcuts
Space play/pause, S stop, N next, P previous, arrows seek/volume, M mute, E echo, F fade, O open, A add playlist,
W save playlist, Delete remove, L link box, D detach analyser, B floating bar, I minimise, X maximise, H tray,
T theme, K skin, C bar colour, Q preset, Ctrl+Q quit.

## Playlists
M3U, M3U8, PLS, XSPF, ASX, WAX, WVX, WPL, ZPL, SMIL, B4S, CUE, JSON.

## License
MIT, see LICENSE and THIRD_PARTY_NOTICES.md. Download YouTube audio only where you have permission.
