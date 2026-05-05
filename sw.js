self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  // 仅作为 PWA 激活条件，不进行复杂缓存逻辑以保证极简
});
