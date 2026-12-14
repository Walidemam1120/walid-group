const PATHS: Record<string, string> = {
  jobs: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4.35-4.35',
  home: 'M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  chat: 'M21 12a8 8 0 1 1-3.2-6.4M21 4v5h-5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-8 9a8 8 0 0 1 16 0',
  building: 'M4 21V5l8-3v19M12 21h8V9l-8-4M7 8h2M7 12h2M7 16h2M15 11h2M15 15h2',
  card: 'M3 7h18v10H3zM3 11h18',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7.6M18 20a6 6 0 0 0-2-4.5',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3-2-1 1-2-2-2-2 1-1-2h-3l-1 2-2-1-2 2 1 2-2 1v3l2 1-1 2 2 2 2-1 1 2h3l1-2 2 1 2-2-1-2 2-1z',
  bell: 'M18 9a6 6 0 1 0-12 0c0 6-3 7-3 7h18s-3-1-3-7M10 20a2 2 0 0 0 4 0',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm9 16-4.35-4.35',
  phone: 'M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  inbox: 'M3 13h4l2 3h6l2-3h4M4 5h16l1 8v6H3v-6z',
  flag: 'M5 21V4h9l-1 3h6l-2 5 2 5H5',
  tools: 'M14 4l6 6-9 9-3-3 9-9zM5 21l4-4M3 8l3-3 3 3-3 3z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-9 9h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  check: 'M4 12l5 5L20 6',
  x: 'M6 6l12 12M18 6 6 18',
  pi: 'M9 4v16M9 4h6a5 5 0 0 1 0 10H9',
};

const EMOJI: Record<string, string> = {
  '🧰': 'tools', '📭': 'inbox', '📨': 'mail', '📋': 'list', '🔍': 'search', '🔎': 'search',
  '👷': 'user', '💬': 'chat', '🔔': 'bell', '🚩': 'flag', '💳': 'card', '👥': 'users',
  '🛠️': 'tools', '🌐': 'globe', '📊': 'chart', '🧾': 'receipt', '➕': 'plus', '📞': 'phone',
  '📷': 'camera', '🏢': 'building', '✔': 'check', '✖': 'x', 'π': 'pi',
};

/** Accepts an icon name or a legacy emoji and returns the SVG name to draw. */
export function iconFor(nameOrEmoji: string): string {
  return PATHS[nameOrEmoji] ? nameOrEmoji : EMOJI[nameOrEmoji] || 'jobs';
}

export function Icon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={PATHS[name] || PATHS.jobs} />
    </svg>
  );
}
