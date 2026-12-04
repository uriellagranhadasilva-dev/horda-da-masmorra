// Jogador - herói que se move, ataca automaticamente, ganha XP e upgrades
var Jogador = (function() {
    function Jogador(larguraMundo, alturaMundo, heroiData) {
        heroiData = heroiData || { id: 'cavaleiro', stats: { vida: 100, velocidade: 1.0, dano: 1.0, area: 1.0 }, armaInicial: 'basica', cor: '#00d9ff' };

        this.x = larguraMundo / 2;
        this.y = alturaMundo / 2;
        this.raio = 14;

        this.heroiId = heroiData.id;
        this.heroiStats = heroiData.stats;
        this.armaInicial = heroiData.armaInicial;
        this.heroiCor = heroiData.cor;

        this.vidaMax = Math.floor(100 * this.heroiStats.vida / 100);
        this.vida = this.vidaMax;

        this.nivel = 1;
        this.xp = 0;
        this.xpProximo = 80;
        this.ouro = 0;
        this.inimigosMortos = 0;
        this.tempoSobrevivido = 0;

        this.armas = [];
        this.passivos = []; // Itens passivos (Etapa 8)
        this.tempoUltimoAtaque = 0;

        // Multiplicadores de upgrades (base + herói)
        this.danoMult = this.heroiStats.dano;
        this.velAtaqueMult = 1;
        this.areaMult = this.heroiStats.area;
        this.projeteisExtra = 0;
        this.penetracao = 0;
        this.regenVida = 0;
        this.velocidade = 220; // Velocidade base do herói (px/s)
        this.velocidadeMult = this.heroiStats.velocidade;
        this.sorteMult = 1;
        this.imuneTempo = 0;

        // Raio de atração de XP/Ouro (base 120/150, aumentado por melhoria imãXP)
        this.raioAtracaoXP = 120;
        this.raioAtracaoOuro = 150;

        // Sprite pixel art do herói
        this.sprite = SpriteFactory.heroi(this.heroiCor);
        this.direcao = 0;
        this.animFrame = 0;
        this.animTempo = 0;
        this.movendo = false;

        this.invencivelAte = 0;
        this.piscando = false;
    }

    Jogador.prototype.atualizar = function(dt, entrada, larguraMundo, alturaMundo) {
        var dir = entrada.obterDirecao();
        this.movendo = (dir.x !== 0 || dir.y !== 0);
        if (this.movendo) { this.ultimaDirX = dir.x; this.ultimaDirY = dir.y; } // para armas que miram para onde o herói anda

        if (this.movendo) {
            if (Math.abs(dir.x) > Math.abs(dir.y)) {
                this.direcao = dir.x > 0 ? 1 : 3;
            } else {
                this.direcao = dir.y > 0 ? 0 : 2;
            }
        }

        var fLento = 1;
        if (this.lentidao > 0) { this.lentidao -= dt; fLento = 0.55; } // preso na teia da Rainha
        var novaX = this.x + dir.x * this.velocidade * this.velocidadeMult * fLento * dt;
        var novaY = this.y + dir.y * this.velocidade * this.velocidadeMult * fLento * dt;

        var margem = this.raio + 2;
        this.x = Math.max(margem, Math.min(larguraMundo - margem, novaX));
        this.y = Math.max(margem, Math.min(alturaMundo - margem, novaY));

        if (this.regenVida > 0 && this.vida < this.vidaMax) {
            this.vida = Math.min(this.vidaMax, this.vida + this.regenVida * dt);
        }

        if (this.movendo) {
            this.animTempo += dt * 10;
            this.animFrame = Math.floor(this.animTempo) % 4;
        } else {
            this.animFrame = 0;
            this.animTempo = 0;
        }

        if (this.invencivelAte > 0) {
            this.invencivelAte -= dt * 1000;
            this.piscando = Math.floor(this.invencivelAte / 100) % 2 === 0;
        } else {
            this.piscando = false;
        }
    };

    // contato = golpe corpo a corpo de inimigo: invencibilidade bem curta (cada inimigo tem o seu próprio intervalo)
    Jogador.prototype.receberDano = function(qtd, mundo, contato) {
        if (this.invencivelAte > 0) return false;

        this.vida -= qtd;
        this.invencivelAte = contato ? 250 : 800;
        // Vibração curta no celular ao levar dano (no máximo a cada 0,3 s)
        var agoraVib = Date.now();
        if (navigator.vibrate && agoraVib - (this._ultimaVibracao || 0) > 300) {
            this._ultimaVibracao = agoraVib;
            try { navigator.vibrate(this.vida <= 0 ? [60, 40, 120] : 25); } catch (e) {}
        }

        // Flash vermelho ao levar dano (Etapa 11)
        if (mundo && typeof mundo.flashDano === 'function') {
            mundo.flashDano();
        }

        if (this.vida <= 0) {
            this.vida = 0;
            return true;
        }
        return false;
    };

    Jogador.prototype.ganharXp = function(qtd) {
        this.xp += Math.floor(qtd * this.sorteMult * (this.xpMult || 1));
        var subiu = false;
        while (this.xp >= this.xpProximo) {
            this.xp -= this.xpProximo;
            this.nivel++;
            this.xpProximo = Math.floor(this.xpProximo * 1.45);
            this.vidaMax += 12;
            this.vida += 12; // subir de nível não cura: só aumenta a vida máxima
            subiu = true;
        }
        return subiu;
    };

    Jogador.prototype.ganharOuro = function(qtd) {
        this.ouro += Math.floor(qtd * this.sorteMult);
    };

    Jogador.prototype.aplicarUpgrade = function(upgrade) {
        switch (upgrade.tipo) {
            case 'dano':
                this.danoMult += upgrade.valor;
                break;
            case 'velAtaque':
                this.velAtaqueMult += upgrade.valor;
                break;
            case 'area':
                this.areaMult += upgrade.valor;
                break;
            case 'projeteis':
                this.projeteisExtra += upgrade.valor;
                break;
            case 'penetracao':
                this.penetracao += upgrade.valor;
                break;
            case 'vidaMax':
                this.vidaMax += upgrade.valor;
                this.vida += upgrade.valor;
                break;
            case 'regen':
                this.regenVida += upgrade.valor;
                break;
            case 'velocidade':
                this.velocidadeMult += upgrade.valor;
                break;
            case 'sorte':
                this.sorteMult += upgrade.valor;
                break;
            case 'imaXP':
                this.raioAtracaoXP += upgrade.valor;
                this.raioAtracaoOuro += upgrade.valor * 1.25;
                break;
            case 'novaArmaFogo':
            case 'novaArmaRaio':
            case 'novaArmaVeneno':
            case 'novaArmaSagrado':
            case 'novaArmaSombras':
            case 'novaArmaTrovao':
            case 'novaArmaVento':
                break;
        }
    };

    // Adicionar item passivo (Etapa 8)
    Jogador.prototype.adicionarPassivo = function(passivo) {
        if (this.passivos.length >= 6) return false; // Limite de 6 passivos
        var jaTem = this.passivos.some(function(p) { return p.id === passivo.id; });
        if (jaTem) return false;
        this.passivos.push(passivo);
        passivo.aplicarEfeito();
        return true;
    };

    // Melhorar passivo existente
    Jogador.prototype.melhorarPassivo = function(passivoId) {
        var passivo = this.passivos.find(function(p) { return p.id === passivoId; });
        if (passivo && passivo.nivel < passivo.maxNivel) {
            passivo.melhorar();
            return true;
        }
        return false;
    };

    // Verificar se tem passivo específico
    Jogador.prototype.temPassivo = function(passivoId) {
        return this.passivos.some(function(p) { return p.id === passivoId; });
    };

    // Obter nível do passivo
    Jogador.prototype.getNivelPassivo = function(passivoId) {
        var passivo = this.passivos.find(function(p) { return p.id === passivoId; });
        return passivo ? passivo.nivel : 0;
    };

    Jogador.prototype.desenhar = function(ctx) {
        if (this.piscando) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.imageSmoothingEnabled = false;

        var escala = 2;
        var sprite = this.sprite[this.direcao][this.animFrame];
        // Sombra no chão
        ctx.fillStyle = 'rgba(0,0,0,0.38)';
        ctx.beginPath();
        ctx.ellipse(0, sprite ? sprite.altura * escala / 2 - 5 : 19, 15, 5.5, 0, 0, Math.PI * 2); // sombra nos pés
        ctx.fill();
        // anel claro nos pés: o herói não some no meio dos ataques e dos inimigos
        ctx.strokeStyle = 'rgba(255, 230, 160, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, sprite ? sprite.altura * escala / 2 - 5 : 19, 17, 6.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        if (sprite) {
            // Centralizar sprite baseado nas dimensões reais (como inimigos)
            var offsetX = -sprite.largura / 2 * escala;
            var offsetY = -sprite.altura / 2 * escala;
            sprite.desenhar(ctx, offsetX, offsetY, escala);
        }

        if (this.nivel >= 10) {
            ctx.fillStyle = '#ffd93d';
            ctx.beginPath();
            ctx.arc(0, -sprite.altura / 2 * escala - 4, 4 + Math.sin(this.tempoSobrevivido * 5) * 2, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    };

    return Jogador;
})();


// ============================================================
// SpriteFactory - Gera sprites pixel art por código
// ============================================================
var SpriteFactory = (function() {
    function criarSprite(pixels, largura, altura) {
        var canvas = document.createElement('canvas');
        canvas.width = largura;
        canvas.height = altura;
        var ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        var imgData = ctx.createImageData(largura, altura);
        var data = imgData.data;

        for (var y = 0; y < altura; y++) {
            for (var x = 0; x < largura; x++) {
                var cor = pixels[y][x];
                var idx = (y * largura + x) * 4;
                if (cor) {
                    data[idx] = cor[0];
                    data[idx + 1] = cor[1];
                    data[idx + 2] = cor[2];
                    data[idx + 3] = cor[3] !== undefined ? cor[3] : 255;
                } else {
                    data[idx + 3] = 0;
                }
            }
        }
        ctx.putImageData(imgData, 0, 0);

        return {
            canvas: canvas,
            largura: largura,
            altura: altura,
            desenhar: function(ctx, x, y, escala) {
                escala = escala || 1;
                ctx.drawImage(this.canvas, x, y, this.largura * escala, this.altura * escala);
            }
        };
    }

    // Paleta base (será modificada por herói)
    var CORES_BASE = {
        heroiPele: [255, 220, 180, 255],
        heroiCabelo: [60, 40, 30, 255],
        heroiOlho: [255, 255, 255, 255],
        heroiPupila: [0, 100, 200, 255],
        heroiArma: [180, 180, 200, 255],
        heroiArmaBrilho: [220, 220, 255, 255],

        basicoCorpo: [255, 80, 80, 255],
        basicoDetalhe: [200, 40, 40, 255],
        basicoOlho: [255, 255, 255, 255],

        rapidoCorpo: [255, 180, 0, 255],
        rapidoDetalhe: [200, 140, 0, 255],
        rapidoOlho: [255, 255, 255, 255],

        tanqueCorpo: [100, 60, 200, 255],
        tanqueDetalhe: [60, 30, 150, 255],
        tanqueArmadura: [140, 100, 230, 255],
        tanqueOlho: [255, 255, 255, 255],

        fantasmaCorpo: [180, 150, 255, 200],
        fantasmaDetalhe: [140, 100, 220, 255],
        fantasmaOlho: [255, 100, 255, 255],

        eliteCorpo: [255, 40, 180, 255],
        eliteDetalhe: [200, 0, 140, 255],
        eliteBrilho: [255, 150, 255, 255],
        eliteOlho: [255, 255, 255, 255],

        chefeCorpo: [220, 0, 0, 255],
        chefeDetalhe: [180, 0, 0, 255],
        chefeArmadura: [120, 80, 40, 255],
        chefeOlho: [255, 255, 0, 255],
        chefeChifre: [100, 60, 30, 255],

        projBasico: [0, 200, 255, 255],
        projFogo: [255, 100, 0, 255],
        projFogoNucleo: [255, 220, 0, 255],
        projRaio: [60, 180, 255, 255],
        projVeneno: [60, 255, 80, 255],
        projSagrado: [255, 255, 120, 255],
        projSombras: [170, 60, 255, 255],
        projTrovao: [255, 255, 60, 255],
        projVento: [120, 255, 255, 255],

        xpCor: [80, 220, 100, 255],
        xpBrilho: [140, 255, 160, 255],
        ouroCor: [255, 220, 40, 255],
        ouroBrilho: [255, 255, 150, 255],

        danoNum: [255, 60, 60, 255],
        curaNum: [60, 255, 100, 255],
        criticoNum: [255, 255, 0, 255],
        xpNum: [80, 255, 100, 255],

        chao1: [35, 35, 55, 255],
        chao2: [30, 30, 50, 255],
        chaoDetalhe: [50, 50, 80, 255],
        bordaMundo: [0, 180, 255, 255]
    };

    function _hexParaRgb(hex) {
        var r = parseInt(hex.slice(1, 3), 16);
        var g = parseInt(hex.slice(3, 5), 16);
        var b = parseInt(hex.slice(5, 7), 16);
        return [r, g, b, 255];
    }

    function _getCoresHeroi(heroiCor) {
        var rgb = _hexParaRgb(heroiCor);
        var r = rgb[0], g = rgb[1], b = rgb[2];
        var escuro = [Math.floor(r * 0.6), Math.floor(g * 0.6), Math.floor(b * 0.6), 255];
        var claro = [Math.min(255, r + 40), Math.min(255, g + 40), Math.min(255, b + 40), 255];

        return {
            heroiRoupa: rgb,
            heroiRoupaEscuro: escuro,
            heroiArma: claro,
            heroiArmaBrilho: [Math.min(255, r + 80), Math.min(255, g + 80), Math.min(255, b + 80), 255]
        };
    }

    // ============================================================
    // HERÓIS - 6 heróis únicos (Etapa 9)
    // Cada um com silhueta distinta: Aldric (Cavaleiro), Lira (Arqueira), Morgana (Maga),
    // Brom (Anão Bárbaro), Nyx (Ladina), Sol (Clérigo)
    // 4 direções x 4 frames (24x24), contorno escuro, paleta compartilhada
    // ============================================================
    function criarHeroi(heroiIdOuCor) {
        // Se for uma cor hex, usar genérico (para compatibilidade/silhuetas)
        // Se for ID de herói, criar sprite específico
        var heroiId = null;
        var heroiCor = '#00d9ff';
        var heroisId = ['aldric', 'lira', 'morgana', 'brom', 'nyx', 'sol'];
        if (heroisId.indexOf(heroiIdOuCor) >= 0) {
            heroiId = heroiIdOuCor;
            var heroiData = Loja.obterHeroi(heroiId);
            heroiCor = heroiData.cor;
        } else if (typeof heroiIdOuCor === 'string' && heroiIdOuCor.startsWith('#')) {
            heroiCor = heroiIdOuCor;
            // a cor de um herói conhecido leva ao desenho dele (silhuetas escuras não casam com nenhum)
            try {
                var todosH = Loja.obterTodosHerois();
                for (var hi = 0; hi < todosH.length; hi++) {
                    if (todosH[hi].cor && todosH[hi].cor.toLowerCase() === heroiIdOuCor.toLowerCase() && heroisId.indexOf(todosH[hi].id) >= 0) {
                        heroiId = todosH[hi].id;
                        break;
                    }
                }
            } catch (e) { /* sem loja: usa o genérico */ }
        }

        if (heroiId) {
            var pintadoH = criarHeroiPintado(heroiId);
            if (pintadoH) return pintadoH;
        }

        var coresHeroi = _getCoresHeroi(heroiCor);
        var CORES = Object.assign({}, CORES_BASE, coresHeroi);

        var sprites = [[], [], [], []];
        var tamanho = 24;
        var centro = tamanho / 2; // 12

        // Configurações específicas por herói
        var config = _getConfigHeroi(heroiId, CORES);

        for (var dir = 0; dir < 4; dir++) {
            for (var frame = 0; frame < 4; frame++) {
                var p = criarCanvas(tamanho, tamanho);
                var ctx = p.ctx;
                var d = p.data;

                var pernaOffset = 0;
                if (frame === 1) pernaOffset = -1;
                else if (frame === 3) pernaOffset = 1;

                _desenharHeroiEspecifico(ctx, d, centro, dir, frame, pernaOffset, config, CORES, heroiId);
                acabamentoSprite(d, tamanho, _sementeTexto(heroiId || heroiCor));

                sprites[dir][frame] = criarSpriteFromData(p.data, tamanho, tamanho);
            }
        }

        return sprites;
    }

    function _getConfigHeroi(heroiId, CORES) {
        // Configurações base compartilhadas
        var base = {
            larguraCorpo: 12, alturaCorpo: 8,
            larguraCabeca: 8, alturaCabeca: 6,
            offsetCabecaY: -8,
            corPele: CORES.heroiPele,
            corCabelo: CORES.heroiCabelo,
            corOlho: CORES.heroiOlho,
            corPupila: CORES.heroiPupila,
            corRoupa: CORES.heroiRoupa,
            corRoupaEscuro: CORES.heroiRoupaEscuro,
            corArma: CORES.heroiArma,
            corArmaBrilho: CORES.heroiArmaBrilho,
            // Itens específicos (sobrescritos por herói)
            temElmo: false, temPluma: false, temEscudo: false,
            temCapuz: false, temArco: false,
            temChapeu: false, temManto: false, temOrbe: false,
            temBarba: false, temMachado: false,
            temCapa: false, temAdagas: false,
            temRobe: false, temCajado: false, temHalo: false,
            corpoOffsetY: 0, // para anão mais baixo
            pernasLargas: false,
            bracoOffsetExtra: 0
        };

        if (!heroiId) return base;

        switch (heroiId) {
            case 'aldric': // Cavaleiro - Largo, elmo com pluma, escudo
                return Object.assign({}, base, {
                    larguraCorpo: 14, alturaCorpo: 9,
                    temElmo: true, temPluma: true, temEscudo: true,
                    corCabelo: [100, 80, 40, 255], // pluma dourada
                    pernasLargas: true,
                    bracoOffsetExtra: 1
                });

            case 'lira': // Arqueira - Fina, capuz pontudo, arco grande
                return Object.assign({}, base, {
                    larguraCorpo: 10, alturaCorpo: 10,
                    larguraCabeca: 7, alturaCabeca: 8,
                    offsetCabecaY: -9,
                    temCapuz: true,
                    temArco: true,
                    corCabelo: [60, 40, 30, 255],
                    corpoOffsetY: -1
                });

            case 'morgana': // Maga - Triangular (manto longo), chapéu alto
                return Object.assign({}, base, {
                    larguraCorpo: 10, alturaCorpo: 12,
                    larguraCabeca: 7, alturaCabeca: 5,
                    offsetCabecaY: -10,
                    temChapeu: true, temManto: true, temOrbe: true,
                    corCabelo: [80, 40, 100, 255], // roxo
                    corpoOffsetY: 0
                });

            case 'brom': // Anão Bárbaro - Baixo e largo, barba, machado enorme
                return Object.assign({}, base, {
                    larguraCorpo: 16, alturaCorpo: 7,
                    larguraCabeca: 10, alturaCabeca: 5,
                    offsetCabecaY: -6,
                    temBarba: true, temMachado: true, temElmo: true,
                    corCabelo: [139, 69, 19, 255], // marrom ferrugem
                    corpoOffsetY: 2, // mais baixo
                    pernasLargas: true
                });

            case 'nyx': // Ladina - Esguia, capa curta, adagas
                return Object.assign({}, base, {
                    larguraCorpo: 9, alturaCorpo: 11,
                    larguraCabeca: 6, alturaCabeca: 6,
                    offsetCabecaY: -9,
                    temCapa: true, temAdagas: true, temCapuz: true,
                    corCabelo: [80, 60, 100, 255], // cinza-azulado/magenta
                    corpoOffsetY: -1
                });

            case 'sol': // Clérigo - Robe claro, cajado com halo
                return Object.assign({}, base, {
                    larguraCorpo: 11, alturaCorpo: 10,
                    larguraCabeca: 8, alturaCabeca: 6,
                    offsetCabecaY: -9,
                    temRobe: true, temCajado: true, temHalo: true,
                    corCabelo: [255, 215, 0, 255], // dourado
                    corPele: [255, 240, 220, 255], // pele mais clara
                    corpoOffsetY: 0
                });

            default:
                return base;
        }
    }

    function _desenharHeroiEspecifico(ctx, data, centro, dir, frame, pernaOffset, config, CORES, heroiId) {
        var c = config;
        var corpoY = centro - 2 + c.corpoOffsetY;

        // ===== PERNAS =====
        var pernaLargura = c.pernasLargas ? 3 : 2;
        var pernaX1 = centro - (c.larguraCorpo / 2) + 1;
        var pernaX2 = centro + (c.larguraCorpo / 2) - pernaLargura;
        desenharRet(ctx, data, pernaX1, centro + 4 + pernaOffset + c.corpoOffsetY, pernaLargura, 4, c.corRoupaEscuro);
        desenharRet(ctx, data, pernaX2, centro + 4 - pernaOffset + c.corpoOffsetY, pernaLargura, 4, c.corRoupaEscuro);

        // ===== CORPO =====
        var corpoX = centro - c.larguraCorpo / 2;
        desenharRet(ctx, data, corpoX, corpoY, c.larguraCorpo, c.alturaCorpo, c.corRoupa);
        desenharRet(ctx, data, corpoX + 1, corpoY + 1, c.larguraCorpo - 2, c.alturaCorpo - 2, c.corRoupaEscuro);

        // Manto (Maga) - forma triangular
        if (c.temManto) {
            var mantoBase = corpoY + c.alturaCorpo;
            for (var i = 0; i < 4; i++) {
                desenharRet(ctx, data, centro - 5 + i, mantoBase + i, 1, 6 - i, c.corRoupaEscuro);
            }
        }

        // Capa curta (Ladina)
        if (c.temCapa) {
            desenharRet(ctx, data, centro - 6, corpoY + 1, 12, 5, [c.corRoupa[0], c.corRoupa[1], c.corRoupa[2], 200]);
            desenharRet(ctx, data, centro - 5, corpoY + 2, 10, 3, [c.corRoupaEscuro[0], c.corRoupaEscuro[1], c.corRoupaEscuro[2], 200]);
        }

        // Robe (Clérigo) - mais longo
        if (c.temRobe) {
            desenharRet(ctx, data, centro - 5, corpoY + c.alturaCorpo - 2, 10, 6, [255, 250, 230, 255]);
            desenharRet(ctx, data, centro - 4, corpoY + c.alturaCorpo - 1, 8, 4, [240, 230, 200, 255]);
        }

        // ===== BRAÇOS =====
        var bracoOffset = pernaOffset * -1 + c.bracoOffsetExtra;
        var bracoXDir = centro + c.larguraCorpo / 2;
        var bracoXEsq = centro - c.larguraCorpo / 2 - 3;

        if (dir === 1) { // Direita
            // Braço direito estendido (segurando arma)
            desenharRet(ctx, data, bracoXDir, corpoY + bracoOffset + 1, 4, 7, c.corRoupa);
            desenharRet(ctx, data, bracoXDir + 4, corpoY + 2 + bracoOffset, 2, 3, c.corPele);
            // Braço esquerdo
            desenharRet(ctx, data, bracoXEsq, corpoY - bracoOffset + 1, 3, 6, c.corRoupa);
        } else if (dir === 3) { // Esquerda
            // Braço esquerdo estendido
            desenharRet(ctx, data, bracoXEsq, corpoY - bracoOffset + 1, 4, 7, c.corRoupa);
            desenharRet(ctx, data, bracoXEsq - 2, corpoY + 2 - bracoOffset, 2, 3, c.corPele);
            // Braço direito
            desenharRet(ctx, data, bracoXDir, corpoY + bracoOffset + 1, 3, 6, c.corRoupa);
        } else { // Cima/Baixo
            desenharRet(ctx, data, bracoXEsq, corpoY + bracoOffset + 1, 3, 6, c.corRoupa);
            desenharRet(ctx, data, bracoXDir, corpoY - bracoOffset + 1, 3, 6, c.corRoupa);
        }

        // ===== CABEÇA =====
        var cabecaX = centro - c.larguraCabeca / 2;
        var cabecaY = centro + c.offsetCabecaY + c.corpoOffsetY;
        desenharRet(ctx, data, cabecaX, cabecaY, c.larguraCabeca, c.alturaCabeca, c.corPele);

        // Cabelo/Elmo/Chapéu/Capuz
        if (c.temElmo) {
            // Elmo (Cavaleiro/Anão)
            desenharRet(ctx, data, cabecaX - 1, cabecaY - 3, c.larguraCabeca + 2, 4, [80, 80, 100, 255]); // metal
            desenharRet(ctx, data, cabecaX, cabecaY - 2, c.larguraCabeca, 2, [120, 120, 140, 255]); // brilho
            // Pluma (Cavaleiro)
            if (c.temPluma && heroiId === 'aldric') {
                desenharRet(ctx, data, centro - 1, cabecaY - 6, 2, 4, c.corCabelo);
            }
        } else if (c.temChapeu) {
            // Chapéu cônico alto (Maga)
            for (var h = 0; h < 6; h++) {
                var larg = c.larguraCabeca - h;
                var xIni = centro - larg / 2;
                desenharRet(ctx, data, xIni, cabecaY - 3 - h, larg, 1, c.corCabelo);
            }
            // Faixa do chapéu
            desenharRet(ctx, data, cabecaX - 1, cabecaY, c.larguraCabeca + 2, 1, [255, 215, 0, 255]);
        } else if (c.temCapuz) {
            // Capuz pontudo (Arqueira/Ladina)
            desenharRet(ctx, data, cabecaX - 1, cabecaY - 4, c.larguraCabeca + 2, 5, c.corRoupa);
            // Ponta do capuz
            desenharRet(ctx, data, centro - 1, cabecaY - 6, 2, 2, c.corRoupaEscuro);
        } else {
            // Cabelo normal
            desenharRet(ctx, data, cabecaX, cabecaY, c.larguraCabeca, 2, c.corCabelo);
        }

        // Barba (Anão)
        if (c.temBarba) {
            desenharRet(ctx, data, cabecaX, cabecaY + c.alturaCabeca - 2, c.larguraCabeca, 3, c.corCabelo);
        }

        // Halo (Clérigo)
        if (c.temHalo) {
            // Desenhar halo como anel acima da cabeça
            var haloY = cabecaY - 4;
            desenharRet(ctx, data, centro - 6, haloY, 12, 2, [255, 215, 0, 180]);
            desenharRet(ctx, data, centro - 5, haloY - 1, 10, 1, [255, 230, 100, 200]);
        }

        // ===== OLHOS =====
        var olhoX = dir === 1 ? centro + 1 : (dir === 3 ? centro - 4 : centro - 2);
        var olhoY = cabecaY + 1;
        if (dir === 2) olhoY = cabecaY + 2;
        if (c.temElmo || c.temCapuz) olhoY += 1; // olhos mais baixos com elmo/capuz
        desenharRet(ctx, data, olhoX, olhoY, 2, 2, c.corOlho);
        desenharRet(ctx, data, olhoX + 4, olhoY, 2, 2, c.corOlho);
        desenharRet(ctx, data, olhoX + (dir === 1 ? 1 : 0), olhoY + (dir === 2 ? 1 : 0), 1, 1, c.corPupila);
        desenharRet(ctx, data, olhoX + 4 + (dir === 1 ? 1 : 0), olhoY + (dir === 2 ? 1 : 0), 1, 1, c.corPupila);

        // ===== ITENS ESPECÍFICOS (armas, escudo, etc.) =====
        // Direções: 0=cima, 1=direita, 2=baixo, 3=esquerda

        // ESCUDO (Cavaleiro) - no braço esquerdo
        if (c.temEscudo && (dir === 3 || dir === 2 || dir === 0)) {
            var escudoX = dir === 3 ? centro - c.larguraCorpo / 2 - 5 : centro - 5;
            var escudoY = corpoY + 1;
            desenharRet(ctx, data, escudoX, escudoY, 5, 8, [100, 100, 130, 255]);
            desenharRet(ctx, data, escudoX + 1, escudoY + 1, 3, 6, [150, 150, 180, 255]);
            // Brasão
            desenharRet(ctx, data, escudoX + 1, escudoY + 2, 3, 2, c.corArmaBrilho);
        }

        // ARCO (Arqueira) - grande, curvado
        if (c.temArco) {
            if (dir === 1 || dir === 0) {
                // Arco no braço estendido (direita/cima)
                var arcoX = centro + c.larguraCorpo / 2 + 2;
                var arcoY = corpoY - 2;
                // Curva do arco
                for (var a = 0; a < 10; a++) {
                    var curva = Math.abs(a - 4.5) * 0.8;
                    desenharRet(ctx, data, arcoX + a, arcoY + Math.floor(curva), 1, 1, [100, 70, 30, 255]);
                }
                // Corda
                desenharRet(ctx, data, arcoX, arcoY + 1, 10, 1, [200, 200, 200, 255]);
            }
        }

        // ORBE (Maga) - flutuando acima da mão
        if (c.temOrbe) {
            if (dir === 1 || dir === 0) {
                var orbeX = centro + c.larguraCorpo / 2 + 3;
                var orbeY = corpoY - 5;
                desenharCirculoPixel(ctx, data, orbeX, orbeY, 3, c.corArma);
                desenharCirculoPixel(ctx, data, orbeX, orbeY, 2, c.corArmaBrilho);
                // Brilho
                desenharRet(ctx, data, orbeX - 1, orbeY - 1, 1, 1, [255, 255, 255, 255]);
            }
        }

        // MACHADO (Anão Bárbaro) - enorme
        if (c.temMachado) {
            if (dir === 1 || dir === 0) {
                var machadoX = centro + c.larguraCorpo / 2 + 1;
                var machadoY = corpoY - 6;
                // Cabo
                desenharRet(ctx, data, machadoX, machadoY, 2, 12, [80, 50, 20, 255]);
                // Lâmina
                desenharRet(ctx, data, machadoX - 3, machadoY - 2, 8, 5, [150, 150, 160, 255]);
                desenharRet(ctx, data, machadoX - 2, machadoY - 1, 6, 3, [180, 180, 190, 255]);
                // Detalhe da lâmina
                desenharRet(ctx, data, machadoX, machadoY, 2, 2, [255, 100, 100, 255]);
            }
        }

        // ADAGAS (Ladina) - duas adagas cruzadas
        if (c.temAdagas) {
            if (dir === 1 || dir === 0) {
                var adagaX = centro + c.larguraCorpo / 2 + 2;
                var adagaY = corpoY;
                // Adaga 1
                desenharRet(ctx, data, adagaX, adagaY - 2, 1, 8, [180, 180, 200, 255]);
                desenharRet(ctx, data, adagaX - 1, adagaY - 4, 3, 2, [150, 150, 170, 255]);
                // Adaga 2 (atrás)
                desenharRet(ctx, data, adagaX + 2, adagaY, 1, 8, [160, 160, 180, 255]);
                desenharRet(ctx, data, adagaX + 1, adagaY - 2, 3, 2, [130, 130, 150, 255]);
            }
        }

        // CAJADO COM HALO (Clérigo)
        if (c.temCajado) {
            if (dir === 1 || dir === 0) {
                var cajadoX = centro + c.larguraCorpo / 2 + 2;
                var cajadoY = corpoY - 8;
                // Cabo do cajado
                desenharRet(ctx, data, cajadoX, cajadoY, 2, 14, [139, 110, 60, 255]);
                // Topo ornamental
                desenharCirculoPixel(ctx, data, cajadoX + 1, cajadoY - 1, 3, [255, 215, 0, 255]);
                desenharCirculoPixel(ctx, data, cajadoX + 1, cajadoY - 1, 2, [255, 240, 150, 255]);
                // Halo no topo
                desenharRet(ctx, data, cajadoX - 3, cajadoY - 4, 8, 2, [255, 215, 0, 180]);
            }
        }

        // ESPADA GENÉRICA (fallback para heróis sem arma específica nas direções certas)
        // Desenhada apenas para cima/direita como antes
        if (!c.temEscudo && !c.temArco && !c.temOrbe && !c.temMachado && !c.temAdagas && !c.temCajado) {
            if (dir === 0 || dir === 1) {
                desenharRet(ctx, data, centro + 6, centro - 12, 2, 10, c.corArma);
                desenharRet(ctx, data, centro + 5, centro - 13, 4, 2, c.corArma);
                desenharRet(ctx, data, centro + 6, centro - 12, 1, 1, c.corArmaBrilho);
            }
        }
    }

    // ============================================================
    // INIMIGOS - 6 tipos distintos com silhuetas únicas (Etapa 9)
    // ============================================================
    // ============================================================
    // INIMIGOS PINTADOS À MÃO (16x16 ampliado 2x): morcego, esqueleto, slime, fantasma, orc, caveira com capuz
    // ============================================================
    function _novoPintor(n) {
        var d = new Uint8ClampedArray(n * n * 4);
        function px(x, y, c) {
            x = Math.round(x); y = Math.round(y);
            if (x < 0 || y < 0 || x >= n || y >= n) return;
            var i = (y * n + x) * 4;
            d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = (c[3] === undefined) ? 255 : c[3];
        }
        function rect(x, y, w, h, c) {
            for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) px(x + i, y + j, c);
        }
        function elipse(cx, cy, rx, ry, c) {
            for (var y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
                for (var x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
                    var dx = (x - cx) / rx, dy = (y - cy) / ry;
                    if (dx * dx + dy * dy <= 1) px(x, y, c);
                }
            }
        }
        function tri(x1, y1, x2, y2, x3, y3, c) {
            var minX = Math.floor(Math.min(x1, x2, x3)), maxX = Math.ceil(Math.max(x1, x2, x3));
            var minY = Math.floor(Math.min(y1, y2, y3)), maxY = Math.ceil(Math.max(y1, y2, y3));
            var den = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
            if (den === 0) return;
            for (var y = minY; y <= maxY; y++) {
                for (var x = minX; x <= maxX; x++) {
                    var a = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / den;
                    var b = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / den;
                    var g = 1 - a - b;
                    if (a >= -0.01 && b >= -0.01 && g >= -0.01) px(x, y, c);
                }
            }
        }
        function contorno(c) {
            var copia = new Uint8ClampedArray(d);
            function opaco(x, y) {
                if (x < 0 || y < 0 || x >= n || y >= n) return false;
                return copia[(y * n + x) * 4 + 3] > 40;
            }
            for (var y = 0; y < n; y++) {
                for (var x = 0; x < n; x++) {
                    if (opaco(x, y)) continue;
                    if (opaco(x - 1, y) || opaco(x + 1, y) || opaco(x, y - 1) || opaco(x, y + 1)) px(x, y, c);
                }
            }
        }
        return { d: d, px: px, rect: rect, elipse: elipse, tri: tri, contorno: contorno };
    }

    function _pintarInimigoBase(tipo) {
        var P = _novoPintor(16);
        var K = [20, 14, 30];
        var B = [255, 255, 255];
        if (tipo === 'slime') {
            P.elipse(7.5, 10, 6.8, 4.8, [58, 150, 74]);
            P.elipse(7, 9.2, 6.2, 4.2, [88, 200, 100]);
            P.elipse(6.5, 8.4, 4.6, 2.8, [116, 224, 126]);
            P.rect(4, 6, 3, 1, [210, 255, 214]); P.px(3, 7, [210, 255, 214]);
            P.rect(4, 8, 3, 3, B); P.rect(9, 8, 3, 3, B);
            P.rect(5, 9, 2, 2, [18, 36, 26]); P.rect(10, 9, 2, 2, [18, 36, 26]);
            P.px(5, 9, B);
            P.rect(7, 12, 2, 1, [24, 70, 40]);
            P.px(2, 13, [88, 200, 100]); P.px(13, 13, [58, 150, 74]);
        } else if (tipo === 'fantasma') {
            var g1 = [208, 192, 255], g2 = [176, 154, 240], g3 = [236, 226, 255];
            P.elipse(7.5, 6, 5.6, 5, g1);
            P.rect(2, 6, 12, 6, g1);
            for (var x = 2; x <= 13; x++) P.rect(x, 12, 1, ((x >> 1) & 1) + 1, g1);
            P.rect(10, 6, 4, 6, g2); P.rect(11, 5, 2, 1, g2);
            P.rect(3, 4, 2, 1, g3); P.px(2, 6, g3); P.rect(3, 6, 1, 4, g3);
            P.rect(1, 8, 2, 3, g1); P.rect(13, 8, 2, 3, g2);
            P.rect(4, 5, 2, 3, [38, 22, 86]); P.rect(10, 5, 2, 3, [38, 22, 86]);
            P.px(4, 5, [255, 120, 255]); P.px(10, 5, [255, 120, 255]);
            P.rect(7, 9, 2, 2, [38, 22, 86]);
        } else if (tipo === 'morcego') {
            var wing = [64, 36, 104], wingL = [112, 70, 164], body = [92, 56, 138];
            P.tri(6, 7, 0, 3, 2, 11, wing); P.tri(9, 7, 15, 3, 13, 11, wing);
            P.tri(6, 7, 2, 11, 6, 10, wing); P.tri(9, 7, 13, 11, 9, 10, wing);
            P.px(1, 4, wingL); P.px(2, 5, wingL); P.px(3, 6, wingL); P.px(14, 4, wingL); P.px(13, 5, wingL); P.px(12, 6, wingL);
            P.px(4, 9, wingL); P.px(11, 9, wingL);
            P.elipse(7.5, 8.2, 2.5, 3.2, body);
            P.elipse(7.5, 5.6, 2.5, 2.1, [104, 66, 152]);
            P.tri(5, 4, 5, 1, 7, 4, [104, 66, 152]); P.tri(10, 4, 10, 1, 8, 4, [104, 66, 152]);
            P.px(6, 5, [255, 70, 90]); P.px(9, 5, [255, 70, 90]);
            P.px(7, 7, B); P.px(8, 7, B);
        } else if (tipo === 'esqueleto') {
            var bone = [234, 228, 208], sh = [172, 164, 146], dk = [28, 20, 38];
            P.rect(5, 13, 2, 2, bone); P.rect(9, 13, 2, 2, bone); P.rect(5, 12, 2, 1, sh); P.rect(9, 12, 2, 1, sh);
            P.rect(7, 9, 2, 4, sh);
            P.rect(4, 9, 8, 1, bone); P.rect(5, 11, 6, 1, bone); P.rect(5, 10, 1, 1, sh); P.rect(10, 10, 1, 1, sh);
            P.rect(5, 12, 6, 1, sh);
            P.rect(2, 9, 2, 1, bone); P.rect(2, 10, 1, 3, bone); P.rect(12, 9, 2, 1, bone); P.rect(13, 10, 1, 3, bone);
            P.elipse(7.5, 4, 4, 3.4, bone);
            P.rect(5, 7, 6, 2, bone); P.rect(10, 5, 2, 3, sh);
            P.rect(5, 3, 2, 3, dk); P.rect(9, 3, 2, 3, dk);
            P.px(6, 4, [255, 60, 60]); P.px(9, 4, [255, 60, 60]);
            P.px(7, 6, dk); P.px(8, 6, dk);
            P.px(6, 8, dk); P.px(8, 8, dk); P.px(10, 8, dk);
            P.rect(4, 2, 2, 1, [252, 250, 238]);
        } else if (tipo === 'orc') {
            var sk = [104, 156, 74], sks = [74, 118, 54], ar = [128, 88, 54], ars = [90, 60, 40], metal = [190, 190, 205];
            P.rect(4, 12, 3, 3, [74, 58, 50]); P.rect(9, 12, 3, 3, [60, 46, 40]);
            P.rect(3, 7, 10, 6, ar); P.rect(11, 7, 2, 6, ars); P.rect(3, 11, 10, 1, [62, 44, 30]); P.rect(7, 11, 2, 1, [220, 190, 80]);
            P.rect(5, 8, 1, 2, ars); P.rect(8, 8, 1, 2, ars);
            P.rect(1, 8, 2, 4, sk); P.rect(1, 11, 2, 1, sks);
            P.rect(13, 5, 2, 4, sk); P.rect(13, 8, 2, 1, sks);
            P.rect(14, 0, 2, 6, [112, 78, 46]); P.rect(13, 0, 3, 3, [136, 96, 56]);
            P.px(14, 1, metal); P.px(15, 2, metal); P.px(13, 2, [88, 60, 34]);
            P.elipse(7.5, 4.5, 3.6, 3.3, sk);
            P.rect(9, 3, 3, 4, sks);
            P.tri(4, 3, 2, 2, 4, 5, sk); P.tri(11, 3, 13, 2, 11, 5, sk);
            P.rect(5, 3, 2, 1, [30, 40, 24]); P.rect(9, 3, 2, 1, [30, 40, 24]);
            P.px(6, 4, [255, 70, 50]); P.px(9, 4, [255, 70, 50]);
            P.rect(6, 6, 4, 1, [40, 28, 24]); P.px(5, 6, B); P.px(10, 6, B);
        } else if (tipo === 'caveiraCapuz') {
            var h1 = [78, 40, 120], h2 = [48, 24, 84], h3 = [112, 66, 160], bn = [236, 230, 212];
            for (var y = 8; y <= 14; y++) {
                var w = 3 + (y - 8) * 0.9;
                P.rect(Math.round(7.5 - w), y, Math.round(w * 2), 1, h1);
            }
            P.rect(9, 9, 4, 6, h2); P.rect(3, 9, 1, 4, h3);
            P.px(5, 12, h2); P.px(7, 13, h2); P.px(10, 11, h3);
            P.elipse(7.5, 5, 4.8, 4.8, h1);
            P.elipse(9, 5.5, 3.2, 3.8, h2);
            P.tri(7, 0, 5, 3, 10, 3, h1); P.px(7, 0, h3); P.px(6, 1, h3);
            P.elipse(7.5, 6, 3, 3, [20, 12, 30]);
            P.elipse(7.5, 6.2, 2.3, 2.3, bn);
            P.rect(5, 6, 2, 2, [18, 10, 26]); P.rect(9, 6, 2, 2, [18, 10, 26]);
            P.px(6, 6, [255, 100, 255]); P.px(9, 6, [255, 100, 255]);
            P.px(7, 8, [18, 10, 26]); P.px(8, 8, [18, 10, 26]);
            P.px(3, 10, bn); P.px(12, 10, bn); P.px(2, 11, bn); P.px(13, 11, bn);
        } else {
            return null;
        }
        P.contorno(K);
        return P.d;
    }

    var _INIMIGOS_PINTADOS = { morcego: 2, esqueleto: 2, slime: 2, fantasma: 2, orc: 2, caveiraCapuz: 2 };

    // ============================================================
    // HERÓIS PINTADOS (grade 24x24, 4 direções x 4 quadros de caminhada)
    // ============================================================
    var _HEROIS_PINTADOS = {
        aldric:  { skin: [238, 196, 160], hair: [96, 60, 36],  tunic: [58, 118, 200], trim: [214, 218, 234], pants: [64, 68, 92],  boots: [44, 40, 52], head: 'elmo',   acc: 'espada',  plume: [214, 44, 56], metal: [196, 202, 218], shield: [48, 92, 168] },
        lira:    { skin: [242, 202, 168], hair: [196, 124, 52], tunic: [58, 150, 92],  trim: [140, 96, 54],   pants: [92, 68, 48],  boots: [60, 42, 32], head: 'capuz',  acc: 'arco',    hood: [40, 112, 68], wood: [140, 92, 50] },
        morgana: { skin: [238, 198, 172], hair: [222, 222, 240], tunic: [132, 72, 176], trim: [244, 204, 84],  pants: [100, 52, 144], boots: [52, 32, 72], head: 'chapeu', acc: 'cajado',  hat: [112, 58, 154], robe: true, wood: [128, 90, 54], orb: [130, 210, 255] },
        brom:    { skin: [228, 172, 134], hair: [96, 52, 30],  tunic: [204, 104, 44], trim: [122, 72, 40],   pants: [92, 72, 52],  boots: [52, 42, 32], head: 'barba',  acc: 'machado', beard: [206, 106, 48], metal: [190, 194, 208], wood: [120, 80, 46], wide: true },
        nyx:     { skin: [232, 192, 162], hair: [44, 44, 66],   tunic: [76, 80, 120],  trim: [170, 56, 98],   pants: [42, 42, 58],  boots: [30, 30, 42], head: 'capuz',  acc: 'adagas',  hood: [54, 58, 92], metal: [206, 210, 226], mask: true },
        sol:     { skin: [242, 208, 178], hair: [252, 224, 116], tunic: [236, 196, 62], trim: [250, 244, 214],  pants: [238, 234, 220], boots: [204, 172, 104], head: 'halo',  acc: 'cajado_s', robe: true, wood: [236, 204, 96], gold: [252, 216, 84], robeCor: [238, 234, 220] }
    };

    function _pintarHeroiBase(C, dir, frame) {
        var P = _novoPintor(24);
        var K = [20, 14, 30], DK = [30, 22, 40], W = [255, 255, 255];
        var odd = (frame === 1 || frame === 3);
        var side = (dir === 1 || dir === 3), back = (dir === 0);
        var by = side ? (frame === 2 ? -1 : 0) : (odd ? -1 : 0);
        var legL = (frame === 1) ? 3 : 4, legR = (frame === 3) ? 3 : 4;
        var lg = C.wide ? 1 : 0, tx = 8 - lg, tw = 8 + 2 * lg;

        // pernas / robe
        if (C.robe) {
            var rc = C.robeCor || C.tunic;
            P.rect(7, 17, 10, 5, rc); P.rect(6, 20, 12, 2, rc);
            P.rect(8, 22, 3, 1, C.boots); P.rect(13, 22, 3, 1, C.boots);
            if (odd) { P.rect(frame === 1 ? 8 : 13, 22, 3, 1, rc); }
            P.rect(7, 19, 1, 3, C.trim); P.rect(16, 19, 1, 3, C.trim);
        } else if (!side) {
            P.rect(8, 19, 3, legL, C.pants); P.rect(13, 19, 3, legR, C.pants);
            P.rect(8, 19 + legL - 2, 3, 2, C.boots); P.rect(13, 19 + legR - 2, 3, 2, C.boots);
        } else {
            // perfil: ciclo de passos 0 parado, 1 passo aberto, 2 pernas juntas (corpo sobe 1 px), 3 passo aberto
            var passo = (frame === 1 || frame === 3);
            var xBack = passo ? 7 : 9;
            var xFront = passo ? 14 : 12;
            var hp = (frame === 2) ? 3 : 4;
            P.rect(xBack, 19, 3, hp, C.pants); P.rect(xBack, 19 + hp - 2, 4, 2, C.boots);
            P.rect(xFront, 19, 3, hp, C.pants); P.rect(xFront, 19 + hp - 2, 4, 2, C.boots);
        }

        // capa nas costas (Nyx e Lira)
        if (back && (C.acc === 'adagas' || C.acc === 'arco')) {
            P.rect(tx - 1, 12 + by, tw + 2, 9, C.hood);
            if (C.acc === 'arco') P.rect(tx + tw - 2, 10 + by, 2, 8, C.wood); // aljava
        }

        // torso e braços
        P.rect(tx, 12 + by, tw, 7, C.tunic);
        P.rect(tx, 17 + by, tw, 1, C.trim);
        if (!back) P.rect(tx + 2, 12 + by, tw - 4, 1, C.trim);
        // balanço dos braços: braço esquerdo desce no quadro 1, direito no quadro 3
        var swL = (frame === 1) ? 1 : (frame === 3 ? -1 : 0), swR = -swL;
        if (!side) {
            P.rect(tx - 3, 12 + by + swL, 3, 6, C.tunic); P.rect(tx + tw, 12 + by + swR, 3, 6, C.tunic);
            P.rect(tx - 3, 18 + by + swL, 3, 1, C.skin); P.rect(tx + tw, 18 + by + swR, 3, 1, C.skin);
        } else {
            var bx = 10 + swL; // braço balança para frente/trás no perfil
            P.rect(bx, 12 + by, 3, 6, C.tunic); P.rect(bx, 18 + by, 3, 1, C.skin);
        }

        // cabeça
        var hy = 7 + by;
        if (C.head === 'capuz') {
            P.elipse(11.5, hy - 0.5, 5.3, 5.2, C.hood);
            P.tri(8, hy - 3, 15, hy - 3, 11.5, hy - 7, C.hood);
            if (!back) {
                if (side) P.elipse(13, hy + 1, 2.8, 3, C.skin); else P.elipse(11.5, hy + 1, 3.4, 3.1, C.skin);
            }
        } else {
            P.elipse(11.5, hy, 4.3, 4.2, back ? C.hair : C.skin);
            if (!back) {
                P.elipse(11.5, hy - 1.6, 4.6, 3, C.hair);
                if (!side) { P.rect(7, hy - 1, 1, 4, C.hair); P.rect(16, hy - 1, 1, 4, C.hair); }
                else P.rect(7, hy - 2, 3, 6, C.hair);
            } else if (C.head === 'chapeu' || C.head === 'halo') {
                P.rect(7, hy, 10, 6, C.hair);
            }
        }

        // rosto
        if (!back) {
            if (!side) {
                P.rect(10, hy + 1, 1, 2, DK); P.rect(13, hy + 1, 1, 2, DK);
                P.px(10, hy + 1, W); P.px(13, hy + 1, W);
                P.px(11, hy + 3, [170, 84, 84]); P.px(12, hy + 3, [170, 84, 84]);
            } else {
                P.rect(14, hy + 1, 1, 2, DK); P.px(14, hy + 1, W);
                P.px(16, hy + 2, C.skin); P.px(14, hy + 3, [170, 84, 84]);
            }
            if (C.mask) P.rect(side ? 12 : 9, hy + 2, side ? 5 : 6, 2, C.trim);
        }

        // acessórios de cabeça
        if (C.head === 'elmo') {
            P.elipse(11.5, hy - 1, 4.9, 3.8, C.metal);
            P.rect(6, hy - 1, 12, 1, C.shield);
            if (!back) { P.rect(11, hy - 1, 2, 5, C.metal); P.rect(9, hy + 1, 6, 2, DK); P.px(10, hy + 2, W); P.px(13, hy + 2, W); }
            P.tri(10, hy - 4, 14, hy - 4, 12, hy - 9, C.plume); P.rect(11, hy - 8, 2, 4, C.plume);
        } else if (C.head === 'chapeu') {
            P.rect(5, hy - 2, 14, 2, C.hat); P.rect(5, hy - 1, 14, 1, C.trim);
            P.tri(8, hy - 2, 16, hy - 2, 12, hy - 9, C.hat); P.rect(8, hy - 3, 8, 1, C.trim);
        } else if (C.head === 'halo') {
            P.rect(8, hy - 7, 8, 1, C.gold); P.rect(7, hy - 6, 1, 1, C.gold); P.rect(16, hy - 6, 1, 1, C.gold); P.rect(8, hy - 5, 8, 1, [214, 172, 52]);
        } else if (C.head === 'barba') {
            P.elipse(11.5, hy + 6.5, 4.8, 2.8, C.beard);
            P.rect(9, hy + 3, 6, 1, C.beard); P.rect(8, hy + 4, 8, 2, C.beard); P.rect(9, hy + 8, 6, 2, C.beard);
            P.rect(7, hy - 2, 10, 1, [176, 52, 44]);
            P.px(10, hy + 1, DK); P.px(13, hy + 1, DK);
        }

        // acessórios de mão
        var ax = side ? 17 : tx + tw + 3, ay = 11 + by;
        if (C.acc === 'espada') {
            P.rect(ax + 1, ay - 3, 1, 11, C.metal); P.rect(ax, ay + 7, 3, 1, [180, 140, 60]); P.px(ax + 1, ay - 4, W);
            if (!side && !back) { P.rect(1, 12 + by, 5, 7, C.shield); P.rect(2, 13 + by, 3, 5, C.trim); P.px(3, 15 + by, C.plume); }
        } else if (C.acc === 'arco') {
            P.rect(ax + 1, ay - 2, 1, 1, C.wood); P.rect(ax + 2, ay - 1, 1, 8, C.wood); P.rect(ax + 1, ay + 7, 1, 1, C.wood);
            P.rect(ax, ay - 1, 1, 8, [236, 232, 220]);
        } else if (C.acc === 'cajado') {
            P.rect(ax + 1, ay - 3, 1, 17, C.wood); P.elipse(ax + 1.5, ay - 5, 2, 2, C.orb); P.px(ax + 1, ay - 6, W);
        } else if (C.acc === 'cajado_s') {
            P.rect(ax + 1, ay - 3, 1, 17, C.wood); P.rect(ax, ay - 4, 3, 1, C.gold); P.rect(ax + 1, ay - 6, 1, 4, C.gold);
        } else if (C.acc === 'machado') {
            P.rect(ax + 1, ay - 2, 1, 14, C.wood); P.tri(ax + 2, ay - 3, ax + 6, ay - 1, ax + 2, ay + 3, C.metal); P.px(ax + 4, ay - 1, W);
        } else if (C.acc === 'adagas') {
            P.rect(tx - 3, 15 + by, 1, 4, C.metal); P.rect(tx - 3, 14 + by, 1, 1, W);
            P.rect(tx + tw + 2, 15 + by, 1, 4, C.metal); P.rect(tx + tw + 2, 14 + by, 1, 1, W);
        }

        P.contorno(K);
        return P.d;
    }

    function criarHeroiPintado(heroiId) {
        var C = _HEROIS_PINTADOS[heroiId];
        if (!C) return null;
        var sprites = [[], [], [], []];
        for (var dir = 0; dir < 4; dir++) {
            for (var frame = 0; frame < 4; frame++) {
                // direção 3 (esquerda) é o espelho da 1 (direita)
                // no jogo: 0 = andando para baixo (de frente), 1 = direita, 2 = para cima (de costas), 3 = esquerda
                // no pintor: 2 = de frente, 0 = de costas, 1 = lado direito
                var baseDir = (dir === 3) ? 1 : (dir === 0 ? 2 : (dir === 2 ? 0 : dir));
                var base = _pintarHeroiBase(C, baseDir, frame);
                acabamentoSprite(base, 24, _sementeTexto(heroiId));
                if (dir === 3) {
                    var esp = new Uint8ClampedArray(base.length);
                    for (var y = 0; y < 24; y++) for (var x = 0; x < 24; x++) {
                        var si = (y * 24 + (23 - x)) * 4, di = (y * 24 + x) * 4;
                        esp[di] = base[si]; esp[di + 1] = base[si + 1]; esp[di + 2] = base[si + 2]; esp[di + 3] = base[si + 3];
                    }
                    base = esp;
                }
                sprites[dir][frame] = criarSpriteFromData(base, 24, 24);
            }
        }
        return sprites;
    }

    function _escalarSprite(base, k, dx, dy, espelhar, nGrade) {
        var n = nGrade || 16, N = n * k;
        var out = new Uint8ClampedArray(N * N * 4);
        for (var y = 0; y < N; y++) {
            for (var x = 0; x < N; x++) {
                var sx = Math.floor(x / k), sy = Math.floor((y - dy * k) / k);
                if (espelhar) sx = n - 1 - sx;
                sx -= dx;
                if (sx < 0 || sx >= n || sy < 0 || sy >= n) continue;
                var si = (sy * n + sx) * 4, di = (y * N + x) * 4;
                out[di] = base[si]; out[di + 1] = base[si + 1]; out[di + 2] = base[si + 2]; out[di + 3] = base[si + 3];
            }
        }
        return out;
    }

    function criarInimigoPintado(tipo) {
        var base = _pintarInimigoBase(tipo);
        if (!base) return null;
        acabamentoSprite(base, 16, _sementeTexto(tipo));
        var k = _INIMIGOS_PINTADOS[tipo] || 2;
        var N = 16 * k;
        var bob = [0, -1, 0, 1];
        var sprites = [[], [], [], []];
        for (var f = 0; f < 4; f++) {
            var normal = criarSpriteFromData(_escalarSprite(base, k, 0, bob[f], false), N, N);
            var espelhado = criarSpriteFromData(_escalarSprite(base, k, 0, bob[f], true), N, N);
            sprites[0][f] = normal;
            sprites[1][f] = normal;
            sprites[2][f] = normal;
            sprites[3][f] = espelhado;
        }
        return sprites;
    }

    // ============================================================
    // CHEFES PINTADOS (desenhados numa grade de 40 unidades e ampliados para a grade n; depois 2x)
    // chefe1 Gólem de Pedra, chefe2 Lich Sombrio, chefe3 Dragão Ancião, chefeFinal Senhor da Masmorra
    // ============================================================
    var _CHEFES_PINTADOS = { chefe1: 40, chefe2: 44, chefe3: 50, chefeFinal: 60 };

    function _pintarChefeBase(tipo, n) {
        var P = _novoPintor(n);
        var q = n / 40;
        function r(x, y, w, h, c) { P.rect(Math.round(x * q), Math.round(y * q), Math.max(1, Math.round(w * q)), Math.max(1, Math.round(h * q)), c); }
        function e(cx, cy, rx, ry, c) { P.elipse(cx * q, cy * q, rx * q, ry * q, c); }
        function t(x1, y1, x2, y2, x3, y3, c) { P.tri(x1 * q, y1 * q, x2 * q, y2 * q, x3 * q, y3 * q, c); }
        var W = [255, 255, 255];

        if (tipo === 'chefe1') { // Gólem de Pedra
            var s1 = [132, 132, 146], s2 = [98, 98, 114], s3 = [170, 170, 184], moss = [72, 116, 62], lava = [255, 150, 40];
            r(11, 30, 7, 9, s2); r(22, 30, 7, 9, s2); r(10, 36, 8, 3, s1); r(22, 36, 8, 3, s1);
            r(9, 13, 22, 18, s1); r(9, 13, 22, 3, s3); r(26, 16, 5, 15, s2);
            e(8, 15, 5, 4.5, s3); e(32, 15, 5, 4.5, s2);
            r(2, 17, 6, 13, s1); r(32, 17, 6, 13, s2); r(1, 28, 8, 8, s2); r(31, 28, 8, 8, s1); r(2, 28, 6, 2, s3);
            r(14, 3, 12, 11, s1); r(14, 3, 12, 2, s3); r(22, 5, 4, 9, s2);
            r(16, 7, 3, 2, lava); r(22, 7, 3, 2, lava); r(17, 11, 6, 1, [60, 60, 74]);
            r(19, 18, 1, 3, lava); r(20, 21, 1, 3, [255, 110, 30]); r(18, 24, 2, 1, lava); r(21, 26, 1, 3, [255, 110, 30]);
            r(12, 14, 4, 2, moss); r(26, 18, 3, 2, moss); r(10, 32, 3, 2, moss); r(4, 20, 2, 3, moss);
            r(13, 22, 3, 1, s2); r(24, 24, 3, 1, s3);
        } else if (tipo === 'chefe2') { // Lich Sombrio
            var rb = [60, 34, 100], rb2 = [92, 54, 142], bn = [238, 232, 214], glow = [200, 90, 255];
            t(20, 7, 4, 38, 36, 38, rb);
            t(20, 8, 11, 38, 29, 38, rb2);
            for (var x = 4; x <= 34; x += 3) r(x, 37, 2, 2 + (x % 2) * 2, rb);
            r(6, 18, 4, 9, rb); r(30, 18, 4, 9, rb);
            r(5, 26, 2, 3, bn); r(7, 27, 2, 2, bn); r(33, 26, 2, 3, bn); r(31, 27, 2, 2, bn);
            e(6, 22, 4, 4, glow); e(5, 21, 2, 2, [235, 190, 255]); r(5, 20, 1, 1, W);
            e(20, 10, 8, 8, rb);
            e(20, 11, 5.2, 5.2, [14, 8, 24]); e(20, 11.5, 3.6, 3.9, bn);
            r(17, 10, 2, 2, [20, 10, 30]); r(21, 10, 2, 2, [20, 10, 30]); r(18, 10, 1, 1, glow); r(21, 10, 1, 1, glow);
            r(19, 14, 2, 1, [20, 10, 30]);
            r(14, 2, 12, 3, [226, 190, 72]); t(14, 2, 16, -1, 18, 2, [226, 190, 72]); t(18, 2, 20, -1, 22, 2, [226, 190, 72]); t(22, 2, 24, -1, 26, 2, [226, 190, 72]);
            r(19, 3, 2, 1, [220, 60, 90]);
            r(16, 24, 8, 1, [40, 22, 70]); r(18, 30, 4, 1, [40, 22, 70]);
        } else if (tipo === 'chefe3') { // Dragão Ancião
            var d1 = [176, 62, 46], d2 = [128, 38, 34], dw = [210, 88, 62], belly = [236, 188, 112], hn = [236, 226, 196];
            t(18, 18, 0, 5, 2, 31, d2); t(22, 18, 40, 5, 38, 31, d2);
            t(18, 20, 4, 11, 6, 29, dw); t(22, 20, 36, 11, 34, 29, dw);
            r(2, 8, 1, 20, d1); r(37, 8, 1, 20, d1); t(10, 12, 12, 24, 14, 12, d2); t(30, 12, 28, 24, 26, 12, d2);
            t(17, 32, 23, 32, 20, 40, d2);
            e(20, 24, 8.5, 12, d1); e(20, 26, 5.2, 9.5, belly);
            for (var yb = 19; yb <= 33; yb += 3) r(15, yb, 10, 1, [196, 142, 82]);
            r(11, 33, 4, 5, d2); r(25, 33, 4, 5, d2); r(10, 37, 2, 2, hn); r(13, 37, 2, 2, hn); r(25, 37, 2, 2, hn); r(28, 37, 2, 2, hn);
            e(20, 10, 6.5, 6.5, d1); r(16, 13, 8, 5, d1); r(17, 15, 6, 3, [150, 50, 40]);
            r(18, 15, 1, 1, [30, 10, 10]); r(21, 15, 1, 1, [30, 10, 10]);
            r(14, 6, 4, 3, [255, 200, 40]); r(22, 6, 4, 3, [255, 200, 40]); r(16, 7, 1, 2, [40, 10, 10]); r(23, 7, 1, 2, [40, 10, 10]);
            t(15, 5, 10, -1, 18, 3, hn); t(25, 5, 30, -1, 22, 3, hn); t(13, 8, 8, 5, 15, 6, hn); t(27, 8, 32, 5, 25, 6, hn);
            r(18, 17, 1, 2, W); r(21, 17, 1, 2, W);
        } else if (tipo === 'chefeFinal') { // Senhor da Masmorra
            var ar = [44, 40, 68], ar2 = [70, 64, 104], gold = [236, 192, 64], red = [255, 50, 50], cp = [104, 12, 38];
            t(20, 12, 0, 39, 40, 39, cp); t(20, 14, 8, 39, 32, 39, [140, 20, 52]);
            r(13, 31, 6, 8, ar); r(21, 31, 6, 8, ar); r(12, 37, 8, 2, ar2); r(20, 37, 8, 2, ar2);
            r(11, 14, 18, 17, ar); r(11, 14, 18, 3, ar2); r(24, 17, 5, 14, [30, 26, 50]);
            r(11, 27, 18, 2, gold); r(18, 26, 4, 4, gold);
            e(20, 21, 3, 3, red); e(19.5, 20.5, 1, 1, [255, 190, 190]);
            e(9, 15, 5.5, 4.5, ar2); e(31, 15, 5.5, 4.5, ar);
            t(5, 12, 3, 5, 8, 11, ar2); t(35, 12, 37, 5, 32, 11, ar);
            r(4, 17, 6, 12, ar); r(30, 17, 6, 12, [34, 30, 58]); r(3, 27, 7, 6, ar2); r(30, 27, 7, 6, ar);
            r(34, 8, 3, 24, [200, 204, 220]); r(34, 6, 3, 3, [240, 244, 255]); r(30, 26, 11, 2, gold); r(34, 27, 3, 6, [120, 80, 50]);
            e(20, 9, 6.5, 6.5, ar); r(14, 9, 12, 2, [20, 14, 30]);
            r(15, 9, 3, 2, red); r(22, 9, 3, 2, red); r(16, 9, 1, 1, [255, 200, 200]); r(23, 9, 1, 1, [255, 200, 200]);
            r(17, 13, 6, 1, [20, 14, 30]);
            r(14, 3, 12, 2, gold); t(14, 3, 15, -1, 17, 3, gold); t(19, 3, 20, -2, 21, 3, gold); t(23, 3, 25, -1, 26, 3, gold);
            t(14, 6, 7, 3, 15, 9, [226, 210, 170]); t(26, 6, 33, 3, 25, 9, [226, 210, 170]);
            t(14, 6, 9, -1, 15, 4, [226, 210, 170]); t(26, 6, 31, -1, 25, 4, [226, 210, 170]);
        } else {
            return null;
        }
        P.contorno([20, 14, 30]);
        return P.d;
    }

    function criarChefePintado(tipo) {
        var n = _CHEFES_PINTADOS[tipo];
        var base = _pintarChefeBase(tipo, n);
        if (!base) return null;
        acabamentoSprite(base, n, _sementeTexto(tipo));
        var k = 2, N = n * k, bob = [0, -1, 0, 1];
        var sprites = [[], [], [], []];
        for (var f = 0; f < 4; f++) {
            var normal = criarSpriteFromData(_escalarSprite(base, k, 0, bob[f], false, n), N, N);
            var esp = criarSpriteFromData(_escalarSprite(base, k, 0, bob[f], true, n), N, N);
            sprites[0][f] = normal; sprites[1][f] = normal; sprites[2][f] = normal; sprites[3][f] = esp;
        }
        return sprites;
    }

    // ============================================================
    // PROJÉTEIS, ORBES E BAÚ PINTADOS
    // ============================================================
    function _misturar(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, 255]; }

    // Flechas: sprite apontando para a direita (o projétil é girado pelo ângulo de tiro)
    function flechaPintada(tipo) {
        var n = 24;
        var P = _novoPintor(n);
        var wood = [150, 100, 56], woodL = [196, 144, 84];
        var head = [214, 218, 230], pena = [236, 236, 228], glow = null;
        if (tipo === 'flechaLonga') { head = [150, 232, 255]; pena = [90, 190, 255]; woodL = [210, 220, 236]; wood = [120, 140, 170]; }
        if (tipo === 'flechaChuva') { head = [255, 190, 70]; pena = [255, 90, 40]; wood = [120, 70, 40]; woodL = [255, 160, 60]; glow = [255, 130, 40, 150]; }
        var y = 11;
        if (glow) { P.rect(3, y - 2, 15, 5, glow); }
        P.rect(3, y - 1, 15, 2, wood); P.rect(3, y - 1, 15, 1, woodL);
        P.tri(17, y - 3, 17, y + 3, 23, y, head); P.px(18, y - 1, [255, 255, 255]);
        P.tri(1, y - 4, 6, y - 1, 1, y - 1, pena); P.tri(1, y + 3, 6, y, 1, y, pena);
        P.rect(4, y - 2, 1, 1, pena); P.rect(4, y + 1, 1, 1, pena);
        P.contorno([24, 14, 20]);
        return criarSpriteFromData(P.d, n, n);
    }

    // Projéteis com o formato do nome da arma (apontam para a direita; o jogo gira pelo ângulo de tiro):
    // basico = lâmina/espada, sombras = adaga sombria, fogo = bola de fogo com cauda, trovão = estrela de energia,
    // raio = relâmpago em zigue-zague, veneno = nuvem com bolhas, sagrado = estrela de luz, vento = corte em meia-lua
    function projetilPorNome(tipo, raio) {
        var T = Math.max(8, Math.round(raio * 2)), S = Math.min(T, 64);
        var P = _novoPintor(S), c = S / 2 - 0.5, R = S / 2;
        var contorno = [14, 10, 28], f = null;
        function frac(v) { return v - Math.floor(v); }
        function ruido(x) { return (((Math.imul(x + 11, 374761393) >>> 0) % 1000) / 1000); }
        if (tipo === 'basico') {
            f = function(nx, ny) {
                if (nx >= -0.5 && nx <= 0.98) {
                    var w = nx > 0.45 ? 0.2 * (1 - (nx - 0.45) / 0.53) : 0.2;
                    if (Math.abs(ny) <= w) return Math.abs(ny) < 0.04 ? [170, 235, 255] : (ny < 0 ? [232, 250, 255] : [70, 175, 235]);
                }
                if (nx >= -0.62 && nx < -0.5 && Math.abs(ny) <= 0.5) return [255, 210, 80];
                if (nx >= -0.9 && nx < -0.62 && Math.abs(ny) <= 0.09) return [140, 90, 50];
                if (Math.hypot(nx + 0.96, ny) <= 0.1) return [255, 210, 80];
                return null;
            };
        } else if (tipo === 'sombras') {
            f = function(nx, ny) {
                var w = nx >= 0 ? 0.36 * (1 - nx / 0.97) : 0.36 * (1 + nx / 0.85);
                if (nx < -0.85 || nx > 0.97 || Math.abs(ny) > w) return null;
                var borda = w - Math.abs(ny);
                if (borda < 0.07) return ny < 0 ? [226, 150, 255] : [150, 70, 230];
                if (Math.abs(ny) < 0.04) return [236, 190, 255];
                return ny < 0 ? [96, 40, 160] : [58, 22, 110];
            };
        } else if (tipo === 'fogo') {
            f = function(nx, ny, x) {
                var dd = 9;
                var dh = Math.hypot(nx - 0.3, ny) / 0.5;
                if (dh <= 1) dd = dh;
                if (nx < 0.3 && nx >= -0.95) {
                    var tw = 0.5 * (nx + 0.95) / 1.25 * (0.75 + 0.5 * ruido(x));
                    if (tw > 0.02) dd = Math.min(dd, Math.abs(ny) / tw);
                }
                if (dd > 1) return null;
                var a = nx > -0.3 ? 255 : Math.round(255 * (0.45 + 0.55 * (nx + 0.95) / 0.65));
                var col = dd < 0.35 ? [255, 250, 200] : dd < 0.65 ? [255, 200, 40] : dd < 0.88 ? [255, 110, 10] : [200, 40, 10];
                return [col[0], col[1], col[2], a];
            };
        } else if (tipo === 'trovão' || tipo === 'trovao') {
            f = function(nx, ny) {
                var r = Math.hypot(nx, ny), ang = Math.atan2(ny, nx);
                var rs = 0.36 + 0.62 * Math.pow(Math.abs(Math.cos(ang * 4)), 3);
                if (r > rs) return null;
                var q = r / rs;
                return q < 0.3 ? [255, 255, 240] : q < 0.65 ? [255, 240, 60] : [255, 170, 20];
            };
        } else if (tipo === 'raio') {
            f = function(nx, ny) {
                if (Math.abs(nx) > 0.95) return null;
                var zig = 0.3 * (4 * Math.abs(frac(nx * 1.6 + 0.5) - 0.5) - 1);
                var d = Math.abs(ny - zig);
                if (d > 0.14) return null;
                return d < 0.05 ? [255, 255, 255] : [90, 205, 255];
            };
        } else if (tipo === 'veneno') {
            var nuvens = [[0, 0, 0.55], [-0.45, 0.15, 0.4], [0.4, -0.2, 0.4], [0.1, 0.45, 0.35], [-0.1, -0.5, 0.35]];
            var bolhas = [[-0.2, -0.1, 0.13], [0.3, 0.25, 0.1], [0.1, -0.45, 0.09]];
            contorno = [20, 70, 30];
            f = function(nx, ny) {
                var best = 9, i;
                for (i = 0; i < nuvens.length; i++) best = Math.min(best, Math.hypot(nx - nuvens[i][0], ny - nuvens[i][1]) / nuvens[i][2]);
                if (best > 1) return null;
                for (i = 0; i < bolhas.length; i++) {
                    var db = Math.hypot(nx - bolhas[i][0], ny - bolhas[i][1]) / bolhas[i][2];
                    if (db <= 1 && db > 0.55) return [215, 255, 205];
                }
                if (best > 0.84) return [34, 128, 46];
                return _misturar([150, 255, 125], [52, 190, 72], best);
            };
        } else if (tipo === 'sagrado') {
            f = function(nx, ny) {
                var a = Math.pow(Math.abs(nx), 0.6) + Math.pow(Math.abs(ny), 0.6);
                if (a > 1) return null;
                return a < 0.55 ? [255, 255, 255] : a < 0.8 ? [255, 246, 170] : [255, 212, 80];
            };
            contorno = [150, 96, 12];
        } else if (tipo === 'vento') {
            contorno = [20, 80, 100];
            f = function(nx, ny) {
                var r = Math.hypot(nx, ny), cut = Math.hypot(nx + 0.38, ny);
                if (r > 0.97 || cut < 0.88) return null;
                var a = Math.round(255 * (0.5 + 0.5 * (1 - Math.abs(ny))));
                return (0.97 - r < 0.1) ? [255, 255, 255, a] : [120, 240, 255, a];
            };
        }
        if (!f) return null;
        for (var y = 0; y < S; y++) {
            for (var x = 0; x < S; x++) {
                var col = f((x - c) / R, (y - c) / R, x);
                if (col) P.px(x, y, col);
            }
        }
        P.contorno(contorno);
        var sp = criarSpriteFromData(P.d, S, S);
        if (T <= S) return sp;
        var c2 = document.createElement('canvas');
        c2.width = T; c2.height = T;
        var g2 = c2.getContext('2d');
        g2.imageSmoothingEnabled = false;
        g2.drawImage(sp.canvas, 0, 0, T, T);
        return { canvas: c2, largura: T, altura: T, desenhar: sp.desenhar };
    }

    function projetilPintado(tipo, raio) {
        if (tipo && tipo.indexOf('flecha') === 0) return flechaPintada(tipo);
        var porNome = projetilPorNome(tipo, raio);
        if (porNome) return porNome;
        var tamanho = Math.max(8, Math.round(raio * 2)); // raio pode ser decimal
        var P = _novoPintor(tamanho);
        var cor = CORES_BASE['proj' + tipo.charAt(0).toUpperCase() + tipo.slice(1)] || CORES_BASE.projBasico;
        var nuc = CORES_BASE['proj' + tipo.charAt(0).toUpperCase() + tipo.slice(1) + 'Nucleo'] || _misturar(cor, [255, 255, 255], 0.55);
        var borda = _misturar(cor, [10, 8, 20], 0.55);
        var c = tamanho / 2 - 0.5, R = Math.max(2, raio);
        for (var y = 0; y < tamanho; y++) {
            for (var x = 0; x < tamanho; x++) {
                var dist = Math.hypot(x - c, y - c) / R;
                if (dist > 1.02) continue;
                var col;
                if (dist > 0.82) col = borda;
                else if (dist > 0.5) col = _misturar(cor, borda, (dist - 0.5) / 0.7);
                else col = _misturar(nuc, cor, dist / 0.5);
                P.px(x, y, col);
            }
        }
        // brilho quente no centro (para cima/esquerda) e ponto branco
        P.px(Math.round(c - R * 0.3), Math.round(c - R * 0.3), [255, 255, 255]);
        if (R >= 5) P.px(Math.round(c - R * 0.3) + 1, Math.round(c - R * 0.3), _misturar(nuc, [255, 255, 255], 0.6));
        return criarSpriteFromData(P.d, tamanho, tamanho);
    }

    function xpPintado(raio) {
        var tamanho = Math.max(4, Math.round(raio * 2));
        var P = _novoPintor(tamanho);
        var c = tamanho / 2 - 0.5;
        for (var y = 0; y < tamanho; y++) {
            for (var x = 0; x < tamanho; x++) {
                var dx = x - c, dy = y - c;
                var dist = Math.abs(dx) + Math.abs(dy);
                if (dist > raio - 0.5) continue;
                var col;
                if (dist > raio - 1.6) col = [28, 110, 58];
                else if (dx + dy < -raio * 0.25) col = [170, 255, 190];
                else if (dx + dy > raio * 0.3) col = [42, 160, 84];
                else col = [84, 224, 112];
                P.px(x, y, col);
            }
        }
        P.px(Math.round(c - raio * 0.3), Math.round(c - raio * 0.35), [255, 255, 255]);
        return criarSpriteFromData(P.d, tamanho, tamanho);
    }

    function ouroPintado(raio) {
        var tamanho = Math.max(4, Math.round(raio * 2));
        var P = _novoPintor(tamanho);
        var c = tamanho / 2 - 0.5;
        for (var y = 0; y < tamanho; y++) {
            for (var x = 0; x < tamanho; x++) {
                var dx = x - c, dy = y - c;
                var dist = Math.hypot(dx, dy);
                if (dist > raio - 0.3) continue;
                var col;
                if (dist > raio - 1.4) col = [150, 96, 12];
                else if (dist > raio - 2.6) col = (dx + dy < 0) ? [255, 236, 130] : [214, 152, 24];
                else col = (dx + dy < -raio * 0.3) ? [255, 226, 90] : [244, 196, 44];
                P.px(x, y, col);
            }
        }
        if (raio >= 5) { P.rect(Math.round(c) - 1, Math.round(c) - 2, 2, 4, [186, 126, 18]); }
        P.px(Math.round(c - raio * 0.35), Math.round(c - raio * 0.4), [255, 255, 235]);
        return criarSpriteFromData(P.d, tamanho, tamanho);
    }

    function bauPintado() {
        var n = 24;
        var P = _novoPintor(n);
        var w1 = [168, 108, 56], w2 = [124, 78, 40], w3 = [196, 136, 74], fe = [96, 98, 114], gd = [248, 206, 56], gd2 = [190, 140, 20];
        P.elipse(11.5, 11, 10, 6.5, w1);            // tampa arredondada
        P.rect(2, 12, 20, 10, w2);                    // corpo
        P.rect(2, 12, 20, 2, [92, 58, 30]);           // sombra sob a tampa
        for (var y = 15; y <= 21; y += 3) P.rect(3, y, 18, 1, [100, 64, 34]);   // tábuas
        P.rect(4, 6, 2, 16, fe); P.rect(18, 6, 2, 16, fe);                       // cintas de ferro
        P.rect(2, 12, 20, 1, gd2);                                              // friso dourado
        P.rect(10, 11, 4, 6, gd); P.rect(10, 11, 4, 1, [255, 240, 150]);        // fecho
        P.rect(11, 13, 2, 2, [60, 40, 10]);
        P.px(3, 20, gd); P.px(20, 20, gd); P.px(3, 13, gd); P.px(20, 13, gd);
        P.rect(6, 7, 5, 1, w3);                       // reflexo na tampa
        P.contorno([24, 14, 20]);
        acabamentoSprite(P.d, n, 7);
        var sprite = criarSpriteFromData(P.d, n, n);
        return { canvas: sprite.canvas, largura: sprite.largura, altura: sprite.altura, desenhar: sprite.desenhar };
    }

    function criarInimigo(tipo, raio) {
        // arte nova (pacote 0x72); se não carregou ou o tipo não existe lá, cai nos desenhos antigos por código
        if (typeof ARTE !== 'undefined') { var nova = ARTE.inimigo(tipo); if (nova) return nova; }
        if (_CHEFES_PINTADOS[tipo]) {
            var chefe = criarChefePintado(tipo);
            if (chefe) return chefe;
        }
        if (_INIMIGOS_PINTADOS[tipo]) {
            var pintado = criarInimigoPintado(tipo);
            if (pintado) return pintado;
        }
        var tamanho = Math.max(16, Math.round(raio * 2));
        var sprites = [[], [], [], []];

        for (var dir = 0; dir < 4; dir++) {
            var p = criarCanvas(tamanho, tamanho);
            var ctx = p.ctx;
            var d = p.data;
            var cx = tamanho / 2;
            var cy = tamanho / 2;

            var cores = getCoresInimigo(tipo);
            var contorno = cores.contorno || [20, 15, 30, 255];

            // Desenhar inimigo específico
            _desenharInimigoEspecifico(ctx, d, cx, cy, raio, dir, tipo, cores, contorno);
            acabamentoSprite(d, tamanho, _sementeTexto(tipo));

            sprites[dir][0] = criarSpriteFromData(p.data, tamanho, tamanho);
            sprites[dir][1] = sprites[dir][0];
            sprites[dir][2] = sprites[dir][0];
            sprites[dir][3] = sprites[dir][0];
        }

        return sprites;
    }

    function _desenharInimigoEspecifico(ctx, data, cx, cy, raio, dir, tipo, cores, contorno) {
        // Função auxiliar para desenhar contorno (borda 1 pixel)
        function desenharComContorno(desenharFn) {
            // Desenhar contorno primeiro (expandido 1px)
            // Para simplificar, desenhamos o corpo principal e depois o contorno por cima nas bordas
            desenharFn();
        }

        switch (tipo) {
            // ===== MORCEGO ===== - Pequeno, asas pontudas, olhos brilhantes
            case 'morcego': {
                // Corpo principal (oval achatado)
                desenharRet(ctx, data, cx - 5, cy - 3, 10, 6, cores.corpo);
                // Contorno do corpo
                desenharRet(ctx, data, cx - 6, cy - 4, 12, 8, contorno);
                desenharRet(ctx, data, cx - 5, cy - 3, 10, 6, cores.corpo);

                // Asas (triângulos nas laterais)
                // Asa esquerda
                desenharTriangulo(ctx, data, cx - 6, cy, cx - 10, cy - 3, cx - 10, cy + 3, cores.asa);
                desenharTriangulo(ctx, data, cx - 6, cy, cx - 11, cy - 2, cx - 11, cy + 2, contorno);
                // Asa direita
                desenharTriangulo(ctx, data, cx + 6, cy, cx + 10, cy - 3, cx + 10, cy + 3, cores.asa);
                desenharTriangulo(ctx, data, cx + 6, cy, cx + 11, cy - 2, cx + 11, cy + 2, contorno);

                // Orelhas pontudas
                desenharTriangulo(ctx, data, cx - 4, cy - 3, cx - 3, cy - 6, cx - 2, cy - 3, cores.corpo);
                desenharTriangulo(ctx, data, cx + 4, cy - 3, cx + 3, cy - 6, cx + 2, cy - 3, cores.corpo);

                // Olhos grandes brilhantes
                var olhoY = cy - 1;
                if (dir === 2) olhoY = cy - 2;
                else if (dir === 0) olhoY = cy;
                desenharRet(ctx, data, cx - 4, olhoY, 2, 2, cores.olho);
                desenharRet(ctx, data, cx + 2, olhoY, 2, 2, cores.olho);
                // Brilho nos olhos
                desenharRet(ctx, data, cx - 3, olhoY, 1, 1, OLHO_BRILHO);
                desenharRet(ctx, data, cx + 3, olhoY, 1, 1, OLHO_BRILHO);
                break;
            }

            // ===== ESQUELETO ===== - Forma humanoide magra, costelas visíveis, crânio
            case 'esqueleto': {
                // Cabeça (crânio)
                desenharRet(ctx, data, cx - 5, cy - 9, 10, 7, cores.corpo);
                desenharRet(ctx, data, cx - 6, cy - 10, 12, 9, contorno);
                desenharRet(ctx, data, cx - 5, cy - 9, 10, 7, cores.corpo);

                // Olhos do crânio (cavidades)
                var olhoY = cy - 6;
                if (dir === 2) olhoY = cy - 5;
                else if (dir === 0) olhoY = cy - 7;
                desenharRet(ctx, data, cx - 4, olhoY, 2, 2, [10, 10, 20, 255]);
                desenharRet(ctx, data, cx + 2, olhoY, 2, 2, [10, 10, 20, 255]);
                // Brilho mágico nos olhos
                desenharRet(ctx, data, cx - 3, olhoY + 1, 1, 1, cores.olho);
                desenharRet(ctx, data, cx + 3, olhoY + 1, 1, 1, cores.olho);

                // Mandíbula
                desenharRet(ctx, data, cx - 3, cy - 3, 6, 2, cores.detalhe);

                // Costelas (torso)
                for (var i = 0; i < 4; i++) {
                    var y = cy - 1 + i * 3;
                    desenharRet(ctx, data, cx - 5, y, 10, 1, cores.osso);
                    desenharRet(ctx, data, cx - 6, y, 12, 1, contorno);
                    desenharRet(ctx, data, cx - 5, y, 10, 1, cores.osso);
                }

                // Quadril
                desenharRet(ctx, data, cx - 4, cy + 10, 8, 3, cores.corpo);
                desenharRet(ctx, data, cx - 5, cy + 10, 10, 3, contorno);
                desenharRet(ctx, data, cx - 4, cy + 10, 8, 3, cores.corpo);

                // Pernas (finas)
                desenharRet(ctx, data, cx - 3, cy + 13, 2, 6, cores.detalhe);
                desenharRet(ctx, data, cx + 1, cy + 13, 2, 6, cores.detalhe);
                // Contorno pernas
                desenharRet(ctx, data, cx - 4, cy + 13, 4, 6, contorno);
                desenharRet(ctx, data, cx, cy + 13, 4, 6, contorno);

                // Braços (finos)
                if (dir === 1) {
                    desenharRet(ctx, data, cx + 5, cy - 1, 5, 2, cores.detalhe);
                    desenharRet(ctx, data, cx + 5, cy + 1, 5, 2, contorno);
                } else if (dir === 3) {
                    desenharRet(ctx, data, cx - 10, cy - 1, 5, 2, cores.detalhe);
                    desenharRet(ctx, data, cx - 10, cy + 1, 5, 2, contorno);
                }
                break;
            }

            // ===== SLIME ===== - Forma arredondada/amórfica, núcleo interno, "gota" na cabeça
            case 'slime': {
                // Corpo principal (forma de gota/bola)
                var corpoRaio = raio - 1;
                desenharCirculoPixel(ctx, data, cx, cy + 2, corpoRaio, cores.corpo);
                // Contorno
                desenharCirculoPixel(ctx, data, cx, cy + 2, corpoRaio + 1, contorno);
                desenharCirculoPixel(ctx, data, cx, cy + 2, corpoRaio, cores.corpo);

                // "Gota" na cabeça (topo)
                desenharTriangulo(ctx, data, cx - 3, cy - 3, cx, cy - 8, cx + 3, cy - 3, cores.corpo);
                desenharTriangulo(ctx, data, cx - 4, cy - 3, cx, cy - 9, cx + 4, cy - 3, contorno);
                desenharTriangulo(ctx, data, cx - 3, cy - 3, cx, cy - 8, cx + 3, cy - 3, cores.corpo);

                // Núcleo interno (círculo menor)
                desenharCirculoPixel(ctx, data, cx, cy + 1, 4, cores.nucleo);
                // Brilho no núcleo
                desenharCirculoPixel(ctx, data, cx - 1, cy, 1, [100, 255, 150, 255]);

                // Olhos simples
                var olhoY = cy + 1;
                if (dir === 2) olhoY = cy;
                else if (dir === 0) olhoY = cy + 2;
                desenharRet(ctx, data, cx - 3, olhoY, 2, 2, cores.olho);
                desenharRet(ctx, data, cx + 1, olhoY, 2, 2, cores.olho);
                // Brilho
                desenharRet(ctx, data, cx - 2, olhoY, 1, 1, OLHO_BRILHO);
                desenharRet(ctx, data, cx + 2, olhoY, 1, 1, OLHO_BRILHO);

                // Bolhas laterais (detalhe de slime)
                desenharCirculoPixel(ctx, data, cx - 7, cy + 4, 2, cores.detalhe);
                desenharCirculoPixel(ctx, data, cx + 7, cy + 4, 2, cores.detalhe);
                break;
            }

            // ===== FANTASMA ===== - Forma fluida, cauda pontuda, semi-transparente
            case 'fantasma': {
                // Cabeça arredondada
                desenharCirculoPixel(ctx, data, cx, cy - 4, 7, cores.corpo);
                desenharCirculoPixel(ctx, data, cx, cy - 4, 8, contorno);

                // Corpo fluido (trapezoide invertido com base ondulada)
                desenharRet(ctx, data, cx - 7, cy - 2, 14, 10, cores.corpo);
                desenharRet(ctx, data, cx - 8, cy - 3, 16, 12, contorno);
                desenharRet(ctx, data, cx - 7, cy - 2, 14, 10, cores.corpo);

                // Base ondulada (cauda)
                for (var w = 0; w < 3; w++) {
                    var ondaX = cx - 6 + w * 6;
                    desenharTriangulo(ctx, data, ondaX - 2, cy + 8, ondaX, cy + 14, ondaX + 2, cy + 8, cores.cauda);
                    desenharTriangulo(ctx, data, ondaX - 3, cy + 8, ondaX, cy + 15, ondaX + 3, cy + 8, contorno);
                }

                // Olhos brilhantes
                var olhoY = cy - 2;
                if (dir === 2) olhoY = cy - 3;
                else if (dir === 0) olhoY = cy - 1;
                desenharRet(ctx, data, cx - 4, olhoY, 3, 3, cores.olho);
                desenharRet(ctx, data, cx + 1, olhoY, 3, 3, cores.olho);
                // Brilho
                desenharRet(ctx, data, cx - 3, olhoY, 1, 1, OLHO_BRILHO);
                desenharRet(ctx, data, cx + 2, olhoY, 1, 1, OLHO_BRILHO);

                // "Bochechas" brilhantes
                desenharRet(ctx, data, cx - 6, cy - 1, 2, 2, [255, 150, 255, 180]);
                desenharRet(ctx, data, cx + 4, cy - 1, 2, 2, [255, 150, 255, 180]);
                break;
            }

            // ===== ORC ===== - Largo, musculoso, presas, postura agressiva
            case 'orc': {
                // Cabeça larga com presas
                desenharRet(ctx, data, cx - 7, cy - 8, 14, 9, cores.corpo);
                desenharRet(ctx, data, cx - 8, cy - 9, 16, 11, contorno);
                desenharRet(ctx, data, cx - 7, cy - 8, 14, 9, cores.corpo);

                // Testa / sobrancelha
                desenharRet(ctx, data, cx - 6, cy - 7, 12, 2, cores.detalhe);

                // Olhos vermelhos
                var olhoY = cy - 5;
                if (dir === 2) olhoY = cy - 4;
                else if (dir === 0) olhoY = cy - 6;
                desenharRet(ctx, data, cx - 5, olhoY, 2, 2, cores.olho);
                desenharRet(ctx, data, cx + 3, olhoY, 2, 2, cores.olho);
                desenharRet(ctx, data, cx - 4, olhoY, 1, 1, [255, 150, 150, 255]);
                desenharRet(ctx, data, cx + 4, olhoY, 1, 1, [255, 150, 150, 255]);

                // Presas
                desenharTriangulo(ctx, data, cx - 3, cy + 1, cx - 2, cy + 4, cx - 1, cy + 1, [255, 250, 240, 255]);
                desenharTriangulo(ctx, data, cx + 1, cy + 1, cx + 2, cy + 4, cx + 3, cy + 1, [255, 250, 240, 255]);

                // Nariz largo
                desenharRet(ctx, data, cx - 2, cy - 1, 4, 2, cores.detalhe);

                // Torso largo e musculoso
                desenharRet(ctx, data, cx - 8, cy + 2, 16, 10, cores.pele);
                desenharRet(ctx, data, cx - 9, cy + 1, 18, 12, contorno);
                desenharRet(ctx, data, cx - 8, cy + 2, 16, 10, cores.pele);

                // Músculos peitorais
                desenharCirculoPixel(ctx, data, cx - 4, cy + 4, 3, cores.detalhe);
                desenharCirculoPixel(ctx, data, cx + 4, cy + 4, 3, cores.detalhe);

                // Cinto
                desenharRet(ctx, data, cx - 8, cy + 10, 16, 2, [60, 40, 20, 255]);

                // Pernas grossas
                desenharRet(ctx, data, cx - 5, cy + 12, 4, 7, cores.corpo);
                desenharRet(ctx, data, cx + 1, cy + 12, 4, 7, cores.corpo);
                desenharRet(ctx, data, cx - 6, cy + 11, 6, 9, contorno);
                desenharRet(ctx, data, cx, cy + 11, 6, 9, contorno);

                // Braços musculosos
                if (dir === 1) {
                    desenharRet(ctx, data, cx + 8, cy + 2, 6, 8, cores.pele);
                    desenharRet(ctx, data, cx + 8, cy + 1, 6, 8, contorno);
                    // Mão/garra
                    desenharRet(ctx, data, cx + 14, cy + 4, 3, 4, cores.detalhe);
                } else if (dir === 3) {
                    desenharRet(ctx, data, cx - 14, cy + 2, 6, 8, cores.pele);
                    desenharRet(ctx, data, cx - 14, cy + 1, 6, 8, contorno);
                    desenharRet(ctx, data, cx - 17, cy + 4, 3, 4, cores.detalhe);
                }
                break;
            }

            // ===== CAVEIRA COM CAPUZ ===== - Capuz pontudo, caveira visível, flutuante
            case 'caveiraCapuz': {
                // Capuz (triângulo alongado para cima)
                for (var h = 0; h < 10; h++) {
                    var larg = 12 - h;
                    var xIni = cx - larg / 2;
                    var y = cy - 10 - h;
                    if (h < 8) {
                        desenharRet(ctx, data, xIni, y, larg, 1, cores.corpo);
                    } else {
                        // Ponta do capuz
                        desenharRet(ctx, data, xIni, y, larg, 1, cores.detalhe);
                    }
                }
                // Contorno do capuz
                desenharTriangulo(ctx, data, cx - 7, cy - 2, cx, cy - 12, cx + 7, cy - 2, contorno);

                // Rosto da caveira (dentro do capuz)
                desenharRet(ctx, data, cx - 5, cy - 5, 10, 8, cores.caveira);
                desenharRet(ctx, data, cx - 6, cy - 6, 12, 10, contorno);
                desenharRet(ctx, data, cx - 5, cy - 5, 10, 8, cores.caveira);

                // Cavidades dos olhos (grandes e fundas)
                var olhoY = cy - 2;
                if (dir === 2) olhoY = cy - 1;
                else if (dir === 0) olhoY = cy - 3;
                desenharRet(ctx, data, cx - 4, olhoY, 3, 3, [10, 10, 20, 255]);
                desenharRet(ctx, data, cx + 1, olhoY, 3, 3, [10, 10, 20, 255]);
                // Olhos mágicos brilhantes
                desenharRet(ctx, data, cx - 3, olhoY + 1, 1, 1, cores.olho);
                desenharRet(ctx, data, cx + 2, olhoY + 1, 1, 1, cores.olho);

                // Cavidade nasal
                desenharTriangulo(ctx, data, cx - 1, cy + 1, cx, cy + 3, cx + 1, cy + 1, [10, 10, 20, 255]);

                // Dentes (mandíbula)
                for (var d = 0; d < 5; d++) {
                    desenharRet(ctx, data, cx - 3 + d, cy + 3, 1, 2, cores.caveira);
                }

                // Corpo coberto pelo capuz (sugestão de ombros)
                desenharRet(ctx, data, cx - 6, cy + 3, 12, 6, cores.detalhe);
                desenharRet(ctx, data, cx - 7, cy + 2, 14, 8, contorno);
                desenharRet(ctx, data, cx - 6, cy + 3, 12, 6, cores.detalhe);

                // Mãos saindo do capuz (opcional)
                if (dir === 1) {
                    desenharRet(ctx, data, cx + 6, cy + 4, 4, 2, cores.caveira);
                    desenharRet(ctx, data, cx + 6, cy + 5, 4, 2, contorno);
                } else if (dir === 3) {
                    desenharRet(ctx, data, cx - 10, cy + 4, 4, 2, cores.caveira);
                    desenharRet(ctx, data, cx - 10, cy + 5, 4, 2, contorno);
                }
                break;
            }

            // ===== TIPOS ANTIGOS (compatibilidade) =====
            case 'tanque': {
                desenharCirculoPixel(ctx, data, cx, cy, raio - 2, cores.corpo);
                desenharCirculoPixel(ctx, data, cx, cy, raio - 4, cores.detalhe);
                desenharRet(ctx, data, cx - 6, cy - 4, 12, 3, cores.armadura);
                desenharRet(ctx, data, cx - 4, cy + 2, 8, 2, cores.armadura);
                // Olhos
                var olhoY = cy - 1;
                if (dir === 2) olhoY = cy - 3;
                else if (dir === 0) olhoY = cy + 1;
                desenharRet(ctx, data, cx - 3, olhoY, 2, 2, cores.olho);
                desenharRet(ctx, data, cx + 1, olhoY, 2, 2, cores.olho);
                break;
            }
            case 'chefe':
            case 'chefe1':
            case 'chefe2':
            case 'chefe3': {
                desenharCirculoPixel(ctx, data, cx, cy, raio - 2, cores.corpo);
                desenharCirculoPixel(ctx, data, cx, cy, raio - 4, cores.detalhe);
                desenharTriangulo(ctx, data, cx - 8, cy - raio, cx - 4, cy - raio - 6, cx, cy - raio, cores.chifre);
                desenharTriangulo(ctx, data, cx + 8, cy - raio, cx + 4, cy - raio - 6, cx, cy - raio, cores.chifre);
                desenharRet(ctx, data, cx - 4, cy - 2, 2, 2, cores.olho);
                desenharRet(ctx, data, cx + 2, cy - 2, 2, 2, cores.olho);
                break;
            }
            default: { // basico, rapido, elite, fantasma (antigo)
                desenharCirculoPixel(ctx, data, cx, cy, raio - 2, cores.corpo);
                desenharCirculoPixel(ctx, data, cx, cy, raio - 4, cores.detalhe);
                if (tipo === 'fantasma') {
                    desenharRet(ctx, data, cx - 2, cy + raio - 2, 4, 6, cores.corpo);
                }
                var olhoY = cy - 1;
                if (dir === 2) olhoY = cy - 3;
                else if (dir === 0) olhoY = cy + 1;
                desenharRet(ctx, data, cx - 3, olhoY, 2, 2, cores.olho);
                desenharRet(ctx, data, cx + 1, olhoY, 2, 2, cores.olho);
                break;
            }
        }
    }

    var OLHO_BRILHO = [255, 255, 150, 255];

    function getCoresInimigo(tipo) {
        // Paleta compartilhada com contorno escuro (Etapa 9)
        var CONTORNO = [20, 15, 30, 255]; // Contorno escuro unificado
        var OLHO_CLARO = [255, 255, 255, 255];
        var OLHO_BRILHO = [255, 255, 150, 255];

        switch (tipo) {
            // 6 novos tipos distintos (Etapa 9)
            case 'morcego': return {
                corpo: [60, 40, 80, 255],      // Roxo escuro
                detalhe: [90, 60, 120, 255],   // Roxo médio
                asa: [40, 25, 60, 255],        // Asa mais escura
                olho: [255, 100, 200, 255],    // Olho rosa brilhante
                contorno: CONTORNO
            };
            case 'esqueleto': return {
                corpo: [180, 180, 190, 255],   // Osso claro
                detalhe: [140, 140, 150, 255], // Osso médio
                osso: [100, 100, 110, 255],    // Detalhes de osso
                olho: [100, 200, 255, 255],    // Olho azul mágico
                contorno: CONTORNO
            };
            case 'slime': return {
                corpo: [50, 180, 100, 255],    // Verde slime
                detalhe: [80, 220, 130, 255],  // Verde brilhante
                nucleo: [30, 140, 70, 255],    // Núcleo escuro
                olho: [255, 255, 100, 255],    // Olho amarelo
                contorno: CONTORNO
            };
            case 'fantasma': return {
                corpo: [160, 150, 200, 200],   // Branco azulado semi-transparente
                detalhe: [120, 100, 180, 230], // Detalhe roxo claro
                cauda: [100, 80, 160, 180],    // Cauda
                olho: [255, 80, 255, 255],     // Olho magenta
                contorno: [40, 30, 60, 255]    // Contorno mais roxo
            };
            case 'orc': return {
                corpo: [80, 140, 60, 255],     // Verde orc
                detalhe: [60, 110, 40, 255],   // Verde escuro
                pele: [100, 160, 80, 255],     // Pele mais clara
                olho: [255, 60, 60, 255],      // Olho vermelho
                contorno: CONTORNO
            };
            case 'caveiraCapuz': return {
                corpo: [40, 35, 50, 255],      // Capuz quase preto
                detalhe: [60, 50, 80, 255],    // Capuz médio
                caveira: [160, 160, 170, 255], // Caveira branca
                olho: [255, 40, 80, 255],      // Olho vermelho brilhante
                contorno: [10, 10, 20, 255]    // Contorno quase preto
            };
            // Compatibilidade com tipos antigos
            case 'basico': return { corpo: CORES_BASE.basicoCorpo, detalhe: CORES_BASE.basicoDetalhe, olho: CORES_BASE.basicoOlho, contorno: CONTORNO };
            case 'rapido': return { corpo: CORES_BASE.rapidoCorpo, detalhe: CORES_BASE.rapidoDetalhe, olho: CORES_BASE.rapidoOlho, contorno: CONTORNO };
            case 'tanque': return { corpo: CORES_BASE.tanqueCorpo, detalhe: CORES_BASE.tanqueDetalhe, armadura: CORES_BASE.tanqueArmadura, olho: CORES_BASE.tanqueOlho, contorno: CONTORNO };
            case 'elite': return { corpo: CORES_BASE.eliteCorpo, detalhe: CORES_BASE.eliteDetalhe, brilho: CORES_BASE.eliteBrilho, olho: CORES_BASE.eliteOlho, contorno: CONTORNO };
            case 'chefe':
            case 'chefe1': return { corpo: CORES_BASE.chefeCorpo, detalhe: CORES_BASE.chefeDetalhe, armadura: CORES_BASE.chefeArmadura, olho: CORES_BASE.chefeOlho, chifre: CORES_BASE.chefeChifre, contorno: CONTORNO };
            case 'chefe2': return { corpo: [170, 60, 255, 255], detalhe: [120, 30, 200, 255], armadura: [80, 20, 150, 255], olho: [255, 255, 255, 255], chifre: [60, 30, 80, 255], contorno: CONTORNO };
            case 'chefe3': return { corpo: [255, 60, 0, 255], detalhe: [200, 30, 0, 255], armadura: [150, 80, 30, 255], olho: [255, 255, 0, 255], chifre: [100, 40, 10, 255], contorno: CONTORNO };
            default: return { corpo: CORES_BASE.basicoCorpo, detalhe: CORES_BASE.basicoDetalhe, olho: CORES_BASE.basicoOlho, contorno: CONTORNO };
        }
    }

    // ============================================================
    // PROJÉTEIS
    // ============================================================
    function criarProjetil(tipo, raio) {
        return projetilPintado(tipo, raio);
    }

    function _criarProjetilAntigo(tipo, raio) {
        var tamanho = Math.max(8, raio * 2);
        var p = criarCanvas(tamanho, tamanho);
        var ctx = p.ctx;
        var d = p.data;
        var cx = tamanho / 2;
        var cy = tamanho / 2;

        var cor = CORES_BASE['proj' + tipo.charAt(0).toUpperCase() + tipo.slice(1)] || CORES_BASE.projBasico;
        var corNucleo = CORES_BASE['proj' + tipo.charAt(0).toUpperCase() + tipo.slice(1) + 'Nucleo'] || cor;

        desenharCirculoPixel(ctx, d, cx, cy, Math.max(1, raio - 2), corNucleo);
        desenharCirculoPixel(ctx, d, cx, cy, raio, cor);

        return criarSpriteFromData(p.data, tamanho, tamanho);
    }

    // ============================================================
    // ITENS (XP, Ouro)
    // ============================================================
    function criarXP(raio) {
        return xpPintado(raio);
    }

    function _criarXPAntigo(raio) {
        var tamanho = raio * 2;
        var p = criarCanvas(tamanho, tamanho);
        var ctx = p.ctx;
        var d = p.data;
        var cx = tamanho / 2;
        var cy = tamanho / 2;

        for (var y = -raio; y <= raio; y++) {
            var larg = raio - Math.abs(y);
            for (var x = -larg; x <= larg; x++) {
                var dist = Math.abs(x) + Math.abs(y);
                if (dist <= raio) {
                    var idx = ((cy + y) * tamanho + (cx + x)) * 4;
                    if (dist <= raio - 1) {
                        d[idx] = CORES_BASE.xpCor[0];
                        d[idx + 1] = CORES_BASE.xpCor[1];
                        d[idx + 2] = CORES_BASE.xpCor[2];
                        d[idx + 3] = CORES_BASE.xpCor[3];
                    } else {
                        d[idx] = CORES_BASE.xpBrilho[0];
                        d[idx + 1] = CORES_BASE.xpBrilho[1];
                        d[idx + 2] = CORES_BASE.xpBrilho[2];
                        d[idx + 3] = CORES_BASE.xpBrilho[3];
                    }
                }
            }
        }

        return criarSpriteFromData(p.data, tamanho, tamanho);
    }

    function criarOuro(raio) {
        return ouroPintado(raio);
    }

    function _criarOuroAntigo(raio) {
        var tamanho = raio * 2;
        var p = criarCanvas(tamanho, tamanho);
        var ctx = p.ctx;
        var d = p.data;
        var cx = tamanho / 2;
        var cy = tamanho / 2;

        desenharCirculoPixel(ctx, d, cx, cy, raio, CORES_BASE.ouroCor);
        desenharCirculoPixel(ctx, d, cx, cy, raio - 1, CORES_BASE.ouroBrilho);
        desenharRet(ctx, d, cx - 1, cy - 4, 2, 8, CORES_BASE.ouroCor);
        desenharRet(ctx, d, cx - 3, cy - 2, 6, 1, CORES_BASE.ouroCor);
        desenharRet(ctx, d, cx - 3, cy + 2, 6, 1, CORES_BASE.ouroCor);

        return criarSpriteFromData(p.data, tamanho, tamanho);
    }

    // ============================================================
    // CHÃO / FUNDO - Tiles 16x16
    // ============================================================
    function criarTilesChao() {
        var tiles = [];
        for (var v = 0; v < 4; v++) {
            var p = criarCanvas(16, 16);
            var ctx = p.ctx;
            var d = p.data;

            for (var y = 0; y < 16; y++) {
                for (var x = 0; x < 16; x++) {
                    var idx = (y * 16 + x) * 4;
                    var base = (x + y + v * 7) % 3 === 0 ? CORES_BASE.chao2 : CORES_BASE.chao1;
                    d[idx] = base[0];
                    d[idx + 1] = base[1];
                    d[idx + 2] = base[2];
                    d[idx + 3] = base[3];
                }
            }

            var detalhes = [[2,2], [12,3], [5,10], [13,12], [7,7], [3,14]];
            for (var i = 0; i < 2; i++) {
                var dxy = detalhes[(v * 2 + i) % detalhes.length];
                desenharRet(ctx, d, dxy[0], dxy[1], 2, 2, CORES_BASE.chaoDetalhe);
            }

            tiles.push(criarSpriteFromData(p.data, 16, 16));
        }
        return tiles;
    }

    // ============================================================
    // CHÃO DE MASMORRA (lajes de pedra com argamassa, bisel e detalhes)
    // 24 variações: 18 lajes simples e 6 com detalhe (rachadura, musgo, pedrinhas, osso, poça, runa)
    // ============================================================
    function criarTilesChaoMasmorra() {
        var tiles = [];
        var palPedra = [[46, 45, 64], [42, 42, 60], [50, 48, 68], [40, 40, 56], [44, 46, 62], [48, 44, 62]];
        var argamassa = [30, 30, 46];
        var luz = [58, 58, 80];
        var sombra = [36, 36, 52];

        function gerador(semente) {
            var s = semente >>> 0;
            return function() {
                s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
                return s / 4294967296;
            };
        }

        for (var v = 0; v < 46; v++) {
            var p = criarCanvas(16, 16);
            var d = p.data;
            var rnd = gerador(9001 + v * 131);
            var base = palPedra[v % palPedra.length];

            var put = function(x, y, c, a) {
                if (x < 0 || y < 0 || x > 15 || y > 15) return;
                var i = (y * 16 + x) * 4;
                d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
                d[i + 3] = (a === undefined) ? 255 : a;
            };

            // 1) pedra com granulação
            for (var y = 0; y < 16; y++) {
                for (var x = 0; x < 16; x++) {
                    var n = (rnd() - 0.5) * 9;
                    if (rnd() < 0.06) n -= 6; // pontinhos escuros (poros)
                    put(x, y, [base[0] + n, base[1] + n, base[2] + n * 1.1]);
                }
            }

            // 2) bisel: luz em cima/esquerda, sombra embaixo/direita
            for (var k = 1; k < 15; k++) {
                put(k, 1, luz);
                put(1, k, luz);
                put(k, 15, sombra);
                put(15, k, sombra);
            }
            // 3) argamassa na borda superior e esquerda (variações de junta deslocada)
            var junta = v % 3; // 0 reta, 1 deslocada na metade inferior, 2 deslocada na metade superior
            for (var m = 0; m < 16; m++) {
                put(m, 0, argamassa);
                var colX = 0;
                if (junta === 1 && m >= 8) colX = 8;
                if (junta === 2 && m < 8) colX = 8;
                put(colX, m, argamassa);
            }

            // 4) detalhes nas 6 últimas variações
            var det = v - 40; // 40 lajes simples e 6 com detalhe (~13%)
            if (det === 0) { // rachadura
                var cx = 3 + Math.floor(rnd() * 3), cy = 3;
                for (var st = 0; st < 10; st++) {
                    put(cx, cy, [20, 20, 32]);
                    put(cx + 1, cy + 1, [58, 58, 80], 150);
                    cy += 1;
                    cx += (rnd() < 0.5) ? 0 : 1;
                }
            } else if (det === 1) { // musgo
                for (var q = 0; q < 26; q++) {
                    var mx = 8 + Math.floor(rnd() * 7), my = 8 + Math.floor(rnd() * 7);
                    put(mx, my, rnd() < 0.5 ? [38, 72, 50] : [52, 94, 62]);
                }
            } else if (det === 2) { // pedrinhas
                for (var pe = 0; pe < 3; pe++) {
                    var ex = 3 + Math.floor(rnd() * 10), ey = 3 + Math.floor(rnd() * 10);
                    put(ex, ey, [96, 94, 116]);
                    put(ex + 1, ey, [78, 76, 98]);
                    put(ex, ey + 1, [26, 26, 40], 180);
                    put(ex + 1, ey + 1, [26, 26, 40], 180);
                }
            } else if (det === 3) { // osso
                var bone = [196, 190, 170];
                for (var bx = 4; bx <= 10; bx++) put(bx, 9, bone);
                put(3, 8, bone); put(3, 10, bone); put(11, 8, bone); put(11, 10, bone);
                for (var bx2 = 4; bx2 <= 11; bx2++) put(bx2, 10, [26, 26, 40], 160);
            } else if (det === 4) { // poça d'água
                for (var wy = 6; wy <= 11; wy++) {
                    for (var wx = 4; wx <= 12; wx++) {
                        var dx2 = (wx - 8) / 4.5, dy2 = (wy - 8.5) / 3;
                        if (dx2 * dx2 + dy2 * dy2 <= 1) put(wx, wy, wy < 8 ? [40, 62, 100] : [30, 48, 84]);
                    }
                }
                put(6, 7, [110, 150, 210]); put(7, 7, [90, 130, 190]);
            } else if (det === 5) { // runa apagada
                var run = [88, 62, 140];
                put(8, 5, run); put(8, 6, run); put(8, 7, run); put(8, 8, run); put(8, 9, run);
                put(6, 7, run); put(7, 7, run); put(9, 7, run); put(10, 7, run);
                put(7, 5, [60, 44, 100]); put(9, 9, [60, 44, 100]);
            }

            tiles.push(criarSpriteFromData(p.data, 16, 16));
        }
        return tiles;
    }

    // ============================================================
    // ACABAMENTO DE SPRITES: volume (luz/sombra), textura e contorno
    // Usado em heróis e inimigos depois de desenhados. Preserva olhos, brilhos e contornos escuros.
    // ============================================================
    function acabamentoSprite(data, n, semente) {
        var copia = new Uint8ClampedArray(data);
        function lum(i) { return copia[i] * 0.3 + copia[i + 1] * 0.59 + copia[i + 2] * 0.11; }
        function escuro(x, y) {
            if (x < 0 || y < 0 || x >= n || y >= n) return true;
            var i = (y * n + x) * 4;
            return copia[i + 3] < 40 || lum(i) < 48;
        }
        var bayer = [[0, 2], [3, 1]];
        for (var y = 0; y < n; y++) {
            for (var x = 0; x < n; x++) {
                var i = (y * n + x) * 4;
                if (copia[i + 3] < 40) continue;
                var L = lum(i);
                if (L > 232 || L < 48) continue; // olhos/brilhos e contornos ficam como estão

                var f = 1 + (0.5 - y / n) * 0.2; // mais claro em cima, mais escuro embaixo
                var luzAqui = escuro(x, y - 1) || escuro(x - 1, y);
                var sombraAqui = escuro(x, y + 1) || escuro(x + 1, y);
                if (luzAqui && !sombraAqui) f += 0.22;
                else if (sombraAqui && !luzAqui) f -= 0.26;
                else if (sombraAqui && luzAqui) f -= 0.04;

                f += (bayer[y & 1][x & 1] - 1.5) * 0.035; // textura em xadrez
                var h = (Math.imul(x + 7, 374761393) + Math.imul(y + 13, 668265263) + Math.imul(semente + 1, 2147483647)) >>> 0;
                h = h % 100;
                if (h < 10) f -= 0.08; else if (h > 91) f += 0.08;

                data[i] = Math.max(0, Math.min(255, copia[i] * f));
                data[i + 1] = Math.max(0, Math.min(255, copia[i + 1] * f));
                data[i + 2] = Math.max(0, Math.min(255, copia[i + 2] * f));
            }
        }
    }

    function _sementeTexto(txt) {
        var h = 0;
        txt = String(txt || '');
        for (var i = 0; i < txt.length; i++) h = (h * 31 + txt.charCodeAt(i)) | 0;
        return Math.abs(h);
    }

    // ============================================================
    // PARTÍCULAS
    // ============================================================
    function criarParticula(tipo) {
        var sprites = {};
        var p = criarCanvas(8, 8);
        var ctx = p.ctx;
        var d = p.data;
        var cor = CORES_BASE[tipo + 'Num'] || CORES_BASE.danoNum;

        desenharRet(ctx, d, 2, 2, 4, 4, cor);
        sprites.quadrado = criarSpriteFromData(p.data, 8, 8);

        var p2 = criarCanvas(6, 6);
        var ctx2 = p2.ctx;
        var d2 = p2.data;
        desenharCirculoPixel(ctx2, d2, 3, 3, 2, cor);
        sprites.circulo = criarSpriteFromData(p2.data, 6, 6);

        return sprites;
    }

    // ============================================================
    // BAÚ (Etapa 12) - Sprite pixel art com brilho dourado
    // ============================================================
    function criarBau() {
        return bauPintado();
    }

    function _criarBauAntigo() {
        var tamanho = 24;
        var p = criarCanvas(tamanho, tamanho);
        var ctx = p.ctx;
        var d = p.data;
        var cx = tamanho / 2;
        var cy = tamanho / 2;

        // Cores do baú
        var corMadeira = [101, 67, 33, 255];
        var corMadeiraEscuro = [60, 40, 20, 255];
        var corDourado = [255, 215, 0, 255];
        var corDouradoBrilho = [255, 240, 100, 255];
        var corFecho = [180, 150, 0, 255];

        // Base do baú (corpo principal)
        desenharRet(ctx, d, cx - 8, cy - 4, 16, 12, corMadeira);
        // Contorno
        desenharRet(ctx, d, cx - 9, cy - 5, 18, 14, corMadeiraEscuro);
        desenharRet(ctx, d, cx - 8, cy - 4, 16, 12, corMadeira);

        // Tampa do baú
        desenharRet(ctx, d, cx - 9, cy - 10, 18, 6, corMadeira);
        desenharRet(ctx, d, cx - 10, cy - 11, 20, 8, corMadeiraEscuro);
        desenharRet(ctx, d, cx - 9, cy - 10, 18, 6, corMadeira);

        // Detalhes da madeira (linhas)
        for (var y = 0; y < 3; y++) {
            desenharRet(ctx, d, cx - 7, cy - 3 + y * 4, 14, 1, corMadeiraEscuro);
        }
        for (var y = 0; y < 2; y++) {
            desenharRet(ctx, d, cx - 8, cy - 9 + y * 3, 16, 1, corMadeiraEscuro);
        }

        // Fecho dourado na frente
        desenharCirculoPixel(ctx, d, cx, cy - 2, 3, corDourado);
        desenharCirculoPixel(ctx, d, cx, cy - 2, 2, corDouradoBrilho);
        desenharRet(ctx, d, cx - 1, cy - 2, 2, 2, corFecho);

        // Detalhes dourados nas bordas (cantos)
        desenharRet(ctx, d, cx - 8, cy - 4, 2, 2, corDourado);
        desenharRet(ctx, d, cx + 6, cy - 4, 2, 2, corDourado);
        desenharRet(ctx, d, cx - 8, cy + 7, 2, 2, corDourado);
        desenharRet(ctx, d, cx + 6, cy + 7, 2, 2, corDourado);

        var sprite = criarSpriteFromData(p.data, tamanho, tamanho);
        return {
            canvas: sprite.canvas,
            largura: sprite.largura,
            altura: sprite.altura,
            desenhar: sprite.desenhar
        };
    }

    // ============================================================
    // ITENS NO CHÃO (Etapa 12)
    // ============================================================
    function itemChaoPintado(tipo) {
        var n = 16;
        var P = _novoPintor(n);
        var K = [24, 14, 20], W = [255, 255, 255];
        if (tipo === 'pao') {
            P.elipse(7.5, 9, 6.6, 4.4, [196, 128, 58]);
            P.elipse(7.2, 8.2, 6, 3.6, [226, 160, 78]);
            P.rect(4, 5, 2, 1, [250, 214, 140]); P.rect(6, 6, 3, 1, [250, 214, 140]);
            P.rect(5, 8, 1, 3, [170, 104, 44]); P.rect(8, 8, 1, 3, [170, 104, 44]); P.rect(11, 8, 1, 3, [170, 104, 44]);
            P.rect(3, 12, 10, 1, [150, 92, 38]);
        } else if (tipo === 'ima') {
            var rd = [214, 52, 60], az = [60, 108, 220], pr = [210, 214, 226];
            P.rect(2, 7, 4, 7, rd); P.rect(10, 7, 4, 7, az);
            P.rect(2, 2, 12, 5, [150, 154, 170]); P.rect(6, 5, 4, 2, [0, 0, 0, 0]);
            P.rect(2, 2, 12, 3, [190, 194, 208]);
            P.rect(6, 5, 4, 2, [0, 0, 0, 0]);
            P.rect(2, 12, 4, 2, pr); P.rect(10, 12, 4, 2, pr);
            P.px(3, 8, [255, 160, 160]); P.px(11, 8, [160, 200, 255]);
        } else if (tipo === 'bomba') {
            P.tri(8, 2, 2, 8, 14, 8, [90, 180, 255]);
            P.tri(8, 14, 2, 8, 14, 8, [48, 120, 220]);
            P.tri(8, 2, 5, 8, 11, 8, [170, 226, 255]);
            P.tri(8, 14, 8, 8, 14, 8, [34, 84, 180]);
            P.px(6, 6, W); P.px(7, 5, W);
            P.rect(7, 0, 2, 2, [150, 100, 60]); P.px(8, 0, [255, 230, 80]); P.px(9, 0, [255, 130, 40]);
        } else if (tipo === 'relogio') {
            P.elipse(7.5, 8.5, 6.4, 6.4, [214, 160, 30]);
            P.elipse(7.5, 8.5, 5, 5, [250, 246, 226]);
            P.rect(7, 4, 1, 5, [40, 30, 40]); P.rect(7, 8, 4, 1, [40, 30, 40]);
            P.px(7, 3, [190, 50, 50]); P.px(7, 13, [90, 80, 90]); P.px(2, 8, [90, 80, 90]); P.px(12, 8, [90, 80, 90]);
            P.rect(6, 0, 3, 2, [214, 160, 30]); P.px(4, 2, [214, 160, 30]); P.px(10, 2, [214, 160, 30]);
        } else {
            return null;
        }
        P.contorno(K);
        acabamentoSprite(P.d, n, _sementeTexto(tipo));
        var sp = criarSpriteFromData(P.d, n, n);
        return { canvas: sp.canvas, largura: sp.largura, altura: sp.altura, desenhar: sp.desenhar };
    }

    function criarItemChao(tipo) {
        var novoItem = itemChaoPintado(tipo);
        if (novoItem) return novoItem;
        var tamanho = 16;
        var p = criarCanvas(tamanho, tamanho);
        var ctx = p.ctx;
        var d = p.data;
        var cx = tamanho / 2;
        var cy = tamanho / 2;

        var sprite;
        switch (tipo) {
            case 'pao': // Pão - cura 30% vida
                // Base marrom claro
                desenharCirculoPixel(ctx, d, cx, cy + 1, 6, [210, 170, 100, 255]);
                desenharCirculoPixel(ctx, d, cx, cy + 1, 5, [180, 140, 70, 255]);
                // Textura do pão (pontinhos)
                desenharRet(ctx, d, cx - 3, cy - 1, 2, 1, [160, 120, 50, 255]);
                desenharRet(ctx, d, cx + 1, cy - 2, 1, 1, [160, 120, 50, 255]);
                desenharRet(ctx, d, cx - 1, cy + 1, 1, 1, [160, 120, 50, 255]);
                desenharRet(ctx, d, cx + 3, cy, 1, 1, [160, 120, 50, 255]);
                // Brilho
                desenharRet(ctx, d, cx - 2, cy - 2, 1, 1, [255, 230, 180, 255]);
                break;

            case 'ima': // Ímã - puxa orbs
                // Forma de U (ímã clássico)
                desenharRet(ctx, d, cx - 5, cy - 4, 3, 9, [80, 80, 100, 255]); // Polo N
                desenharRet(ctx, d, cx + 2, cy - 4, 3, 9, [80, 80, 100, 255]); // Polo S
                desenharRet(ctx, d, cx - 5, cy + 5, 10, 2, [80, 80, 100, 255]); // Base
                // Cores dos polos
                desenharRet(ctx, d, cx - 4, cy - 3, 1, 7, [255, 60, 60, 255]); // Vermelho (N)
                desenharRet(ctx, d, cx + 3, cy - 3, 1, 7, [60, 60, 255, 255]); // Azul (S)
                // Brilho
                desenharRet(ctx, d, cx - 4, cy - 3, 1, 1, [255, 150, 150, 255]);
                desenharRet(ctx, d, cx + 3, cy - 3, 1, 1, [150, 150, 255, 255]);
                break;

            case 'bomba': // Bomba de Cristal - explode, dano em área
                // Corpo cristalino (octógono aproximado)
                desenharRet(ctx, d, cx - 4, cy - 4, 8, 8, [100, 200, 255, 200]);
                desenharRet(ctx, d, cx - 5, cy - 5, 10, 10, [60, 150, 255, 255]);
                desenharRet(ctx, d, cx - 4, cy - 4, 8, 8, [100, 200, 255, 200]);
                // Facetas do cristal
                desenharRet(ctx, d, cx - 2, cy - 3, 4, 4, [150, 230, 255, 255]);
                desenharRet(ctx, d, cx - 1, cy - 2, 2, 2, [200, 255, 255, 255]);
                // Pavio
                desenharRet(ctx, d, cx, cy - 6, 1, 3, [80, 50, 20, 255]);
                // Fogo no pavio
                desenharRet(ctx, d, cx - 1, cy - 7, 3, 2, [255, 120, 0, 255]);
                desenharRet(ctx, d, cx, cy - 7, 1, 1, [255, 220, 0, 255]);
                break;

            case 'relogio': // Relógio - congela inimigos
                // Caixa do relógio
                desenharCirculoPixel(ctx, d, cx, cy, 6, [60, 60, 80, 255]);
                desenharCirculoPixel(ctx, d, cx, cy, 5, [40, 40, 60, 255]);
                // Mostrador
                desenharCirculoPixel(ctx, d, cx, cy, 4, [230, 230, 240, 255]);
                // Ponteiros (10:10)
                desenharRet(ctx, d, cx, cy - 3, 1, 3, [20, 20, 40, 255]); // Minutos
                desenharRet(ctx, d, cx, cy, 1, 2, [20, 20, 40, 255]); // Horas
                // Centro
                desenharRet(ctx, d, cx - 1, cy - 1, 2, 2, [20, 20, 40, 255]);
                // Brilho no vidro
                desenharRet(ctx, d, cx - 2, cy - 3, 1, 1, [255, 255, 255, 200]);
                break;
        }

        sprite = criarSpriteFromData(p.data, tamanho, tamanho);
        return {
            canvas: sprite.canvas,
            largura: sprite.largura,
            altura: sprite.altura,
            desenhar: sprite.desenhar
        };
    }

    // ============================================================
    // API PÚBLICA
    // ============================================================
    // Os sprites nunca são alterados depois de criados, então cada combinação (tipo, raio) é pintada uma vez só
    // e compartilhada. Antes, cada inimigo, projétil e orbe repintava o sprite pixel a pixel ao nascer (travava com hordas).
    var _cacheSprites = {};
    var _cacheTamanho = 0;
    function _memo(nome, fn) {
        return function(a, b) {
            var chave = nome + '|' + a + '|' + b;
            var s = _cacheSprites[chave];
            if (!s) {
                if (_cacheTamanho > 600) { _cacheSprites = {}; _cacheTamanho = 0; }
                s = fn(a, b);
                _cacheSprites[chave] = s;
                _cacheTamanho++;
            }
            return s;
        };
    }
    var _inimigoC = _memo('ini', criarInimigo);
    var _projetilC = _memo('proj', criarProjetil);
    var _xpC = _memo('xp', criarXP);
    var _ouroC = _memo('ouro', criarOuro);
    var _bauC = _memo('bau', criarBau);
    var _itemC = _memo('item', criarItemChao);
    // id do herói a partir do id ou da cor (o jogo chama com a cor)
    function _idHeroi(c) {
        var ids = ['aldric', 'lira', 'morgana', 'brom', 'nyx', 'sol'];
        if (ids.indexOf(c) >= 0) return c;
        try {
            var todos = Loja.obterTodosHerois();
            for (var i = 0; i < todos.length; i++) if (todos[i].cor === c) return todos[i].id;
        } catch (e) {}
        return null;
    }
    return {
        heroi: function(cor) {
            if (typeof ARTE !== 'undefined') { var novo = ARTE.heroi(_idHeroi(cor)); if (novo) return novo; }
            return criarHeroi(cor);
        },
        inimigo: function(tipo, raio) { return _inimigoC(tipo, raio); },
        projetil: function(tipo, raio) { return _projetilC(tipo, raio); },
        xp: function(raio) { return _xpC(raio); },
        ouro: function(raio) { return _ouroC(raio); },
        tilesChao: function() {
            if (typeof ARTE !== 'undefined') { var t = ARTE.tilesChao(); if (t) return t; }
            return criarTilesChaoMasmorra();
        },
        particula: function(tipo) { return criarParticula(tipo); },
        bau: function() { return _bauC(); },
        itemChao: function(tipo) {
            if (typeof ARTE !== 'undefined') { var novo = ARTE.item(tipo); if (novo) return novo; }
            return _itemC(tipo);
        }
    };

    // ============================================================
    // FUNÇÕES AUXILIARES
    // ============================================================
    function criarCanvas(larg, alt) {
        var canvas = document.createElement('canvas');
        canvas.width = larg;
        canvas.height = alt;
        var ctx = canvas.getContext('2d');
        var imgData = ctx.createImageData(larg, alt);
        return { canvas: canvas, ctx: ctx, data: imgData.data, largura: larg, altura: alt };
    }

    function criarCanvas16x16() {
        return criarCanvas(16, 16);
    }

    function criarSpriteFromData(data, larg, alt) {
        var canvas = document.createElement('canvas');
        canvas.width = larg;
        canvas.height = alt;
        var ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        var imgData = ctx.createImageData(larg, alt);
        imgData.data.set(data);
        ctx.putImageData(imgData, 0, 0);
        return {
            canvas: canvas,
            largura: larg,
            altura: alt,
            desenhar: function(ctx, x, y, escala) {
                escala = escala || 1;
                ctx.drawImage(this.canvas, x, y, this.largura * escala, this.altura * escala);
            }
        };
    }

    function desenharRet(ctx, data, x, y, larg, alt, cor) {
        if (x < 0 || y < 0) return;
        // Sprites sao quadrados: largura do canvas = raiz do total de pixels
        var canvasLarg = Math.round(Math.sqrt(data.length / 4));
        for (var dy = 0; dy < alt; dy++) {
            for (var dx = 0; dx < larg; dx++) {
                var px = x + dx;
                var py = y + dy;
                if (px >= 0 && py >= 0 && px < canvasLarg && py < canvasLarg) {
                    var idx = (py * canvasLarg + px) * 4;
                    if (idx >= 0 && idx + 3 < data.length) {
                        data[idx] = cor[0];
                        data[idx + 1] = cor[1];
                        data[idx + 2] = cor[2];
                        data[idx + 3] = cor[3] !== undefined ? cor[3] : 255;
                    }
                }
            }
        }
    }

    function desenharCirculoPixel(ctx, data, cx, cy, raio, cor) {
        var x = 0;
        var y = raio;
        var d = 1 - raio;
        desenharPontosCirculo(data, cx, cy, x, y, cor);
        while (y > x) {
            if (d < 0) {
                d += 2 * x + 3;
            } else {
                d += 2 * (x - y) + 5;
                y--;
            }
            x++;
            desenharPontosCirculo(data, cx, cy, x, y, cor);
        }
    }

    function desenharPontosCirculo(data, cx, cy, x, y, cor) {
        var pontos = [
            [cx + x, cy + y], [cx - x, cy + y], [cx + x, cy - y], [cx - x, cy - y],
            [cx + y, cy + x], [cx - y, cy + x], [cx + y, cy - x], [cx - y, cy - x]
        ];
        var larg = Math.sqrt(data.length / 4);
        for (var i = 0; i < pontos.length; i++) {
            var px = Math.round(pontos[i][0]);
            var py = Math.round(pontos[i][1]);
            if (px >= 0 && px < larg && py >= 0 && py < larg) {
                var idx = (py * larg + px) * 4;
                if (idx >= 0 && idx + 3 < data.length) {
                    data[idx] = cor[0];
                    data[idx + 1] = cor[1];
                    data[idx + 2] = cor[2];
                    data[idx + 3] = cor[3] !== undefined ? cor[3] : 255;
                }
            }
        }
    }

    function desenharTriangulo(ctx, data, x1, y1, x2, y2, x3, y3, cor) {
        var minY = Math.min(y1, y2, y3);
        var maxY = Math.max(y1, y2, y3);
        var larg = Math.sqrt(data.length / 4);
        for (var y = minY; y <= maxY; y++) {
            var inters = [];
            if (y1 !== y2) {
                var t = (y - y1) / (y2 - y1);
                if (t >= 0 && t <= 1) inters.push(x1 + t * (x2 - x1));
            }
            if (y2 !== y3) {
                var t = (y - y2) / (y3 - y2);
                if (t >= 0 && t <= 1) inters.push(x2 + t * (x3 - x2));
            }
            if (y3 !== y1) {
                var t = (y - y3) / (y1 - y3);
                if (t >= 0 && t <= 1) inters.push(x3 + t * (x1 - x3));
            }
            inters.sort(function(a, b) { return a - b; });
            for (var i = 0; i < inters.length; i += 2) {
                var xIni = Math.ceil(inters[i]);
                var xFim = Math.floor(inters[i + 1]);
                for (var x = xIni; x <= xFim; x++) {
                    if (x >= 0 && x < larg && y >= 0 && y < larg) {
                        var idx = (y * larg + x) * 4;
                        if (idx >= 0 && idx + 3 < data.length) {
                            data[idx] = cor[0];
                            data[idx + 1] = cor[1];
                            data[idx + 2] = cor[2];
                            data[idx + 3] = cor[3] !== undefined ? cor[3] : 255;
                        }
                    }
                }
            }
        }
    }
})();