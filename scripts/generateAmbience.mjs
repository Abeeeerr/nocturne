// Generates public/audio/night.wav — a ~60s seamless night-ambience loop.
// Original procedural audio (CC0): brown-noise wind, a soft low drone,
// and sparse cricket chirps. Run: node scripts/generateAmbience.mjs
import { writeFileSync, mkdirSync } from 'node:fs';

const SR = 16000;
const DUR = 60;
const N = SR * DUR;
const samples = new Float32Array(N);

// Brown noise wind with slow amplitude swell
let brown = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  brown += (Math.random() * 2 - 1) * 0.02;
  brown *= 0.995;
  const swell = 0.6 + 0.4 * Math.sin((2 * Math.PI * t) / 20) * Math.sin((2 * Math.PI * t) / 13);
  samples[i] += brown * 0.9 * swell;
}

// Soft drone: two detuned low sines
for (let i = 0; i < N; i++) {
  const t = i / SR;
  samples[i] += 0.05 * Math.sin(2 * Math.PI * 55 * t) + 0.035 * Math.sin(2 * Math.PI * 55.7 * t);
}

// Sparse cricket chirps: short 4.2kHz pulse trains at random times
let seedState = 12345;
const rand = () => {
  seedState = (seedState * 1664525 + 1013904223) >>> 0;
  return seedState / 4294967296;
};
for (let c = 0; c < 90; c++) {
  const start = Math.floor(rand() * (N - SR));
  const pulses = 3 + Math.floor(rand() * 4);
  for (let p = 0; p < pulses; p++) {
    const pStart = start + Math.floor(p * SR * 0.045);
    const pLen = Math.floor(SR * 0.025);
    for (let j = 0; j < pLen && pStart + j < N; j++) {
      const env = Math.sin((Math.PI * j) / pLen) ** 2;
      samples[pStart + j] += 0.02 * env * Math.sin(2 * Math.PI * 4200 * (j / SR));
    }
  }
}

// Seamless loop: crossfade last 2s into first 2s
const fadeN = SR * 2;
for (let i = 0; i < fadeN; i++) {
  const k = i / fadeN;
  samples[N - fadeN + i] = samples[N - fadeN + i] * (1 - k) + samples[i] * k;
}

// Normalize to -6 dBFS-ish
let peak = 0;
for (const s of samples) peak = Math.max(peak, Math.abs(s));
const norm = 0.5 / peak;

// 16-bit mono WAV
const data = Buffer.alloc(44 + N * 2);
data.write('RIFF', 0);
data.writeUInt32LE(36 + N * 2, 4);
data.write('WAVE', 8);
data.write('fmt ', 12);
data.writeUInt32LE(16, 16);
data.writeUInt16LE(1, 20);
data.writeUInt16LE(1, 22);
data.writeUInt32LE(SR, 24);
data.writeUInt32LE(SR * 2, 28);
data.writeUInt16LE(2, 32);
data.writeUInt16LE(16, 34);
data.write('data', 36);
data.writeUInt32LE(N * 2, 40);
for (let i = 0; i < N; i++) {
  data.writeInt16LE(Math.round(samples[i] * norm * 32767), 44 + i * 2);
}

mkdirSync(new URL('../public/audio/', import.meta.url), { recursive: true });
writeFileSync(new URL('../public/audio/night.wav', import.meta.url), data);
console.log('wrote public/audio/night.wav');
