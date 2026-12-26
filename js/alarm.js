// Alarme do fim do tempo, tocado pelo próprio navegador (sem arquivo de som).
const NOTES = [1046.5, 1318.5, 1568, 2093]; // dó, mi, sol, dó
const VIBRATION = Array.from({ length: 8 }, () => [350, 150, 350, 900]).flat();
export const LENGTH = 18; // segundos tocando, se ninguém tocar na tela
let ac = null, bus = null, startsAt = 0, live = false, timer = 0;

// Uma volta a cada 1,5 s: quatro sininhos subindo, duas vezes.
export function compose(ctx, out, at, length = LENGTH) {
  for (let t = 0; t < length; t += 1.5) {
    for (const gap of [0, 0.45]) NOTES.forEach((f, i) => {
      const start = at + t + gap + i * 0.09;
      const osc = ctx.createOscillator(), env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(0.75, start + 0.008);
      env.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(env).connect(out);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }
}

// No iPhone, "playback" deixa o alarme soar mesmo com a chave do silencioso ligada.
const session = (type) => { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* sem suporte */ } };

// O navegador só libera som depois de um toque: chamar de dentro de um.
export function unlock() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  ac ||= new Ctx();
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export const ready = () => ac?.state === 'running';
export const ringing = () => !!bus && (live || (ac.currentTime >= startsAt && ac.currentTime < startsAt + LENGTH));

export function stop() {
  clearTimeout(timer);
  if (bus) { navigator.vibrate?.(0); session('auto'); }
  bus?.disconnect();
  bus = null;
  live = false;
}

function schedule(delay) {
  stop();
  bus = ac.createGain();
  bus.connect(ac.destination);
  startsAt = ac.currentTime + delay;
  compose(ac, bus, startsAt);
}

// Deixa o alarme já marcado no relógio do som, que anda mesmo com o app atrasado.
export function arm(delay) {
  if (!ac || live) return;
  if (bus && Math.abs(startsAt - ac.currentTime - delay) < 1) return;
  schedule(delay);
}
export function disarm() {
  if (bus && !live && ac.currentTime < startsAt) stop();
}

export function ring() {
  unlock();
  if (!ac) return;
  // Se o relógio do som já chegou lá, o alarme marcado está tocando (ou já tocou).
  if (!bus || ac.currentTime < startsAt - 1) schedule(0.05);
  live = true;
  session('playback');
  navigator.vibrate?.(VIBRATION);
  clearTimeout(timer);
  timer = setTimeout(stop, LENGTH * 1000);
}

// Uma volta só, para a pessoa ouvir como é.
export function preview() {
  unlock();
  if (!ac) return;
  const out = ac.createGain();
  out.connect(ac.destination);
  session('playback');
  compose(ac, out, ac.currentTime + 0.05, 1.5);
  setTimeout(() => { out.disconnect(); if (!live) session('auto'); }, 1600);
}
