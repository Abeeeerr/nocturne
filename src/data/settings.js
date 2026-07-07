const KEY = 'nocturne:settings';

const defaults = {
  soundOn: false,
  lastViewport: { x: 0, y: 0, zoom: 1 },
};

export function getSettings() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...defaults };
  }
}

export function updateSettings(patch) {
  const next = { ...getSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
