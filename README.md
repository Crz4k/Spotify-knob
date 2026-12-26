# Spotify Knob
[Official Stream Dock Software](https://ajazz.key123.vip/win)
A Stream Dock plugin (made for the Ajazz AKP03E) that controls Spotify. Windows only. Spotify Premium is not needed.

There are two versions. **Install only one**, as both use the same plugin folder name.

| Version | Folder | What you get |
| --- | --- | --- |
| Without Spicetify | `volume-only` | Knob changes Spotify's level in the Windows volume mixer. The slider inside Spotify does not move. |
| With Spicetify | `spicetify` | Knob moves Spotify's own volume slider, plus play/pause, next, previous, shuffle, repeat and like keys, and a Now Playing key with album cover, title and artist. |

First download this repository: click **Code → Download ZIP**, then unzip it.

## Install without Spicetify

1. Quit Stream Dock app using Task manager.
2. Copy `volume-only\com.custom.spotifyknob.sdPlugin` to `%APPDATA%\HotSpot\StreamDock\plugins`.
3. Install [Node.js](https://nodejs.org/), open a terminal in the copied folder and run `npm install`.
4. Start Stream Dock and drag **Spotify Volume** onto a knob.
5. Play something in Spotify. Turn the knob to change the volume (10% per click), press it to mute or unmute.

## Install with Spicetify

You need [Spicetify](https://spicetify.app/) installed first.

1. Quit Stream Dock app using Task manager.
2. Copy `spicetify\com.custom.spotifyknob.sdPlugin` to `%APPDATA%\HotSpot\StreamDock\plugins`.
3. Install [Node.js](https://nodejs.org/), open a terminal in the copied folder and run `npm install`.
4. Copy `spotifyKnob.js` from the copied folder's `spicetify` folder to `%APPDATA%\spicetify\Extensions`.
5. Run `spicetify config extensions spotifyKnob.js`, then `spicetify apply`.
6. Set Spotify to 100% in the Windows volume mixer.
7. Start Stream Dock and drag the Spotify actions onto your knob and keys.
8. **Now Playing:** drag it onto a screen key and play a song. Press it to play or pause.

When updating, replace both the plugin folder and `spotifyKnob.js`, then run `spicetify apply`.
