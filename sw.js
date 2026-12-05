// Service worker: deixa o jogo funcionar sem internet depois da primeira visita.
// Para publicar uma versão nova, troque o número em VERSAO (isso limpa o cache antigo).
var VERSAO = 'horda-v42';

var ARQUIVOS = [
    './',
    './index.html',
    './manifest.json',
    './css/estilo.css',
    './js/arte.js',
    './js/icones.js',
    './css/tema.css',
    './arte/PixelifySans.ttf',
    './arte/atlas.png',
    './js/som.js',
    './js/entrada.js',
    './js/jogador.js',
    './js/espacial.js',
    './js/inimigos.js',
    './js/armas.js',
    './js/projeteis.js',
    './js/mundo.js',
    './js/cenario.js',
    './js/menu-cena.js',
    './js/apoio.js',
    './js/salvamento.js',
    './js/loja.js',
    './js/conquistas.js',
    './js/habilidades.js',
    './js/armas-novas.js',
    './js/passivos-novos.js',
    './js/extras.js',
    './js/meta.js',
    './js/interface.js',
    './js/main.js',
    './icones/icone-192.png',
    './icones/icone-512.png',
    './icones/icone-512-maskable.png'
];

// Respostas que vieram de um redirecionamento (ex.: /index.html -> / no Cloudflare) não podem ser usadas em
// navegação a partir do cache: o Chrome mostra "não é possível acessar esse site". Aqui a resposta é recriada limpa.
function limpar(resp) {
    if (!resp || !resp.redirected) return Promise.resolve(resp);
    return resp.blob().then(function(corpo) {
        return new Response(corpo, { status: resp.status, statusText: resp.statusText, headers: resp.headers });
    });
}

self.addEventListener('install', function(e) {
    e.waitUntil(
        caches.open(VERSAO).then(function(cache) {
            return Promise.all(ARQUIVOS.map(function(url) {
                return fetch(url).then(function(resp) {
                    if (!resp.ok) throw new Error('falhou: ' + url);
                    return limpar(resp).then(function(limpa) { return cache.put(url, limpa); });
                });
            }));
        }).then(function() { return self.skipWaiting(); })
    );
});

self.addEventListener('activate', function(e) {
    e.waitUntil(
        caches.keys().then(function(nomes) {
            return Promise.all(nomes.filter(function(n) { return n !== VERSAO; }).map(function(n) { return caches.delete(n); }));
        }).then(function() { return self.clients.claim(); })
    );
});

// Responde do cache na hora e atualiza em segundo plano (na próxima abertura já vem a versão nova)
self.addEventListener('fetch', function(e) {
    var req = e.request;
    if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
    e.respondWith(
        caches.open(VERSAO).then(function(cache) {
            return cache.match(req, { ignoreSearch: true }).then(function(emCache) {
                var rede = fetch(req).then(function(resp) {
                    if (resp && resp.ok) limpar(resp.clone()).then(function(limpa) { cache.put(req, limpa); });
                    return resp;
                }).catch(function() { return emCache; });
                return emCache || rede;
            });
        })
    );
});
