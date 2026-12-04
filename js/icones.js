// Ícones de interface em pixel art (12x12), pintados aqui e entregues ao CSS como variáveis --ico-*.
// Assim os botões e o HUD ficam no estilo do jogo, sem depender dos emojis do aparelho.
(function() {
    var COR = { o: '#1a0f2a', w: '#ffffff', y: '#ffd93d', g: '#c88a12', r: '#e04050', p: '#ff9fbc', c: '#7fd4ff', b: '#3a7bd5', k: '#9a93b0', G: '#6bcb77', m: '#b266ff' };

    function desenhar(fn) {
        var c = document.createElement('canvas');
        c.width = 12; c.height = 12;
        var g = c.getContext('2d');
        fn(g);
        return 'url(' + c.toDataURL() + ')';
    }
    // mapa de texto: cada caractere é um pixel ('.' = vazio)
    function mapa(linhas) {
        return desenhar(function(g) {
            for (var y = 0; y < linhas.length; y++) {
                for (var x = 0; x < linhas[y].length; x++) {
                    var k = linhas[y][x];
                    if (k !== '.' && COR[k]) { g.fillStyle = COR[k]; g.fillRect(x, y, 1, 1); }
                }
            }
        });
    }
    function lupa(sinal) {
        return desenhar(function(g) {
            // aro 8x8 (contorno escuro, vidro azul)
            for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
                var d = Math.hypot(x - 3.5, y - 3.5);
                if (d <= 4.1) { g.fillStyle = d > 3.1 ? COR.o : COR.b; g.fillRect(x, y, 1, 1); }
            }
            // cabo
            g.fillStyle = COR.o; g.fillRect(7, 7, 2, 2); g.fillRect(8, 8, 2, 2); g.fillRect(9, 9, 2, 2);
            g.fillStyle = COR.y; g.fillRect(8, 8, 1, 1); g.fillRect(9, 9, 1, 1); g.fillRect(10, 10, 1, 1);
            // sinal + ou −
            g.fillStyle = COR.y; g.fillRect(2, 3, 4, 2);
            if (sinal === '+') g.fillRect(3, 2, 2, 4);
        });
    }

    var ICONES = {
        pausa: mapa([
            '............', '.oooo..oooo.', '.oyyo..oyyo.', '.oyyo..oyyo.', '.oyyo..oyyo.', '.oyyo..oyyo.',
            '.oyyo..oyyo.', '.oyyo..oyyo.', '.oyyo..oyyo.', '.oyyo..oyyo.', '.oooo..oooo.', '............'
        ]),
        som: mapa([
            '............', '............', '.....o......', '....oo..o...', '..ooyo...o..', '..oyyo.o.o..',
            '..oyyo.o.o..', '..ooyo...o..', '....oo..o...', '.....o......', '............', '............'
        ]),
        mudo: mapa([
            '............', '............', '.....o......', '....oo.r..r.', '..ooyo..rr..', '..oyyo..rr..',
            '..oyyo..rr..', '..ooyo..rr..', '....oo.r..r.', '.....o......', '............', '............'
        ]),
        telacheia: mapa([
            '............', '.yyy....yyy.', '.y........y.', '.y........y.', '............', '............',
            '............', '............', '.y........y.', '.y........y.', '.yyy....yyy.', '............'
        ]),
        coracao: mapa([
            '............', '..ooo..ooo..', '.orrroorrro.', '.orprrrrrro.', '.orrrrrrrro.', '.orrrrrrrro.',
            '..orrrrrro..', '...orrrro...', '....orro....', '.....oo.....', '............', '............'
        ]),
        coracaoExtra: mapa([
            '............', '..ooo..ooo..', '.opppoopppo.', '.opwppppppo.', '.oppppppppo.', '.oppppppppo.',
            '..oppppppo..', '...oppppo...', '....oppo....', '.....oo.....', '............', '............'
        ]),
        moeda: mapa([
            '............', '....oooo....', '...oyyyyo...', '..oyyggyyo..', '..oyggggyo..', '..oyggggyo..',
            '..oyyggyyo..', '...oyyyyo...', '....oooo....', '............', '............', '............'
        ]),
        relogio: mapa([
            '............', '....oooo....', '..ooccccoo..', '.occcccccco.', '.occcooccco.', '.occcooccco.',
            '.occcooooco.', '.occcccccco.', '..ooccccoo..', '....oooo....', '............', '............'
        ]),
        lupaMais: lupa('+'),
        lupaMenos: lupa('-')
    };

    // ---- ícones do menu inicial (bau, trofeu, livro, engrenagem, controle): desenhados e depois contornados ----
    function contornar(g) {
        var d = g.getImageData(0, 0, 12, 12), a = d.data, marc = [];
        function op(x, y) { return x >= 0 && y >= 0 && x < 12 && y < 12 && a[(y * 12 + x) * 4 + 3] > 0; }
        for (var y = 0; y < 12; y++) for (var x = 0; x < 12; x++) {
            if (!op(x, y) && (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1))) marc.push([x, y]);
        }
        g.fillStyle = COR.o;
        for (var i = 0; i < marc.length; i++) g.fillRect(marc[i][0], marc[i][1], 1, 1);
    }
    function forma(fn) { return desenhar(function(g) { fn(g); contornar(g); }); }
    function ret(g, cor, x, y, w, h) { g.fillStyle = cor; g.fillRect(x, y, w, h); }
    var NOVOS = {
        bau: forma(function(g) {
            ret(g, COR.g, 1, 3, 10, 7); ret(g, COR.y, 1, 3, 10, 1); ret(g, COR.y, 1, 6, 10, 1);
            ret(g, COR.k, 5, 5, 2, 3); ret(g, COR.y, 5, 6, 2, 1);
        }),
        trofeu: forma(function(g) {
            ret(g, COR.y, 2, 1, 8, 4); ret(g, COR.y, 3, 5, 6, 1); ret(g, COR.y, 4, 6, 4, 1);
            ret(g, COR.g, 5, 7, 2, 2); ret(g, COR.y, 3, 9, 6, 2);
            ret(g, COR.w, 3, 2, 1, 2); ret(g, COR.y, 0, 2, 2, 1); ret(g, COR.y, 10, 2, 2, 1);
        }),
        livro: forma(function(g) {
            ret(g, COR.m, 1, 2, 5, 7); ret(g, COR.m, 6, 2, 5, 7); ret(g, COR.o, 5, 2, 2, 7);
            ret(g, COR.w, 2, 3, 3, 1); ret(g, COR.w, 2, 5, 3, 1); ret(g, COR.w, 7, 3, 3, 1); ret(g, COR.w, 7, 5, 3, 1);
        }),
        engrenagem: forma(function(g) {
            for (var y = 0; y < 12; y++) for (var x = 0; x < 12; x++) {
                var dx = x - 5.5, dy = y - 5.5, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
                var dente = Math.cos(8 * ang) > 0.2 && d <= 5.2;
                if (d < 1.8) continue;
                if (d <= 3.9 || dente) { g.fillStyle = COR.k; g.fillRect(x, y, 1, 1); }
            }
            ret(g, COR.w, 3, 3, 1, 1);
        }),
        controle: forma(function(g) {
            ret(g, COR.k, 1, 3, 10, 5); ret(g, COR.k, 0, 5, 3, 4); ret(g, COR.k, 9, 5, 3, 4);
            ret(g, COR.o, 3, 4, 1, 3); ret(g, COR.o, 2, 5, 3, 1);
            ret(g, COR.r, 8, 4, 1, 1); ret(g, COR.c, 9, 5, 1, 1); ret(g, COR.y, 7, 5, 1, 1);
        }),
        bota: forma(function(g) {
            ret(g, COR.r, 3, 2, 4, 6); ret(g, COR.r, 3, 7, 8, 3); ret(g, COR.w, 3, 9, 8, 1); ret(g, COR.p, 4, 3, 1, 3);
        }),
        espada: forma(function(g) {
            for (var i = 0; i < 8; i++) { ret(g, COR.c, 8 - i, 1 + i, 2, 2); }
            ret(g, COR.w, 8, 1, 1, 1); ret(g, COR.g, 1, 6, 5, 1); ret(g, COR.g, 3, 4, 1, 5); ret(g, COR.y, 1, 9, 2, 2);
        }),
        alvo: forma(function(g) {
            for (var y = 0; y < 12; y++) for (var x = 0; x < 12; x++) {
                var d = Math.hypot(x - 5.5, y - 5.5);
                if (d <= 5.4) { g.fillStyle = (d > 4.2 || (d > 1.8 && d <= 3)) ? COR.r : COR.w; g.fillRect(x, y, 1, 1); }
                if (d <= 1.4) { g.fillStyle = COR.r; g.fillRect(x, y, 1, 1); }
            }
        }),
        anel: forma(function(g) {
            for (var y = 0; y < 12; y++) for (var x = 0; x < 12; x++) {
                var d = Math.hypot(x - 5.5, y - 7), dd = Math.hypot(x - 5.5, y - 7);
                if (dd <= 4.2 && dd > 2.4) { g.fillStyle = COR.y; g.fillRect(x, y, 1, 1); }
            }
            ret(g, COR.c, 4, 1, 4, 3); ret(g, COR.w, 5, 1, 1, 1);
        }),
        lupa: lupa(''),
        ima: forma(function(g) {
            ret(g, COR.r, 1, 2, 3, 6); ret(g, COR.r, 8, 2, 3, 6); ret(g, COR.r, 1, 7, 10, 3); ret(g, COR.k, 1, 2, 3, 2); ret(g, COR.k, 8, 2, 3, 2); ret(g, COR.o, 4, 2, 4, 5);
        }),
        trevo: forma(function(g) {
            ret(g, COR.G, 2, 1, 4, 4); ret(g, COR.G, 6, 1, 4, 4); ret(g, COR.G, 2, 5, 4, 4); ret(g, COR.G, 6, 5, 4, 4); ret(g, COR.g, 5, 8, 2, 3); ret(g, COR.o, 5, 4, 2, 2);
        }),
        caveira: forma(function(g) {
            ret(g, COR.w, 2, 1, 8, 6); ret(g, COR.w, 3, 7, 6, 3); ret(g, COR.o, 3, 3, 2, 2); ret(g, COR.o, 7, 3, 2, 2); ret(g, COR.o, 5, 6, 2, 1); ret(g, COR.o, 4, 8, 1, 2); ret(g, COR.o, 7, 8, 1, 2);
        }),
        estrela: forma(function(g) {
            ret(g, COR.y, 5, 0, 2, 12); ret(g, COR.y, 0, 5, 12, 2); ret(g, COR.y, 3, 3, 6, 6); ret(g, COR.w, 5, 5, 2, 2);
        }),
        frasco: forma(function(g) {
            ret(g, COR.k, 4, 0, 4, 3); ret(g, COR.G, 2, 6, 8, 5); ret(g, COR.G, 3, 3, 6, 3); ret(g, COR.w, 3, 7, 1, 2);
        }),
        chave: forma(function(g) {
            ret(g, COR.y, 1, 1, 5, 5); ret(g, COR.o, 3, 3, 1, 1); ret(g, COR.y, 5, 5, 2, 2); ret(g, COR.y, 7, 7, 2, 2); ret(g, COR.y, 9, 9, 2, 2); ret(g, COR.g, 8, 6, 2, 1);
        }),
        pao: forma(function(g) {
            ret(g, COR.g, 1, 4, 10, 6); ret(g, COR.y, 2, 3, 8, 4); ret(g, COR.w, 3, 4, 2, 1); ret(g, COR.g, 4, 6, 1, 3); ret(g, COR.g, 7, 6, 1, 3);
        }),
        raio: forma(function(g) {
            ret(g, COR.y, 6, 0, 3, 3); ret(g, COR.y, 4, 3, 4, 3); ret(g, COR.y, 3, 6, 5, 2); ret(g, COR.y, 5, 8, 3, 2); ret(g, COR.y, 4, 10, 2, 2); ret(g, COR.w, 6, 1, 1, 2);
        }),
        coracaoVerde: mapa([
            '............', '..ooo..ooo..', '.oGGGooGGGo.', '.oGwGGGGGGo.', '.oGGGGGGGGo.', '.oGGGGGGGGo.',
            '..oGGGGGGo..', '...oGGGGo...', '....oGGo....', '.....oo.....', '............', '............'
        ])
    };
    for (var nn in NOVOS) ICONES[nn] = NOVOS[nn];
    // ICO('moeda') devolve o HTML de um ícone de pixel; nomes desconhecidos (emoji) voltam como texto.
    window.ICO = function(n) { return ICONES[n] ? '<i class="pxi" style="background-image:var(--ico-' + n.replace(/([A-Z])/g, function(m) { return '-' + m.toLowerCase(); }) + ')"></i>' : n; };
    var raiz = document.documentElement.style;
    for (var nome in ICONES) {
        raiz.setProperty('--ico-' + nome.replace(/([A-Z])/g, function(m) { return '-' + m.toLowerCase(); }), ICONES[nome]);
    }
})();
