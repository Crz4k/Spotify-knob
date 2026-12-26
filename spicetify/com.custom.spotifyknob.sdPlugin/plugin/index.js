const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const WebSocket = require('ws');

const LOG = path.join(__dirname, 'log.txt');
fs.writeFileSync(LOG, '');
const log = text => fs.appendFileSync(LOG, new Date().toISOString() + ' ' + text + '\n');
let lastPress = 0;

const arg = name => process.argv[process.argv.indexOf(name) + 1];
const STEP = 0.10; // 10% per click of the knob

// One PowerShell helper stays open, so turning the knob has no start-up delay.
// Only one command is in flight. Turns that arrive meanwhile are added together,
// so nothing queues up and the volume stops when the knob stops.
let helper, busy = false, pending = 0, mutePending = false;
function flush() {
  if (busy) return;
  let line;
  if (mutePending) { line = 'mute'; mutePending = false; }
  else if (pending) { line = 'change ' + Math.max(-1, Math.min(1, pending)).toFixed(2); pending = 0; }
  else return;
  if (!helper) start();
  busy = true;
  helper.stdin.write(line + '\n');
}
function start() {
  helper = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
    path.join(__dirname, 'volume.ps1')], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  helper.stdout.on('data', d => { log('helper: ' + String(d).trim()); busy = false; flush(); });
  helper.stderr.on('data', d => log('helper error: ' + String(d).trim()));
  const gone = () => { helper = null; busy = false; };
  helper.on('error', gone);
  helper.on('exit', gone);
  helper.stdin.on('error', gone);
}

// The Spicetify extension connects here. Only the Spotify app's own page is accepted.
let spotify = null;
const nowKeys = new Set(); // Now Playing keys currently on screen
let cover = null;
function paint(context) {
  if (cover) ws.send(JSON.stringify({ event: 'setImage', context, payload: { image: cover, target: 0 } }));
}
const server = new WebSocket.Server({ host: '127.0.0.1', port: 8974,
  verifyClient: ({ origin }) => origin === 'https://xpui.app.spotify.com' });
server.on('error', e => log('server error: ' + e.message));
server.on('connection', client => {
  spotify = client;
  log('Spicetify connected');
  client.on('message', data => {
    try {
      const { image, info } = JSON.parse(data);
      if (info) log('extension: ' + info);
      if (typeof image !== 'string' || !image.startsWith('data:image/')) return;
      cover = image;
      log('cover received, ' + image.length + ' characters, Now Playing keys: ' + nowKeys.size);
      nowKeys.forEach(paint);
    } catch (e) { log('bad message: ' + e.message); }
  });
  client.on('close', () => { if (spotify === client) spotify = null; });
});
function tell(command, value) {
  if (!spotify || spotify.readyState !== WebSocket.OPEN) return false;
  spotify.send(JSON.stringify({ command, value }));
  return true;
}

const ws = new WebSocket('ws://127.0.0.1:' + arg('-port'));
ws.on('open', () => {
  ws.send(JSON.stringify({ event: arg('-registerEvent'), uuid: arg('-pluginUUID') }));
  start(); // warm up the helper
});
ws.on('message', data => {
  const msg = JSON.parse(data);
  if ((msg.action || '').endsWith('.nowplaying')) {
    if (msg.event === 'willAppear') { nowKeys.add(msg.context); paint(msg.context); }
    if (msg.event === 'willDisappear') nowKeys.delete(msg.context);
  }
  log('received ' + msg.event + ' ' + (msg.action || '') + ' ' + JSON.stringify(msg.payload || {}));
  // one step per message, whatever size of tick the knob reports
  if (msg.event === 'dialRotate' && msg.payload.ticks) {
    const delta = Math.sign(msg.payload.ticks) * STEP;
    // without Spicetify, fall back to the Windows mixer
    if (!tell('volume', delta)) { pending += delta; flush(); }
  }
  const button = (msg.action || '').split('.').pop();
  if (msg.event === 'keyDown' && button !== 'volume') {
    if (!tell(button)) ws.send(JSON.stringify({ event: 'showAlert', context: msg.context }));
    return;
  }
  // software versions differ in which press event they send
  if (['dialDown', 'dialPress', 'keyDown'].includes(msg.event) && msg.payload.pressed !== false && Date.now() - lastPress > 300) {
    lastPress = Date.now();
    if (!tell('mute')) { mutePending = true; flush(); }
  }
});
ws.on('close', () => process.exit(0));
