// Cenário: enfeites no chão (colunas, caixotes, caveiras), biomas que mudam a cada 3 minutos e perigos no chão
// (espinhos, lava, veneno). Tudo é calculado por sorteio fixo do lugar, então o mapa é sempre o mesmo e não pesa.
var CENARIO = (function() {
    var TAMB = 512, LADO = 96, PERIODO = 180;
    var BIOMAS = [
        { nome: 'Masmorra', cor: '#000000', alfa: 0, tipo: 'espinho' },
        { nome: 'Cripta Gélida', cor: '#2a5cff', alfa: 0.17, tipo: 'espinho' },
        { nome: 'Caverna de Lava', cor: '#ff4a10', alfa: 0.18, tipo: 'lava' },
        { nome: 'Pântano Sombrio', cor: '#3ccf4a', alfa: 0.15, tipo: 'veneno' }
    ];
    var PAL = {
        lava: ['#4a1006', '#c8340c', '#ff8a1a', '#ffd93d'],
        veneno: ['#16300f', '#2f7a28', '#6bcb77', '#c8ff8a']
    };
    var E = { jog: null, idx: -1, cor: '#000000', alfa: 0, t: 0, ox: 0, oy: 0 };
    var perigosCache = new Map();
    var poolCache = {};

    function h2(bx, by) {
        var h = (Math.imul(bx + 9973, 73856093) ^ Math.imul(by + 7919, 19349663)) >>> 0;
        h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
        return (h ^ (h >>> 13)) >>> 0;
    }
    function rnd(seed) {
        return function() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    }

    // Enfeites pintados dentro do bloco de chão em cache (custo zero por quadro)
    function decorar(g, bx, by) {
        if (typeof ARTE === 'undefined' || !ARTE.pronta) return;
        var r = rnd(h2(bx, by)), n = 3 + Math.floor(r() * 4);
        for (var i = 0; i < n; i++) {
            var u = r(), nome = u < 0.25 ? 'coluna' : (u < 0.55 ? 'caixote' : 'caveira');
            var s = ARTE.prop(nome);
            if (!s) continue;
            var w = s.largura * 2, h = s.altura * 2;
            var x = Math.floor(r() * (TAMB - w)), y = Math.floor(r() * (TAMB - h));
            g.fillStyle = 'rgba(0,0,0,0.35)';
            g.beginPath(); g.ellipse(x + w / 2, y + h - 5, w / 2, 6, 0, 0, 6.2832); g.fill();
            s.desenhar(g, x, y, 2);
        }
    }

    function perigos(bx, by) {
        var chave = (bx + 5000) * 20011 + (by + 5000);
        var l = perigosCache.get(chave);
        if (l) return l;
        if (perigosCache.size > 600) perigosCache.clear();
        l = [];
        var r = rnd(h2(bx + 500, by - 500));
        if (r() < 0.55) {
            var n = 1 + (r() < 0.4 ? 1 : 0);
            for (var i = 0; i < n; i++) {
                var x = bx * TAMB + r() * (TAMB - LADO), y = by * TAMB + r() * (TAMB - LADO), ph = r() * 2.4;
                if (Math.abs(x - E.ox) < 450 && Math.abs(y - E.oy) < 450) continue; // nada perto de onde o herói começa
                l.push({ x: x, y: y, ph: ph });
            }
        }
        perigosCache.set(chave, l);
        return l;
    }

    // frame do espinho: 0 recolhido, 1 subindo, 3 ativo (machuca), 2 descendo
    function faseEspinho(p) {
        var f = (E.t + p.ph) % 2.4;
        if (f < 1.2) return 0;
        if (f < 1.5) return 1;
        if (f < 1.8) return 3;
        if (f < 2.1) return 2;
        return 1;
    }

    function poca(tipo, quadro) {
        var k = tipo + quadro;
        if (poolCache[k]) return poolCache[k];
        var c = document.createElement('canvas'); c.width = 12; c.height = 12;
        var g = c.getContext('2d'), pal = PAL[tipo];
        for (var y = 0; y < 12; y++) for (var x = 0; x < 12; x++) {
            var d = Math.hypot(x - 5.5, y - 5.5);
            if (d > 6.1) continue;
            var cor;
            if (d > 5) cor = pal[0];
            else { var q = (x * 7 + y * 13 + quadro * 5) % 11; cor = q < 5 ? pal[1] : (q < 9 ? pal[2] : pal[3]); }
            g.fillStyle = cor; g.fillRect(x, y, 1, 1);
        }
        poolCache[k] = c;
        return c;
    }

    // ---- Fontes de cura e barris explosivos (raros, ajudam o jogador; lugar fixo por sorteio, como os perigos) ----
    var objCache = new Map(), usados = new Map();
    function objetos(bx, by) {
        var chave = (bx + 5000) * 20011 + (by + 5000);
        var l = objCache.get(chave);
        if (l) return l;
        if (objCache.size > 600) objCache.clear();
        l = [];
        var r = rnd(h2(bx - 300, by + 300)), u = r();
        var tipo = u < 0.03 ? 'fonte' : (u < 0.31 ? 'barril' : null);
        if (tipo) {
            var x = bx * TAMB + 60 + r() * (TAMB - 120), y = by * TAMB + 60 + r() * (TAMB - 120);
            if (!(Math.abs(x - E.ox) < 500 && Math.abs(y - E.oy) < 500)) l.push({ tipo: tipo, x: x, y: y, id: chave * 4 + (tipo === 'fonte' ? 1 : 2) });
        }
        objCache.set(chave, l);
        return l;
    }
    function desenharObjeto(ctx, o) {
        var usado = usados.has(o.id) && (o.tipo === 'barril' || E.t < usados.get(o.id));
        if (o.tipo === 'barril') {
            if (usado) return;
            ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(o.x, o.y + 18, 17, 6, 0, 0, 6.2832); ctx.fill();
            ctx.fillStyle = '#1a0f2a'; ctx.fillRect(o.x - 15, o.y - 20, 30, 38);
            ctx.fillStyle = '#8a5a2b'; ctx.fillRect(o.x - 13, o.y - 18, 26, 34);
            ctx.fillStyle = '#b07a3e'; ctx.fillRect(o.x - 13, o.y - 18, 8, 34);
            ctx.fillStyle = '#e04050'; ctx.fillRect(o.x - 13, o.y - 10, 26, 5); ctx.fillRect(o.x - 13, o.y + 6, 26, 5);
            ctx.fillStyle = '#ffd93d'; ctx.fillRect(o.x - 3, o.y - 6, 6, 8);
        } else {
            ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(o.x, o.y + 20, 30, 8, 0, 0, 6.2832); ctx.fill();
            ctx.fillStyle = '#1a0f2a'; ctx.fillRect(o.x - 28, o.y - 6, 56, 28);
            ctx.fillStyle = '#9a93b0'; ctx.fillRect(o.x - 26, o.y - 4, 52, 24);
            ctx.fillStyle = '#c9c4d8'; ctx.fillRect(o.x - 26, o.y - 4, 52, 6);
            ctx.fillStyle = usado ? '#4a4660' : '#3a9bd5'; ctx.fillRect(o.x - 21, o.y + 2, 42, 12);
            if (!usado) {
                ctx.fillStyle = '#7fd4ff'; ctx.fillRect(o.x - 6, o.y - 18, 12, 18); ctx.fillRect(o.x - 3, o.y - 24, 6, 8);
                var br = Math.floor(E.t * 3) % 3; ctx.fillStyle = '#ffffff'; ctx.fillRect(o.x - 14 + br * 12, o.y - 2 + (br % 2) * 4, 4, 4);
            }
        }
    }
    function desenharObjetos(ctx, camera, cw, ch) {
        if (E.idx < 0) return;
        var b0x = Math.floor((camera.x - 60) / TAMB), b1x = Math.floor((camera.x + cw + 60) / TAMB);
        var b0y = Math.floor((camera.y - 60) / TAMB), b1y = Math.floor((camera.y + ch + 60) / TAMB);
        for (var by = b0y; by <= b1y; by++) for (var bx = b0x; bx <= b1x; bx++) {
            var l = objetos(bx, by);
            for (var i = 0; i < l.length; i++) desenharObjeto(ctx, l[i]);
        }
    }
    function usarObjetos(jogo) {
        var jog = jogo.jogador, mundo = jogo.mundo;
        var bx0 = Math.floor((jog.x - 40) / TAMB), bx1 = Math.floor((jog.x + 40) / TAMB);
        var by0 = Math.floor((jog.y - 40) / TAMB), by1 = Math.floor((jog.y + 40) / TAMB);
        for (var by = by0; by <= by1; by++) for (var bx = bx0; bx <= bx1; bx++) {
            var l = objetos(bx, by);
            for (var i = 0; i < l.length; i++) {
                var o = l[i];
                if (Math.hypot(jog.x - o.x, jog.y - o.y) > (o.tipo === 'fonte' ? 42 : 30)) continue;
                if (o.tipo === 'fonte') {
                    if (usados.has(o.id) && E.t < usados.get(o.id)) continue;
                    if (jog.vida >= jog.vidaMax) continue; // só gasta a fonte quem precisa
                    usados.set(o.id, E.t + 240); // seca por 4 minutos
                    var cura = Math.ceil(jog.vidaMax * 0.12);
                    jog.vida = Math.min(jog.vidaMax, jog.vida + cura);
                    if (mundo) mundo.adicionarParticula(jog.x, jog.y - 20, 'cura', '+' + cura);
                } else {
                    if (usados.has(o.id)) continue;
                    usados.set(o.id, 1e9);
                    explodirBarril(jogo, o);
                }
            }
        }
    }
    function explodirBarril(jogo, o) {
        var jog = jogo.jogador, mundo = jogo.mundo, raio = 170;
        if (mundo) {
            mundo.screenShake(6, 0.25);
            mundo.adicionarEfeito({ tipo: 'anel', x: o.x, y: o.y, r: raio, cor: '#ff8844' });
            mundo.adicionarEfeito({ tipo: 'anel', x: o.x, y: o.y, r: raio * 0.55, cor: '#ffd34d' });
        }
        var dano = (80 + (jog.tempoSobrevivido || 0) * 0.3) * (jog.danoMult || 1), lista = jogo.inimigos.inimigos;
        for (var i = 0; i < lista.length; i++) {
            var e = lista[i];
            if (!e.ativo || Math.hypot(e.x - o.x, e.y - o.y) > raio + e.raio) continue;
            var d = e.ehChefe ? dano * 0.4 : dano;
            var morto = e.receberDano(d);
            if (mundo) mundo.adicionarParticula(e.x, e.y - e.raio - 5, 'critico', Math.round(d));
            if (morto && jogo.callbacksUI && jogo.callbacksUI.aoMatarInimigo) jogo.callbacksUI.aoMatarInimigo(e, jogo.som);
        }
    }

    function desenharChao(ctx, camera, cw, ch) {
        desenharObjetos(ctx, camera, cw, ch);        // tinta do bioma por cima do chão
        if (E.alfa > 0.002) {
            ctx.save(); ctx.globalAlpha = E.alfa; ctx.fillStyle = E.cor;
            ctx.fillRect(camera.x, camera.y, cw, ch); ctx.restore();
        }
        if (E.idx < 0 || E.t < 15) return;
        var tipo = BIOMAS[E.idx].tipo, quadro = Math.floor(E.t * 3) % 4;
        var b0x = Math.floor((camera.x - LADO) / TAMB), b1x = Math.floor((camera.x + cw) / TAMB);
        var b0y = Math.floor((camera.y - LADO) / TAMB), b1y = Math.floor((camera.y + ch) / TAMB);
        ctx.imageSmoothingEnabled = false;
        for (var by = b0y; by <= b1y; by++) for (var bx = b0x; bx <= b1x; bx++) {
            var l = perigos(bx, by);
            for (var i = 0; i < l.length; i++) {
                var p = l[i];
                if (tipo === 'espinho') {
                    var s = ARTE && ARTE.prop ? ARTE.prop('espinho' + faseEspinho(p)) : null;
                    if (!s) continue;
                    for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) s.desenhar(ctx, p.x + a * 48, p.y + b * 48, 3);
                } else {
                    ctx.drawImage(poca(tipo, quadro), p.x, p.y, LADO, LADO);
                }
            }
        }
    }

    function atualizar(dt, jogo) {
        var jog = jogo.jogador, mundo = jogo.mundo;
        var idx = Math.min(BIOMAS.length - 1, Math.floor((jogo.inimigos.tempoDecorrido || 0) / PERIODO));
        if (E.jog !== jog) { // partida nova ou retomada: recomeça sem aviso
            E.jog = jog; E.t = jogo.inimigos.tempoDecorrido || 0; E.ox = jog.x; E.oy = jog.y;
            E.idx = idx; E.cor = BIOMAS[idx].cor; E.alfa = BIOMAS[idx].alfa;
            perigosCache.clear(); objCache.clear(); usados.clear();
        }
        E.t += dt;
        if (idx !== E.idx) {
            E.idx = idx;
            if (jogo.interface && jogo.interface.mostrarEventoAviso) {
                jogo.interface.mostrarEventoAviso('Novo lugar: ' + BIOMAS[idx].nome);
                setTimeout(function() { if (jogo.interface.esconderEventoAviso) jogo.interface.esconderEventoAviso(); }, 3000);
            }
        }
        // transição suave da tinta
        var alvo = BIOMAS[E.idx];
        if (E.cor !== alvo.cor) { E.alfa -= dt * 0.15; if (E.alfa <= 0) { E.alfa = 0; E.cor = alvo.cor; } }
        else if (E.alfa < alvo.alfa) E.alfa = Math.min(alvo.alfa, E.alfa + dt * 0.15);
        else if (E.alfa > alvo.alfa) E.alfa = Math.max(alvo.alfa, E.alfa - dt * 0.15);

        usarObjetos(jogo);

        // dano dos perigos (a invencibilidade curta do herói já limita a um golpe por 0,8 s)
        if (E.t < 15 || jog.invencivelAte > 0) return;
        var tipo = alvo.tipo, bx0 = Math.floor((jog.x - LADO) / TAMB), bx1 = Math.floor(jog.x / TAMB);
        var by0 = Math.floor((jog.y - LADO) / TAMB), by1 = Math.floor(jog.y / TAMB);
        for (var by = by0; by <= by1; by++) for (var bx = bx0; bx <= bx1; bx++) {
            var l = perigos(bx, by);
            for (var i = 0; i < l.length; i++) {
                var p = l[i];
                if (jog.x < p.x - 8 || jog.x > p.x + LADO + 8 || jog.y < p.y - 8 || jog.y > p.y + LADO + 8) continue;
                if (tipo === 'espinho' && faseEspinho(p) !== 3) continue;
                var dano = (tipo === 'espinho' ? 8 : 5) + E.idx * 2;
                var morto = jog.receberDano(dano, mundo);
                if (mundo) mundo.adicionarParticula(jog.x, jog.y - 10, 'dano', '-' + dano);
                if (morto && jogo.gameOver) jogo.gameOver();
                return;
            }
        }
    }

    return { atualizar: atualizar, desenharChao: desenharChao, decorar: decorar, BIOMAS: BIOMAS, _E: E, _perigos: perigos, _objetos: objetos, _usados: usados };
})();
