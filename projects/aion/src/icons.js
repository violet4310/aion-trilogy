const paths = {
  signal:
    'M4 5a10 10 0 000 14M20 5a10 10 0 010 14M7 8a5 5 0 000 8M17 8a5 5 0 010 8M14 12a2 2 0 11-4 0 2 2 0 014 0ZM12 14v7',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
  music: 'M3 9v6M7 6v12M11 3v18M15 7v10M19 5v14M23 10v4',
  save: 'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
  guide: 'M9 9a3 3 0 116 0c0 2-3 2-3 4m0 3v.3M21.5 12a9.5 9.5 0 11-19 0 9.5 9.5 0 0119 0',
  play: 'M6 4l13 8L6 20Z',
  pause: 'M6 5h3v14H6zM15 5h3v14h-3z',
  close: 'M6 6l12 12M6 18 18 6',
  arrow: 'M6 18 18 6M7 6h11v11',
  dice: 'M5 3h14l2 2v14l-2 2H5l-2-2V5zM7 7h.3M7 17h.3M12 12h.3M17 7h.3M17 17h.3',
  chart: 'M4 20V8m6 12V4m6 16V9m5 11v-5',
  split: 'M3 12h3c6 0 5-7 11-7h4M17 1l4 4-4 4M6 12c6 0 5 7 11 7h4m-4-4 4 4-4 4',
  prism: 'M12 2l10 5.5v9L12 22 2 16.5v-9L12 2Zm0 0v11m10-5.5L12 13 2 7.5M12 13v9M2 16.5 12 11l10 5.5',
  undo: 'M4 6v6h6M4 12c1-5 5-8 10-7a8 8 0 11-7 14',
  next: 'M3 12h17m-6-6 6 6-6 6',
  back: 'M21 12H4m6-6-6 6 6 6',
  forest: 'M7 20h10l-4-5h3l-4-5h3L10 2 5 10h3l-4 5h3l-4 5h4m3 0v2m7-13 4 6h-2l3 5h-3',
  sink: 'M2 14q2-2 5 0t5 0 5 0 5 0M2 19q2-2 5 0t5 0 5 0 5 0M12 2v8m-4-4 4 4 4-4',
  raise: 'M2 20l8-16 8 16H2ZM14 11l2-3 6 12h-4M7 11l3 2 3-2',
  rain: 'M6 15a4 4 0 010-8 6 6 0 0111.3 1.4A3.4 3.4 0 0118 15M10 13l-1 2m6-2-1 2m-7 3-1 2m6-2-1 2m6-2-1 2',
  settle: 'M2 21h20M4 21V10h5M9 21V5l6-3v19m0-13h5v13M6 13v2m6-7v3m0 3v2m5-5v3',
  comet: 'M14 15a6 6 0 11-6-6c3 0 6 3 6 6ZM5 10l8-8m-1 8 8-8m-6 13 8-8M5 16q0 2 2 2',
  heat: 'M10 14V5a2 2 0 014 0v9a4 4 0 11-4 0ZM12 18v-6M17 6h3m-3 4h2',
  leaf: 'M4 18C0 6 12 9 20 3q3 19-13 16M3 22l12-11',
  globe: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0M3 12h18m-9 9q-9-9 0-18 9 9 0 18Z',
  drop: 'M12 2c-2 4-7 9-7 13a7 7 0 0014 0c0-4-5-9-7-13ZM9 15q0 2 2 3',
  camera: 'M9 4h6l2 3h4l1 1v11l-1 1H3l-1-1V8l1-1h4ZM16 13a4 4 0 11-8 0 4 4 0 018 0',
}
export const icon = (id) =>
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="' +
  (id === 'play' || id === 'pause' ? 'currentColor' : 'none') +
  '" aria-hidden="true" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[id] +
  '"/></svg>'
export function icons() {
  for (const el of document.querySelectorAll('[data-i]')) el.outerHTML = icon(el.dataset.i)
}
