const paths = {
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3.4"/>',
  film: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20M2 16h20M7 4v4m5-4v4m5-4v4M7 16v4m5-4v4m5-4v4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 2.8 0 116 0c0 2-3 2.25-3 4.2M12 16.1v.15"/>',
  camera:
    '<path d="M9 4h6l1.5 3H20a2 2 0 012 2v9a2 2 0 01-2 2H4a2 2 0 01-2-2V9a2 2 0 012-2h3.5Z"/><circle cx="12" cy="13" r="4"/>',
  train:
    '<rect x="5" y="2.5" width="14" height="15.5" rx="4"/><path d="M5 11h14M5 6h14M12 6v5M8 18l-3 4m11-4 3 4M7 20.5h10M8.5 14.5h.4m6.2 0h.4"/>',
  sun: '<circle cx="12" cy="12" r="4.35"/><path d="M12 2v2M2 12h2m8 10v-2m10-8h-2M5 5l1.4 1.4M19 5l-1.4 1.4M5 19l1.4-1.4M19 19l-1.4-1.4"/>',
  sunset:
    '<path d="M2 16h20m-15 4h10m-10-4a5 5 0 0110 0m-5-9V3m0 0L9 6m3-3 3 3M3 9l1.5 1.5M21 9l-1.5 1.5"/>',
  moon: '<path d="M19.9 14.9A8.6 8.6 0 019.1 4.1a8.7 8.7 0 1010.8 10.8ZM17 2v5m-2.5-2.5h5M20 9v2m-1-1h2"/>',
  rain: '<path d="M6 15a4 4 0 010-8 6 6 0 0111.3 1.4A3.4 3.4 0 0118 15M10 13l-1 2m6-2-1 2m-7 3-1 2m6-2-1 2m6-2-1 2"/>',
  play: '<path d="M7 4l12 8-12 8Z" fill="currentColor" stroke-width="1"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.3" fill="currentColor"/>',
  ticket: '<path d="M3 5h18v4a3 3 0 000 6v4H3v-4a3 3 0 000-6ZM15 5v2m0 4v2m0 4v2M7.5 10h4m-4 4H10"/>',
  horn: '<path d="M4 9v6h5l8 4V5L9 9Zm16-1q3 4 0 8M9 9v6l2 5H8l-2-5"/>',
  view: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M2 16l6-5 5 4 3-2 6 4"/><circle cx="15" cy="9" r="1.25"/>',
  exit: '<path d="M13 3H5v18h8M10 12h12m-4-4 4 4-4 4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  replay: '<path d="M3 4v6h6M4 10a8 8 0 118 10 8 8 0 01-7.2-4"/>',
  reset: '<path d="M3 4v6h6M4 10a8 8 0 118 10 8 8 0 01-7.2-4"/>',
  note: '<path d="M9 16V5l10-2v12M9 9l10-2"/><ellipse cx="6" cy="17" rx="3.1" ry="2.55" fill="currentColor"/><ellipse cx="16" cy="15.5" rx="3.1" ry="2.55" fill="currentColor"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4"/>',
  mill: '<circle cx="12" cy="10" r="1.25"/><path d="M11 9L6 4 4 6l4 4m5-1 5-5 2 2-4 4m-3 1 5 5 2-2-4-4m-5 1-5 5-2-2 4-4m2 5-1 6h6l-1-6"/>',
  light:
    '<path d="M10 11L8 21h8l-2-10M7 10h10m-8 0V5l3-3 3 3v5M9 6h6M2 6l3 1m-3 3 3-1m17-3-3 1m3 3-3-1M9 16l6-2"/>',
}
export const icon = (name) =>
  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">' +
  paths[name] +
  '</svg>'
document.querySelectorAll('[data-icon]').forEach((e) => (e.outerHTML = icon(e.dataset.icon)))
