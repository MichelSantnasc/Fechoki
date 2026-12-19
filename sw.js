/* OrçaFácil PWA — cache do app pra abrir rápido e funcionar offline.
   Atualização silenciosa: versão nova entra na próxima abertura, sem recarregar na cara do usuário. */
const CACHE = 'orcafacil-v2';
const ARQUIVOS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ARQUIVOS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(chaves => Promise.all(chaves.filter(c => c !== CACHE).map(c => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  /* Página do app: rede primeiro (pega versão nova), cache se estiver offline. */
  if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/OrcaFacil/')) {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copia = res.clone();
          caches.open(CACHE).then(cache => cache.put('./index.html', copia));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  /* Ícones e manifesto do próprio site: cache primeiro. */
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        const copia = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, copia));
        return res;
      }))
    );
    return;
  }

  /* Bibliotecas e fontes externas: cache depois da primeira visita. */
  event.respondWith(
    caches.match(req).then(cached => {
      const rede = fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') {
          const copia = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copia));
        }
        return res;
      }).catch(() => cached);
      return cached || rede;
    })
  );
});
