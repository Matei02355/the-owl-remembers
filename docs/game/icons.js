const paths = {
  camera: '<path d="M3 7h4l2-3h6l2 3h4q1 0 1 1v11H2V8q0-1 1-1Z"/><circle cx="12" cy="12.5" r="3.5"/>',
  jump: '<path d="M5 10 12 3l7 7M12 3v14M4 21h16"/>',
  send: '<path d="M3 11 21 3l-7 18-3-7-8-3Zm8 3 10-11"/>',
  server:
    '<rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><path d="M6 7h.2M6 17h.2M11 7h7m-7 10h7"/>',
  heart: '<path fill="currentColor" d="M12 21C-8 9 6-2 12 7c7-9 20 2 0 14Z"/>',
  phone: '<rect x="5" y="1.5" width="14" height="21" rx="3"/><path d="M10 5h4M11 19h2"/>',
  play: '<path fill="currentColor" stroke="none" d="M5 3q0-2 2-1l15 9q1 1 0 2L7 22q-2 1-2-1Z"/>',
  rush: '<path d="M9 2h10M9 22h10M10 3c0 6 8 10 8 17M18 3c0 6-8 10-8 17M9 7H4m3 5H1m8 5H4M12 7h4m-4 10h4"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-9 2 1 2.5 2.5 1-2.5 1L12 19l-1-2.5-2.5-1 2.5-1Z"/>',
  book: '<path d="M12 6Q8 3 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
  map: '<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15"/>',
  feather: '<path d="M5 19C2 4 20 1 21 3q1 7-5 11h-4l1 2q-3 3-8 3ZM2 22 16 8"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
  speaker: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14"/>',
  silent: '<path d="M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6"/>',
  timer: '<circle cx="12" cy="14" r="8"/><path d="M10 2h4m-2 4V2m6 6 2-2m-8 4v4l3 2"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  help: '<path stroke-width="2.2" d="M8 8a4.2 4.2 0 1 1 6 3q-2 1-2 4M12 19v.5"/>',
  owl: '<path d="M2 3Q9 4 12 10Q15 4 22 3Q20 7 21 11Q23 19 12 22Q1 19 3 11Q4 7 2 3ZM5 9Q11 9 10 14Q5 16 5 9Zm14 0Q13 9 14 14Q19 16 19 9ZM12 16v1.5"/>',
  star: '<path fill="currentColor" stroke-width="1" d="M12 1Q13 11 21 12Q13 13 12 23Q11 13 3 12Q11 11 12 1"/>',
  focus: '<path d="M21 14A9 9 0 0 1 10 3 9.5 9.5 0 1 0 21 14ZM17 2q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4Z"/>',
  x: '<path d="M6 6l12 12M6 18 18 6"/>',
  replay: '<path d="M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6"/><path fill="currentColor" d="m11 10 4 3-4 2Z"/>',
  share: '<path d="M14 4h7v7m0-7L10 15m8-2v7H4V6h7"/>',
  gem: '<path d="M12 2 5 10l7 12 7-12ZM5 10h14m-7-8v20"/>',
  ping: '<path d="M3 5q0-2 2-2h14q2 0 2 2v10q0 2-2 2h-7l-6 4v-4H3ZM8 10h.2M12 10h.2M16 10h.2"/>',
  home: '<path d="M2 11 12 2l10 9M5 9v12h14V9M10 21v-7h4v7"/>',
  check: '<path d="m3 12 6 6L21 6"/>',
}
export const icon = (name) =>
  '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
  paths[name] +
  '</svg>'
