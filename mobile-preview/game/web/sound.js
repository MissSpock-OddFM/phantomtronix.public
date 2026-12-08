/* Sound for the Conveyor Club. Every sound is synthesized here with Web Audio: no audio files.
   Starts on the first key press or click (browsers require a gesture). [M] mutes.
   window.SND: update(levels) once per frame, plus one-shot events (step, door, bus, honk, bell, groan, wail, ...). */
(function () {
  var S = { muted: false };
  try { S.muted = localStorage.getItem('ccv-mute') === '1'; } catch (e) { /* storage blocked */ }
  var ctx = null, comp, master, sfx, music, musicLP, echoIn, noise, an, anBuf, amb = {};
  var VOL = 0.8, musicOn = 0, musicSuppressed = false;

  // ---------- small helpers ----------
  function now() { return ctx.currentTime; }
  function G(v, to) { var g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function F(type, f, q, to) { var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; if (to) b.connect(to); return b; }
  function O(type, f, to) { var o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (to) o.connect(to); return o; }
  function N(loop) { var s = ctx.createBufferSource(); s.buffer = noise; s.loop = !!loop; return s; }
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function out(pan, vol, echo) {
    var g = G(vol), dest = sfx;
    if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)); p.connect(sfx); dest = p; }
    g.connect(dest); if (echo) g.connect(echoIn); return g;
  }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    var len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noise = b;
    comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
    master = G(S.muted ? 0 : VOL, comp);
    an = ctx.createAnalyser(); an.fftSize = 1024; master.connect(an); anBuf = new Float32Array(an.fftSize);
    sfx = G(0.9, master);
    // a shared echo for ghosts, drips, bells and the owl
    echoIn = G(1); var dl = ctx.createDelay(1.0); dl.delayTime.value = 0.28; var fb = G(0.38), ef = F('lowpass', 2200, 0.5);
    echoIn.connect(dl); dl.connect(ef); ef.connect(fb); fb.connect(dl); ef.connect(G(0.5, sfx));
    // music bus: the lowpass muffles it when you're outside the club
    music = G(0, master); musicLP = F('lowpass', 16000, 0.7, music);
    // ambience beds (always running, gains follow the level)
    var rs = N(true), rf = F('lowpass', 520, 0.5); amb.river = G(0, master); rs.connect(rf); rf.connect(amb.river);
    var rl = O('sine', 0.13), rlg = G(200); rl.connect(rlg); rlg.connect(rf.frequency); rl.start(); rs.start();
    var ws = N(true), wf = F('bandpass', 600, 1.4); amb.wind = G(0, master); ws.connect(wf); wf.connect(amb.wind);
    var wl = O('sine', 0.07), wlg = G(380); wl.connect(wlg); wlg.connect(wf.frequency); wl.start(); ws.start();
    var df = F('lowpass', 150, 1); amb.drone = G(0, master); df.connect(amb.drone);
    O('sawtooth', 55, df).start(); O('sawtooth', 55.6, df).start(); O('sine', 27.5, df).start();
    var ts = N(true), tf = F('lowpass', 220, 0.6); amb.traffic = G(0, master); ts.connect(tf); tf.connect(amb.traffic); ts.start();
    var enf = F('lowpass', 320, 2); amb.engine = G(0, master); enf.connect(amb.engine);
    amb.eo1 = O('sawtooth', 40, enf); amb.eo2 = O('square', 80, null); amb.eo2.connect(G(0.3, enf)); amb.eo1.start(); amb.eo2.start();
    var hf = F('lowpass', 240, 3); amb.hum = G(0, master); hf.connect(amb.hum); O('square', 60, hf).start();
    var cs = N(true), cf = F('bandpass', 900, 0.6); amb.crowd = G(0, master); cs.connect(cf); cf.connect(amb.crowd); cs.start();
    var rns = N(true), rhp = F('highpass', 1400, 0.4), rlp = F('lowpass', 7000, 0.3); amb.rain = G(0, master); rns.connect(rhp); rhp.connect(rlp); rlp.connect(amb.rain); rns.start();
    nextT = now() + 0.1; setInterval(schedule, 25);
    S.ready = true;
  }
  ['keydown', 'pointerdown'].forEach(function (ev) { addEventListener(ev, init, true); });

  // ---------- the club track: 120 BPM, four-bar loop ----------
  var BPM = 120, step = 0, nextT = 0;
  var BASS = [36, 0, 36, 0, 48, 0, 36, 36, 0, 36, 0, 46, 0, 43, 0, 41], TR = [0, 0, -4, -2];
  var CH = [[60, 63, 67], [60, 63, 67], [56, 60, 63], [58, 62, 65]];
  var LEAD = [72, 0, 75, 0, 79, 0, 77, 75, 0, 72, 0, 0, 70, 0, 72, 0];
  function schedule() {
    if (!ctx) return;
    while (nextT < now() + 0.15) { if (musicOn > 0.003) playStep(step, nextT); nextT += 60 / BPM / 4; step = (step + 1) % 128; }
  }
  function kick(t) { var o = O('sine', 150), g = G(0, musicLP); o.connect(g); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); env(g, t, 0.004, 0.9, 0.28); o.start(t); o.stop(t + 0.36); }
  function hat(t, open) { var s = N(false), f = F('highpass', 7000, 0.7), g = G(0, musicLP); s.connect(f); f.connect(g); env(g, t, 0.002, open ? 0.16 : 0.1, open ? 0.16 : 0.04); s.start(t, Math.random()); s.stop(t + 0.25); }
  function clap(t) { var s = N(false), f = F('bandpass', 1500, 0.8), g = G(0, musicLP); s.connect(f); f.connect(g); env(g, t, 0.003, 0.32, 0.16); s.start(t, Math.random()); s.stop(t + 0.25); }
  function bass(t, m) { var o = O('sawtooth', mtof(m)), f = F('lowpass', 600, 6), g = G(0, musicLP); o.connect(f); f.connect(g); f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(180, t + 0.18); env(g, t, 0.005, 0.3, 0.2); o.start(t); o.stop(t + 0.3); }
  function stab(t, notes) { notes.forEach(function (m) { var o = O('square', mtof(m)), f = F('lowpass', 1800, 1), g = G(0, musicLP); o.connect(f); f.connect(g); env(g, t, 0.005, 0.05, 0.25); o.start(t); o.stop(t + 0.35); }); }
  function lead(t, m) { var o = O('triangle', mtof(m)), g = G(0, musicLP); o.connect(g); env(g, t, 0.01, 0.07, 0.22); o.start(t); o.stop(t + 0.3); }
  function playStep(s, t) {
    var b = s % 16, bar = ((s / 16) | 0) % 4, phrase = (s / 64) | 0;
    if (b % 4 === 0) kick(t);
    if (b === 4 || b === 12) clap(t);
    if (b % 4 === 2) hat(t, true); else if (b % 2 === 1) hat(t, false);
    if (BASS[b]) bass(t, BASS[b] + TR[bar]);
    if (b === 6 || b === 14) stab(t, CH[bar]);
    if (phrase === 1 && LEAD[b]) lead(t, LEAD[b] + TR[bar]);
  }

  // ---------- per-frame levels ----------
  S.setMusicSuppressed = function (value) {
    musicSuppressed=!!value;
    if(musicSuppressed){musicOn=0;if(ctx&&music){music.gain.cancelScheduledValues(now());music.gain.setValueAtTime(0,now());}}
  };
  S.update = function (o) {
    if (!ctx) return;
    var t = now();
    musicOn = musicSuppressed ? 0 : (o.music || 0);
    music.gain.setTargetAtTime(musicOn, t, 0.3); musicLP.frequency.setTargetAtTime(o.lp || 16000, t, 0.3);
    ['river', 'wind', 'drone', 'traffic', 'hum', 'crowd', 'rain'].forEach(function (n) { amb[n].gain.setTargetAtTime(o[n] || 0, t, 0.6); });
    amb.engine.gain.setTargetAtTime(o.engine || 0, t, 0.15);
    var ep = 30 + (o.engineSpeed || 0) * 6; amb.eo1.frequency.setTargetAtTime(ep, t, 0.2); amb.eo2.frequency.setTargetAtTime(ep * 2.01, t, 0.2);
    if (o.drips && Math.random() < o.drips) S.drip();
    if (o.horns && Math.random() < o.horns) S.honk(Math.random() * 2 - 1, 0.07);
    if (o.owl && Math.random() < o.owl) S.owl();
    if (o.chirps && Math.random() < o.chirps) S.chirp();
  };

  // ---------- one-shot sounds ----------
  S.step = function (kind) {
    if (!ctx) return;
    var t = now(), s = N(false), fr = { club: 320, metal: 2200, grass: 700, street: 1250 }[kind] || 1200;
    var f = F(kind === 'grass' ? 'lowpass' : 'bandpass', fr * (0.9 + Math.random() * 0.2), 1.3), g = out(0, 0);
    s.connect(f); f.connect(g); env(g, t, 0.003, kind === 'grass' ? 0.05 : 0.09, kind === 'metal' ? 0.05 : 0.07); s.start(t, Math.random()); s.stop(t + 0.15);
    if (kind === 'metal') { var o = O('square', 1900 + Math.random() * 300), g2 = out(0, 0); o.connect(g2); env(g2, t, 0.001, 0.015, 0.03); o.start(t); o.stop(t + 0.05); }
  };
  S.door = function () {
    if (!ctx) return;
    var t = now(), s = N(false), f = F('bandpass', 250, 1.5), g = out(0, 0);
    s.connect(f); f.connect(g); f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.35); env(g, t, 0.05, 0.22, 0.35); s.start(t); s.stop(t + 0.5);
    var o = O('sine', 90), g2 = out(0, 0); o.connect(g2); o.frequency.setValueAtTime(90, t + 0.3); o.frequency.exponentialRampToValueAtTime(40, t + 0.5); env(g2, t + 0.3, 0.005, 0.4, 0.25); o.start(t + 0.3); o.stop(t + 0.6);
  };
  S.bus = function () {
    if (!ctx) return;
    var t = now(), o = O('sawtooth', 48), f = F('lowpass', 220, 2), g = out(0, 0);
    o.connect(f); f.connect(g); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(40, t + 1.1); env(g, t, 0.1, 0.3, 1.0); o.start(t); o.stop(t + 1.3);
    var s = N(false), hp = F('highpass', 2600, 0.7), g2 = out(0, 0); s.connect(hp); hp.connect(g2); env(g2, t + 0.9, 0.02, 0.25, 0.7); s.start(t + 0.9); s.stop(t + 1.8);
  };
  // S21: short, crunchy arcade thud on an actual pedestrian/car impact.
  // Both layers are synthesized locally; no extra sound files or fetches.
  S.impact = function (pan, vol) {
    if (!ctx) return; // first player gesture initializes the existing sound engine
    var t=now(), v=Math.max(0.1,Math.min(0.8,Number(vol)||0.48));
    var hit=out(pan,0), low=F('lowpass',540,1.1,hit), thud=O('triangle',150,low);
    thud.frequency.setValueAtTime(150,t);
    thud.frequency.exponentialRampToValueAtTime(54,t+0.20);
    env(hit,t,0.003,v*0.85,0.24);thud.start(t);thud.stop(t+0.27);
    var crack=N(false), cf=F('bandpass',1200,0.8),cg=out(pan,0);
    crack.connect(cf);cf.connect(cg);env(cg,t,0.002,v*0.34,0.10);
    crack.start(t);crack.stop(t+0.14);
  };
  S.honk = function (pan, vol) {
    if (!ctx) return;
    var t = now(); vol = vol || 0.4;
    [0, 0.32].forEach(function (dt) {
      var f = F('lowpass', 2200, 1), g = out(pan, 0); f.connect(g);
      [392, 494].forEach(function (hz) { var o = O('square', hz, f); o.start(t + dt); o.stop(t + dt + 0.26); });
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(vol * 0.5, t + dt + 0.01); g.gain.setValueAtTime(vol * 0.5, t + dt + 0.2); g.gain.linearRampToValueAtTime(0, t + dt + 0.25);
    });
  };
  S.bell = function () {
    if (!ctx) return;
    var t = now();
    [[1, 0.5], [2.0, 0.3], [2.76, 0.22], [5.4, 0.12], [8.9, 0.06]].forEach(function (p) { var o = O('sine', 196 * p[0]), g = out(0, 0, true); o.connect(g); env(g, t, 0.004, p[1], 3.8 / Math.sqrt(p[0])); o.start(t); o.stop(t + 4.2); });
    var s = N(false), f = F('bandpass', 3000, 2), g2 = out(0, 0); s.connect(f); f.connect(g2); env(g2, t, 0.001, 0.2, 0.05); s.start(t); s.stop(t + 0.1);
  };
  S.gate = function () {
    if (!ctx) return;
    var t = now(), o = O('sawtooth', 120), f = F('bandpass', 900, 3.5), g = out(0, 0, true);
    o.connect(f); f.connect(g);
    for (var k = 0; k < 8; k++) o.frequency.setValueAtTime(110 + Math.random() * 160, t + k * 0.1);
    env(g, t, 0.05, 0.7, 0.85); o.start(t); o.stop(t + 1.0);
    var c = O('square', 900), g2 = out(0, 0); c.connect(g2); env(g2, t + 0.95, 0.001, 0.12, 0.04); c.start(t + 0.95); c.stop(t + 1.05);
  };
  S.groan = function (pan, vol) {
    if (!ctx) return;
    var t = now(), dur = 1.0 + Math.random() * 0.5, base = 70 + Math.random() * 25;
    var o = O('sawtooth', base), lfo = O('sine', 4 + Math.random() * 3), lg = G(7), f = F('lowpass', 520, 3), fm = F('bandpass', 380, 2), g = out(pan, 0);
    lfo.connect(lg); lg.connect(o.frequency); o.connect(f); f.connect(fm); fm.connect(g);
    o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 0.72, t + dur);
    env(g, t, 0.15, vol * 1.5, dur); o.start(t); lfo.start(t); o.stop(t + dur + 0.3); lfo.stop(t + dur + 0.3);
  };
  S.wail = function (pan, vol, shriek) {
    if (!ctx) return;
    var t = now(), dur = shriek ? 0.7 : 1.6, f0 = shriek ? 900 : 480 + Math.random() * 80;
    var o = O('sine', f0), o2 = O('sine', f0 * 1.5), lfo = O('sine', 6.5), lg = G(shriek ? 40 : 16), g = out(pan, 0, true), g2 = G(0.25, g);
    lfo.connect(lg); lg.connect(o.frequency); o.connect(g); o2.connect(g2);
    o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (shriek ? 1.6 : 1.55), t + dur * 0.35); o.frequency.linearRampToValueAtTime(f0 * (shriek ? 0.6 : 0.78), t + dur);
    o2.frequency.setValueAtTime(f0 * 1.5, t); o2.frequency.linearRampToValueAtTime(f0 * 2.2, t + dur * 0.4); o2.frequency.linearRampToValueAtTime(f0 * 1.1, t + dur);
    env(g, t, shriek ? 0.04 : 0.3, vol * 0.5, dur); [o, o2, lfo].forEach(function (n) { n.start(t); n.stop(t + dur + 0.4); });
  };
  S.caught = function () {
    if (!ctx) return;
    var t = now(), f = F('lowpass', 3000, 2), g = out(0, 0); f.connect(g);
    f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(200, t + 1.2);
    [330, 262, 196].forEach(function (hz) { var o = O('sawtooth', hz, f); o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz / 2, t + 1.1); o.start(t); o.stop(t + 1.3); });
    env(g, t, 0.01, 0.35, 1.15);
    var s = N(false), g2 = out(0, 0); s.connect(g2); env(g2, t, 0.002, 0.3, 0.2); s.start(t); s.stop(t + 0.3);
  };
  S.pickup = function () {
    if (!ctx) return;
    var t = now(); [523, 659, 784, 1047].forEach(function (hz, i) { var o = O('square', hz), g = out(0, 0, true); o.connect(g); env(g, t + i * 0.07, 0.004, 0.12, 0.12); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.2); });
  };
  // A mechanical telephone ringer: alternating metal bells struck by a fast clapper.
  // Cached local synthesis; routed through the existing effects/mute bus.
  var dinerBellBuffer=null;
  function makeDinerBell(rate) {
    var length=Math.ceil(rate*.46),data=new Float32Array(length),peak=0;
    for(var i=0;i<length;i++){
      var time=i/rate,v=0;
      for(var j=0;j<10;j++){
        var dt=time-j*.043;if(dt<0||dt>.19)continue;
        var f=j%2?1080:860,attack=Math.min(1,dt/.0018);
        v+=attack*(Math.sin(2*Math.PI*f*dt)*Math.exp(-dt*47)+.47*Math.sin(2*Math.PI*f*1.52*dt)*Math.exp(-dt*68)+.23*Math.sin(2*Math.PI*f*2.38*dt)*Math.exp(-dt*102)+.12*Math.sin(2*Math.PI*f*3.13*dt)*Math.exp(-dt*145));
      }
      data[i]=v*Math.min(1,Math.max(0,(.46-time)/.016));peak=Math.max(peak,Math.abs(data[i]));
    }
    if(peak)for(var k=0;k<length;k++)data[k]*=.78/peak;
    return data;
  }
  S.dinerPhone = function (duration) {
    if(!ctx||ctx.state!=='running')return;
    if(!dinerBellBuffer){var pcm=makeDinerBell(ctx.sampleRate);dinerBellBuffer=ctx.createBuffer(1,pcm.length,ctx.sampleRate);dinerBellBuffer.getChannelData(0).set(pcm);}
    var t=now(),d=Math.max(.015,Math.min(.46,Number.isFinite(duration)?duration:.46)),source=ctx.createBufferSource(),g=out(0,0,false),ended=false;
    source.buffer=dinerBellBuffer;source.connect(g);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.54,t+.004);g.gain.setValueAtTime(.54,t+Math.max(.004,d-.012));g.gain.linearRampToValueAtTime(0,t+d);
    source.onended=function(){ended=true;source.disconnect();g.disconnect();};source.start(t);source.stop(t+d);
    return function(){if(ended)return;ended=true;var stop=now();g.gain.cancelScheduledValues(stop);g.gain.setValueAtTime(Math.max(.0001,g.gain.value),stop);g.gain.linearRampToValueAtTime(0,stop+.008);try{source.stop(stop+.009);}catch(e){}};
  };
  S.dinerDing = function () {
    if (!ctx) return;
    var t=now();[1047,2094,2810].forEach(function(hz,i){var o=O('sine',hz),g=out(0,0,false);o.connect(g);env(g,t,.003,.20/(i+1),.6/(i+1));o.start(t);o.stop(t+.75);});
  };
  S.click = function () {
    if (!ctx) return;
    var t = now(), o = O('sine', 1200), g = out(0, 0); o.connect(g); env(g, t, 0.002, 0.2, 0.04); o.start(t); o.stop(t + 0.08);
  };
  S.change = function () {
    if (!ctx) return;
    var t = now();
    for (var i = 0; i < 10; i++) { var o = O('sine', 440 * Math.pow(2, i / 4)), g = out((i % 2 ? 0.4 : -0.4), 0, true); o.connect(g); env(g, t + i * 0.05, 0.003, 0.1, 0.18); o.start(t + i * 0.05); o.stop(t + i * 0.05 + 0.25); }
    var s = N(false), f = F('bandpass', 400, 1), g2 = out(0, 0); s.connect(f); f.connect(g2); f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(5000, t + 0.5); env(g2, t, 0.1, 0.15, 0.4); s.start(t); s.stop(t + 0.6);
  };
  S.drip = function () {
    if (!ctx) return;
    var t = now(), o = O('sine', 1500 + Math.random() * 600), g = out(Math.random() * 2 - 1, 0, true);
    o.connect(g); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.exponentialRampToValueAtTime(500, t + 0.08); env(g, t, 0.002, 0.08, 0.08); o.start(t); o.stop(t + 0.15);
  };
  S.owl = function () {
    if (!ctx) return;
    var t = now(), pan = Math.random() * 2 - 1;
    [0, 0.42].forEach(function (dt, i) { var o = O('sine', i ? 330 : 380), f = F('lowpass', 900, 1), g = out(pan, 0, true); o.connect(f); f.connect(g); o.frequency.setValueAtTime(i ? 330 : 380, t + dt); o.frequency.linearRampToValueAtTime(i ? 290 : 350, t + dt + 0.3); env(g, t + dt, 0.06, 0.07, 0.3); o.start(t + dt); o.stop(t + dt + 0.45); });
  };

  S.whistle = function () {
    if (!ctx) return;
    var t = now();
    [0, 0.34].forEach(function (dt) { var o = O('sine', 2900), l = O('sine', 28), lg = G(260), g = out(0, 0); l.connect(lg); lg.connect(o.frequency); o.connect(g); env(g, t + dt, 0.01, 0.16, dt ? 0.45 : 0.22); o.start(t + dt); l.start(t + dt); o.stop(t + dt + 0.5); l.stop(t + dt + 0.5); });
  };
  S.chirp = function () {
    if (!ctx) return;
    var t = now(), pan = Math.random() * 2 - 1, n = 2 + ((Math.random() * 3) | 0), f0 = 2600 + Math.random() * 1400;
    for (var i = 0; i < n; i++) { var o = O('sine', f0), g = out(pan, 0, true), st = t + i * 0.11; o.connect(g); o.frequency.setValueAtTime(f0, st); o.frequency.exponentialRampToValueAtTime(f0 * 1.35, st + 0.06); env(g, st, 0.005, 0.035, 0.07); o.start(st); o.stop(st + 0.1); }
  };
  S.thunder = function () {
    if (!ctx) return;
    var t = now(), s = N(false), f = F('lowpass', 420, 0.7), g = out(Math.random() * 1.2 - 0.6, 0);
    s.connect(f); f.connect(g); f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(140, t + 2.8);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.06); g.gain.exponentialRampToValueAtTime(0.35, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
    s.start(t); s.stop(t + 3.7);
  };
  S.horn = function () {
    if (!ctx) return;
    var t = now(), f = F('lowpass', 520, 1.2), g = out(0, 0, true); f.connect(g);
    [98, 147].forEach(function (hz) { var o = O('sawtooth', hz, f); o.start(t); o.stop(t + 1.6); });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28, t + 0.12); g.gain.setValueAtTime(0.28, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 1.55);
  };
  // ---------- controls ----------
  S.toggle = function () {
    S.muted = !S.muted;
    try { localStorage.setItem('ccv-mute', S.muted ? '1' : '0'); } catch (e) { }
    if (master) master.gain.setTargetAtTime(S.muted ? 0 : VOL, now(), 0.05);
    return !S.muted;
  };
  S.state = function () { return ctx ? ctx.state : 'none'; };
  S.level = function () { if (!an) return 0; an.getFloatTimeDomainData(anBuf); var s = 0; for (var i = 0; i < anBuf.length; i++) s += anBuf[i] * anBuf[i]; return Math.sqrt(s / anBuf.length); };
  window.SND = S;
})();
