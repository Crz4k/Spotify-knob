// Spicetify extension: receives commands from the Stream Dock plugin on this PC.
(function spotifyKnob() {
  if (!window.Spicetify?.Player?.setVolume) return setTimeout(spotifyKnob, 500);
  const P = Spicetify.Player;
  let target = 0, lastTurn = 0, saved = 0;
  function setLevel(level) {
    target = Math.max(0, Math.min(1, level));
    lastTurn = Date.now();
    P.setVolume(target);
  }
  const commands = {
    playpause: () => P.togglePlay(),
    next: () => P.next(),
    previous: () => P.back(),
    shuffle: () => P.toggleShuffle(),
    repeat: () => P.toggleRepeat(),
    like: () => P.toggleHeart(),
    // Mute by setting the volume to 0 and remembering where it was.
    mute: () => {
      const now = Date.now() - lastTurn > 800 ? P.getVolume() : target;
      if (now > 0 && !P.getMute()) { saved = now; setLevel(0); }
      else { if (P.getMute()) P.setMute(false); setLevel(saved || 0.5); }
    },
    volume: delta => {
      if (P.getMute()) P.setMute(false);
      // keep our own value during fast turns, because Spotify reports it late
      let level = Date.now() - lastTurn > 800 ? P.getVolume() : target;
      if (level === 0 && saved > 0) level = saved; // turning unmutes
      saved = 0;
      setLevel(level + delta);
    },
  };
  (function connect() {
    const ws = new WebSocket('ws://127.0.0.1:8974');
    ws.onmessage = m => {
      const { command, value } = JSON.parse(m.data);
      console.log('[spotifyKnob]', command, value ?? '');
      if (Object.hasOwn(commands, command)) commands[command](value);
    };
    ws.onclose = () => setTimeout(connect, 3000);
  })();
})();
