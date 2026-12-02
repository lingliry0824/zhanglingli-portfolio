'use strict';

// Tool contact uses a filtered noise loop. Movement renews a short envelope,
// so holding a tool still naturally falls quiet even without a pointer-up.
const salonSound = (() => {
  let context, master, noise, contact;
  const notes=new Set();
  const timbres = {
    file:  {low: 780, high: 5200, grain: 47, volume: .28},
    brush: {low: 1900, high: 8300, grain: 9, volume: .16},
    buff:  {low: 125, high: 1150, grain: 22, volume: .31},
    coat:  {low: 370, high: 2150, grain: 6, volume: .17},
    water: {low: 270, high: 3300, grain: 4, volume: .21},
    lotion:{low: 130, high: 1630, grain: 13, volume: .20}
  };
  function ready() {
    if (!state.sound || document.hidden) return false;
    try {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)();
        master = context.createGain();
        master.gain.value = .7;
        master.connect(context.destination);
        noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      master.gain.value=.7;
      if (context.state === 'suspended' || context.state === 'interrupted') context.resume().catch(() => {});
      return true;
    } catch { return false; }
  }
  function note(pitch, delay, duration, level, type = 'sine', endPitch = pitch) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const start = context.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(pitch, start);
    oscillator.frequency.exponentialRampToValueAtTime(endPitch, start + duration);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.exponentialRampToValueAtTime(level, start + .009);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(envelope).connect(master);
    notes.add(oscillator);
    oscillator.onended = () => { notes.delete(oscillator); oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(start);
    oscillator.stop(start + duration + .01);
  }
  function cue(kind) {
    if (!ready()) return;
    if (kind === 'pick') note(380, 0, .085, .085, 'triangle', 220);
    if (kind === 'uncap') { note(270, 0, .07, .14, 'triangle', 110); note(860, .055, .09, .052, 'sine', 470); }
    if (kind === 'place') { note(1220, 0, .14, .11); note(1820, .022, .21, .055); }
    if (kind === 'done') { note(660, 0, .13, .075); note(880, .075, .24, .085); }
    if (kind === 'stage') [523, 659, 784].forEach((f, i) => note(f, i * .075, .22, .09));
    if (kind === 'coins') [1046, 1397, 1175, 1760].forEach((f, i) => {
      note(f, i * .069, .21, .09); note(f * 1.5, i * .069 + .012, .12, .029);
    });
  }
  function lift() {
    if (!contact) return;
    const {source, pulse, gain, nodes} = contact;
    const t = context.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(.0001, t, .01);
    source.onended = () => nodes.forEach(node => node.disconnect());
    source.stop(t + .05);
    pulse.stop(t + .05);
    contact = null;
  }
  function rub(kind, speed) {
    if (!ready()) return;
    const settings = timbres[kind];
    if (!settings) return;
    if (!contact || contact.kind !== kind) {
      lift();
      const source = context.createBufferSource(), low = context.createBiquadFilter(), high = context.createBiquadFilter();
      const grain = context.createGain(), pulse = context.createOscillator(), depth = context.createGain(), gain = context.createGain();
      source.buffer = noise; source.loop = true;
      low.type = 'highpass'; low.frequency.value = settings.low;
      high.type = 'lowpass'; high.Q.value = .5;
      pulse.type = kind === 'file' ? 'sawtooth' : 'sine';
      grain.gain.value = .7; depth.gain.value = .3; gain.gain.value = .0001;
      pulse.connect(depth).connect(grain.gain);
      source.connect(low).connect(high).connect(grain).connect(gain).connect(master);
      source.start(0, Math.random() * .5); pulse.start();
      contact = {kind, source, pulse, high, gain, nodes: [source, low, high, grain, pulse, depth, gain]};
    }
    const t = context.currentTime, strength = Math.min(1, Math.max(.15, speed));
    contact.high.frequency.setTargetAtTime(settings.high * (.6 + .4 * strength), t, .02);
    contact.pulse.frequency.setTargetAtTime(settings.grain * (.65 + strength), t, .02);
    contact.gain.gain.cancelScheduledValues(t);
    contact.gain.gain.setTargetAtTime(settings.volume * (.35 + .65 * strength), t, .012);
    contact.gain.gain.setTargetAtTime(.0001, t + .085, .027);
  }
  function quiet() {
    lift();
    if(master)master.gain.value=0;
    for(const oscillator of notes)oscillator.stop();
    if (context && context.state === 'running') context.suspend().catch(() => {});
  }
  return {cue, rub, lift, quiet};
})();
