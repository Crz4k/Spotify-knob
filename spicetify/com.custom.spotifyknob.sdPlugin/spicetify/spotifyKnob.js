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
    nowplaying: () => P.togglePlay(),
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
  // Draws cover and title for the Now Playing key.
  let socket, sent = '';
  // Spotify versions keep the current song in different places.
  function currentTrack() {
    const item = P.data?.item || P.data?.track || Spicetify.Queue?.track?.contextTrack;
    if (item?.metadata?.title || item?.name) return item;
    const media = navigator.mediaSession?.metadata;
    if (media?.title) {
      const art = media.artwork?.[media.artwork.length - 1]?.src;
      return { uri: media.title + media.artist, metadata: { title: media.title, artist_name: media.artist, image_url: art } };
    }
    return null;
  }
  async function showTrack() {
    const item = currentTrack();
    if (socket?.readyState !== WebSocket.OPEN) return;
    if (!item) throw new Error('Spotify gave no track data');
    const meta = item.metadata || {};
    const title = meta.title || item.name || '';
    const artist = meta.artist_name || '';
    const paused = P.isPlaying ? !P.isPlaying() : navigator.mediaSession?.playbackState === 'paused';
    const key = item.uri + paused;
    if (key === sent) return;
    sent = key;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 144;
    const c = canvas.getContext('2d');
    c.fillStyle = '#121212';
    c.fillRect(0, 0, 144, 144);
    const source = meta.image_xlarge_url || meta.image_url;
    if (source) {
      try {
        const art = new Image();
        art.crossOrigin = 'anonymous';
        art.src = source.replace('spotify:image:', 'https://i.scdn.co/image/');
        await art.decode();
        c.drawImage(art, 0, 0, 144, 144);
      } catch (e) { console.log('[spotifyKnob] no cover', e); }
    }
    if (sent !== key) return; // the song changed while the cover was loading
    c.fillStyle = 'rgba(0,0,0,0.7)';
    c.fillRect(0, 96, 144, 48);
    c.textAlign = 'center';
    const line = (text, y, font, colour) => {
      c.font = font;
      c.fillStyle = colour;
      if (c.measureText(text).width > 136) {
        while (text && c.measureText(text + '…').width > 136) text = text.slice(0, -1);
        text += '…';
      }
      c.fillText(text, 72, y);
    };
    line(title, 117, 'bold 18px sans-serif', '#fff');
    line(artist, 137, '15px sans-serif', '#bbb');
    if (paused) {
      c.fillStyle = 'rgba(0,0,0,0.6)';
      c.fillRect(48, 24, 48, 52);
      c.fillStyle = '#fff';
      c.fillRect(58, 34, 10, 32);
      c.fillRect(76, 34, 10, 32);
    }
    socket.send(JSON.stringify({ image: canvas.toDataURL('image/png') }));
  }
  function report(info) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ info }));
  }
  let lastProblem = '';
  setInterval(() => showTrack().catch(e => {
    if (String(e) !== lastProblem) report('cover failed: ' + (lastProblem = String(e)));
  }), 1000);

  (function connect() {
    const ws = socket = new WebSocket('ws://127.0.0.1:8974');
    ws.onopen = () => { sent = ''; report('version 2.2 running'); };
    ws.onmessage = m => {
      const { command, value } = JSON.parse(m.data);
      console.log('[spotifyKnob]', command, value ?? '');
      if (Object.hasOwn(commands, command)) commands[command](value);
    };
    ws.onclose = () => setTimeout(connect, 3000);
  })();
})();
