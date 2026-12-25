# Spotify Knob

A Stream Dock plugin (made for the Ajazz AKP03E) that controls only Spotify's volume.

- Turn the knob: 10% per click (this also unmutes)
- Press the knob: mute or unmute

It changes Spotify's level in the Windows volume mixer, so the slider inside Spotify does not move. Spotify Premium is not needed. Windows only.

## Install

1. Quit Stream Dock app using Task manager.
2. Download this repository and copy `com.custom.spotifyknob.sdPlugin` to `%APPDATA%\HotSpot\StreamDock\plugins`.
3. Install [Node.js](https://nodejs.org/), open a terminal in the copied folder and run `npm install`.
4. Start Stream Dock and drag **Spotify Volume** onto a knob.
