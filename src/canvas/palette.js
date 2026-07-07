// Single source of truth for sky colors. No other file hardcodes these.
export const palette = {
  skyTop: '#0b0e23',
  skyMid: '#070a1a',
  skyBottom: '#04050e',
  milkyWay: '#7f88b8', // pale band glow, drawn at very low alpha
  star: '#fff7e6',
  starCore: '#ffffff',
  starWarm: '#ffd9a0', // K/M-type warmth
  starCool: '#bcd4ff', // A/B-type blue-white
  line: 'rgba(255,247,230,0.12)',
  glow: '#ffd98a',
  haze: ['#28306e', '#3a2a66', '#1e3a63'], // faint nebula/airglow patches
  vignette: 'rgba(2,3,10,0.5)',
};
