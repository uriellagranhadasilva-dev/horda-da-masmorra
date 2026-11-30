// Cena animada do menu inicial: chão da masmorra, tochas, o herói no centro e a horda em volta (tudo com a arte do jogo).
(function() {
    var cv = document.getElementById('menu-cena');
    var menu = document.getElementById('menu-inicial');
    if (!cv || !menu) return;
    var g = cv.getContext('2d');
    var W = 0, H = 0, t = 0, ultimo = 0;
    var fundo = null, heroi = null, horda = [], brasas = [];
function logoHorda(g, x0, y0, b, plano) {
        // letras de pixel 5x7 (H bem aberto, sem parecer M)
        var L = {
            H: ['X...X','X...X','X...X','XXXXX','X...X','X...X','X...X'],
            O: ['.XXX.','X...X','X...X','X...X','X...X','X...X','.XXX.'],
            R: ['XXXX.','X...X','X...X','XXXX.','X.X..','X..X.','X...X'],
            D: ['XXXX.','X...X','X...X','X...X','X...X','X...X','XXXX.'],
            A: ['.XXX.','X...X','X...X','XXXXX','X...X','X...X','X...X']
        };
        var palavra = 'HORDA', pix = [];
        for (var i = 0; i < palavra.length; i++) {
            var m = L[palavra[i]];
            for (var y = 0; y < 7; y++) for (var x = 0; x < 5; x++) if (m[y][x] === 'X') pix.push([i * 6 + x, y]);
        }
        var e = Math.max(2, Math.round(b * 0.3));
        function cada(f) { for (var k = 0; k < pix.length; k++) f(x0 + pix[k][0] * b, y0 + pix[k][1] * b, pix[k][1]); }
        g.fillStyle = '#1a0f2a';
        cada(function(x, y) { g.fillRect(x - e, y - e, b + 2 * e, b + 2 * e + e); });      // contorno escuro
        g.fillStyle = '#b8741a';
        cada(function(x, y) { g.fillRect(x, y + e, b, b); });                              // sombra âmbar embaixo
        g.fillStyle = '#ffd93d';
        cada(function(x, y) { g.fillRect(x, y, b, b); });                                  // letra
        g.fillStyle = '#fff1a8';
        cada(function(x, y) { g.fillRect(x, y, b, Math.max(1, Math.round(b * 0.28))); });  // brilho no topo
    }
    // Logo "HORDA" desenhado com letras de pixel próprias (a fonte deixava o H parecido com M)
    function desenharLogo() {
        var c = document.getElementById('logo-horda'); if (!c) return;
        var larg = Math.min(window.innerWidth * 0.8, 440), b = Math.max(3, Math.floor(larg / 29)), pad = Math.max(4, Math.round(b * 0.5));
        var cw = 29 * b + pad * 2, ch = 7 * b + pad * 2 + 4;
        if (c.width === cw && c.height === ch) return;
        c.width = cw; c.height = ch; c.style.width = cw + 'px'; c.style.height = ch + 'px';
        var gg = c.getContext('2d'); gg.imageSmoothingEnabled = false; gg.clearRect(0, 0, cw, ch);
        logoHorda(gg, pad, pad, b);
    }
    desenharLogo(); window.addEventListener('resize', desenharLogo);
    var TIPOS = ['esqueleto', 'morcego', 'slime', 'orc', 'goblin', 'zumbi', 'fantasma', 'caveiraCapuz', 'mascarado', 'chort', 'arqueiro', 'pulador'];

    function visivel() { return menu.classList.contains('ativo') && document.body.classList.contains('em-menu'); }

    function medir() {
        var r = menu.getBoundingClientRect();
        var w = Math.max(1, Math.floor(r.width)), h = Math.max(1, Math.floor(r.height));
        if (w === W && h === H && fundo) return;
        W = w; H = h; cv.width = W; cv.height = H; fundo = null;
        brasas = [];
        for (var i = 0; i < 26; i++) brasas.push({ x: Math.random() * W, y: Math.random() * H, v: 14 + Math.random() * 30, s: 2 + Math.floor(Math.random() * 2), f: Math.random() * 6 });
    }

    function montarFundo() {
        var tiles = ARTE.tilesChao();
        fundo = document.createElement('canvas'); fundo.width = W; fundo.height = H;
        var f = fundo.getContext('2d'); f.imageSmoothingEnabled = false;
        var sc = W > 700 ? 3 : 2, lado = 16 * sc;
        for (var y = 0; y * lado < H; y++) for (var x = 0; x * lado < W; x++) {
            var idx = ((Math.abs(x * 73856093) ^ Math.abs(y * 19349663)) >>> 0) % tiles.length;
            tiles[idx].desenhar(f, x * lado, y * lado, sc);
        }
        f.fillStyle = 'rgba(14,8,26,0.62)'; f.fillRect(0, 0, W, H);
        var vg = f.createRadialGradient(W / 2, H * 0.42, Math.min(W, H) * 0.15, W / 2, H * 0.5, Math.max(W, H) * 0.75);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.85)');
        f.fillStyle = vg; f.fillRect(0, 0, W, H);
    }

    function preparar() {
        if (typeof ARTE === 'undefined' || !ARTE.pronta) return false;
        if (!heroi) heroi = ARTE.heroi('aldric');
        if (!horda.length) {
            for (var i = 0; i < TIPOS.length; i++) { var s = ARTE.inimigo(TIPOS[i]); if (s) horda.push(s); }
        }
        if (!fundo) montarFundo();
        return !!heroi && horda.length > 0;
    }

    function tocha(x, y, k) {
        var luz = 0.75 + Math.sin(t * 9 + x) * 0.12 + Math.sin(t * 17 + x * 2) * 0.08;
        g.save(); g.globalCompositeOperation = 'lighter';
        var gr = g.createRadialGradient(x, y - 4 * k, 2, x, y - 4 * k, 120 * luz);
        gr.addColorStop(0, 'rgba(255,170,60,0.42)'); gr.addColorStop(1, 'rgba(255,120,20,0)');
        g.fillStyle = gr; g.fillRect(x - 130, y - 140, 260, 260); g.restore();
        g.fillStyle = '#2a1a10'; g.fillRect(x - 2 * k, y, 4 * k, 9 * k);
        g.fillStyle = '#6b4a2a'; g.fillRect(x - 3 * k, y - k, 6 * k, 2 * k);
        var a = Math.floor(t * 8) % 3;
        g.fillStyle = '#e04a10'; g.fillRect(x - 2 * k, y - (5 + a) * k, 4 * k, (4 + a) * k);
        g.fillStyle = '#ff9a2a'; g.fillRect(x - k, y - (6 + a) * k, 2 * k, (5 + a) * k);
        g.fillStyle = '#ffe27a'; g.fillRect(x - k / 2, y - (3) * k, k, 2 * k);
    }

    function quadro(agora) {
        requestAnimationFrame(quadro);
        if (!visivel()) return;
        var dt = Math.min(0.1, (agora - ultimo) / 1000 || 0); ultimo = agora; t += dt;
        medir();
        if (!preparar()) return;
        g.imageSmoothingEnabled = false;
        g.drawImage(fundo, 0, 0);

        var k = W > 700 ? 4 : 3; // pixel das tochas
        var cx = W / 2, tb = menu.querySelector('.titulo-bloco'), bb = menu.querySelector('.menu-botoes');
        var topo = tb ? tb.offsetTop + tb.offsetHeight : H * 0.25, base = bb ? bb.offsetTop : H * 0.7;
        var regiao = Math.max(80, base - topo), cy = topo + regiao * 0.5;
        tocha(W * 0.1, H * 0.2, k); tocha(W * 0.9, H * 0.2, k);

        // luz no chão em volta do herói
        g.save(); g.globalCompositeOperation = 'lighter';
        var lz = g.createRadialGradient(cx, cy, 5, cx, cy, Math.min(W, 420) * 0.55);
        lz.addColorStop(0, 'rgba(255,200,110,0.26)'); lz.addColorStop(1, 'rgba(255,160,60,0)');
        g.fillStyle = lz; g.fillRect(0, 0, W, H); g.restore();

        // a horda em volta (de trás para frente)
        var n = horda.length, es = W > 700 ? 2 : 1, rx = Math.min(W * 0.42, 330), ry = Math.min(regiao * 0.16, 70);
        var lista = [];
        for (var i = 0; i < n; i++) {
            var ang = (i / n) * Math.PI * 2 + 0.3;
            lista.push({ i: i, x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry });
        }
        lista.sort(function(a, b) { return a.y - b.y; });
        for (var j = 0; j < lista.length; j++) {
            var e = lista[j], set = horda[e.i];
            var dir = e.x < cx ? 1 : 3, fr = Math.floor(t * 6 + e.i) % 4;
            var spr = set[dir] && set[dir][fr];
            if (!spr) continue;
            var bob = Math.sin(t * 3 + e.i * 1.7) * 3;
            g.fillStyle = 'rgba(0,0,0,0.4)';
            g.beginPath(); g.ellipse(e.x, e.y + spr.altura * es * 0.5, spr.largura * es * 0.4, 5, 0, 0, 7); g.fill();
            spr.desenhar(g, Math.round(e.x - spr.largura * es / 2), Math.round(e.y - spr.altura * es / 2 + bob), es);
        }

        // o herói, na frente e no centro
        var hs = Math.min(5, Math.max(2, Math.floor(W / 110)), Math.floor(regiao * 0.6 / 56));
        var hf = Math.floor(t * 4) % 4, sp = heroi[0] && heroi[0][hf];
        if (sp) {
            g.fillStyle = 'rgba(0,0,0,0.5)';
            g.beginPath(); g.ellipse(cx, cy + sp.altura * hs * 0.5, sp.largura * hs * 0.55, 8, 0, 0, 7); g.fill();
            sp.desenhar(g, Math.round(cx - sp.largura * hs / 2), Math.round(cy - sp.altura * hs / 2 + Math.sin(t * 4) * 2), hs);
        }

        // brasas subindo
        for (var b = 0; b < brasas.length; b++) {
            var q = brasas[b];
            q.y -= q.v * dt; q.x += Math.sin(t * 2 + q.f) * 10 * dt;
            if (q.y < -8) { q.y = H + 8; q.x = Math.random() * W; }
            g.fillStyle = (b % 3 === 0) ? 'rgba(255,220,120,0.85)' : 'rgba(255,130,40,0.75)';
            g.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s);
        }
    }
    requestAnimationFrame(quadro);
})();
