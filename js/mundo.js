// Mundo - fundo, grid, orbs de XP, partículas, screen shake
var OrbXP = (function() {
    function OrbXP(x, y, valor) {
        this.x = x;
        this.y = y;
        this.valor = valor;
        this.raio = 8;
        this.ativo = true;
        this.velocidadeAtrair = 300;
        this.tempoVida = 0;
        this.pulso = 0;
        this.sprite = SpriteFactory.xp(this.raio);
    }

    OrbXP.prototype.atualizar = function(dt, jogador, orbsXP) {
        // Proteção contra dt inválido
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60;
        }

        // Proteção: jogador precisa existir e ter posição válida
        if (!jogador || !isFinite(jogador.x) || !isFinite(jogador.y)) {
            return;
        }

        // Proteção: posição atual não pode ser NaN
        if (!isFinite(this.x) || !isFinite(this.y)) {
            this.ativo = false;
            return;
        }

        this.tempoVida += dt;
        this.pulso += dt * 5;

        var dx = jogador.x - this.x;
        var dy = jogador.y - this.y;
        var dist = Math.hypot(dx, dy);

        // Usar raio de atração dinâmico do jogador (inclui passivo Ímã de Alma)
        var raioAtracao = jogador.raioAtracaoXP || 120;
        if (dist < raioAtracao && dist > 0) {
            this.x += (dx / dist) * this.velocidadeAtrair * dt;
            this.y += (dy / dist) * this.velocidadeAtrair * dt;
        }

        // Juntar orbs de XP próximas (Etapa 10). Comparar todas com todas a cada quadro travava o jogo com
        // muitas orbs; agora cada orb confere só a cada ~0,4 s, e junta de mais longe quando há orbs demais.
        this._cdFusao = (this._cdFusao === undefined ? Math.random() * 0.4 : this._cdFusao) - dt;
        if (orbsXP && this._cdFusao <= 0) {
            this._cdFusao = 0.4;
            var raioFusao = orbsXP.length > 150 ? 36 : 12;
            for (var i = orbsXP.length - 1; i >= 0; i--) {
                var outra = orbsXP[i];
                if (outra === this || !outra.ativo) continue;
                var dx2 = outra.x - this.x;
                var dy2 = outra.y - this.y;
                if (dx2 > raioFusao || dx2 < -raioFusao || dy2 > raioFusao || dy2 < -raioFusao) continue;
                var dist2 = Math.hypot(dx2, dy2);
                if (dist2 < raioFusao && dist2 > 0) {
                    this.valor += outra.valor;
                    // Aumentar raio visual baseado no valor (máx 16px)
                    this.raio = Math.min(8 + Math.floor(this.valor / 10), 16);
                    this.sprite = SpriteFactory.xp(this.raio);
                    outra.ativo = false;
                }
            }
        }

        if (dist < jogador.raio + this.raio) {
            jogador.ganharXp(this.valor);
            this.ativo = false;
        }

        if (this.tempoVida > 30) {
            this.ativo = false;
        }

        // Proteção: posição não pode virar NaN
        if (!isFinite(this.x) || !isFinite(this.y)) {
            this.ativo = false;
        }
    };

    OrbXP.prototype.desenhar = function(ctx) {
        if (!this.ativo) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.imageSmoothingEnabled = false;

        var escala = 1 + Math.sin(this.pulso) * 0.1;
        var offsetX = -this.sprite.largura / 2 * escala;
        var offsetY = -this.sprite.altura / 2 * escala;
        this.sprite.desenhar(ctx, offsetX, offsetY, escala);

        // Mostrar valor se orb grande (Etapa 10)
        if (this.valor > 15) {
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 8px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(this.valor, 0, 2);
        }

        ctx.restore();
    };

    return OrbXP;
})();

var OrbOuro = (function() {
    function OrbOuro(x, y, valor) {
        this.x = x;
        this.y = y;
        this.valor = valor;
        this.raio = 10;
        this.ativo = true;
        this.velocidadeAtrair = 250;
        this.tempoVida = 0;
        this.pulso = 0;
        this.sprite = SpriteFactory.ouro(this.raio);
    }

    OrbOuro.prototype.atualizar = function(dt, jogador, orbsOuro) {
        // Proteção contra dt inválido
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60;
        }

        // Proteção: jogador precisa existir e ter posição válida
        if (!jogador || !isFinite(jogador.x) || !isFinite(jogador.y)) {
            return;
        }

        // Proteção: posição atual não pode ser NaN
        if (!isFinite(this.x) || !isFinite(this.y)) {
            this.ativo = false;
            return;
        }

        this.tempoVida += dt;
        this.pulso += dt * 4;

        var dx = jogador.x - this.x;
        var dy = jogador.y - this.y;
        var dist = Math.hypot(dx, dy);

        // Usar raio de atração dinâmico do jogador (inclui passivo Ímã de Alma)
        var raioAtracao = jogador.raioAtracaoOuro || 150;
        if (dist < raioAtracao && dist > 0) {
            this.x += (dx / dist) * this.velocidadeAtrair * dt;
            this.y += (dy / dist) * this.velocidadeAtrair * dt;
        }

        // Juntar orbs de ouro próximas (Etapa 10) - mesma otimização das orbs de XP
        this._cdFusao = (this._cdFusao === undefined ? Math.random() * 0.4 : this._cdFusao) - dt;
        if (orbsOuro && this._cdFusao <= 0) {
            this._cdFusao = 0.4;
            var raioFusao = orbsOuro.length > 150 ? 40 : 15;
            for (var i = orbsOuro.length - 1; i >= 0; i--) {
                var outra = orbsOuro[i];
                if (outra === this || !outra.ativo) continue;
                var dx2 = outra.x - this.x;
                var dy2 = outra.y - this.y;
                if (dx2 > raioFusao || dx2 < -raioFusao || dy2 > raioFusao || dy2 < -raioFusao) continue;
                var dist2 = Math.hypot(dx2, dy2);
                if (dist2 < raioFusao && dist2 > 0) {
                    this.valor += outra.valor;
                    // Aumentar raio visual baseado no valor (máx 18px)
                    this.raio = Math.min(10 + Math.floor(this.valor / 8), 18);
                    this.sprite = SpriteFactory.ouro(this.raio);
                    outra.ativo = false;
                }
            }
        }

        if (dist < jogador.raio + this.raio) {
            jogador.ganharOuro(this.valor);
            this.ativo = false;
        }

        if (this.tempoVida > 20) {
            this.ativo = false;
        }

        // Proteção: posição não pode virar NaN
        if (!isFinite(this.x) || !isFinite(this.y)) {
            this.ativo = false;
        }
    };

    OrbOuro.prototype.desenhar = function(ctx) {
        if (!this.ativo) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.imageSmoothingEnabled = false;

        var escala = 1 + Math.sin(this.pulso) * 0.15;
        var offsetX = -this.sprite.largura / 2 * escala;
        var offsetY = -this.sprite.altura / 2 * escala;
        this.sprite.desenhar(ctx, offsetX, offsetY, escala);

        // Mostrar valor se orb grande (Etapa 10)
        if (this.valor > 10) {
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 8px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(this.valor, 0, 2);
        }

        ctx.restore();
    };

    return OrbOuro;
})();

// Partículas para efeitos visuais (números de dano, XP, ouro, etc.)
// Etapa 10: Agrupamento de números de dano no mesmo inimigo + limite na tela
var Particula = (function() {
    function Particula(x, y, tipo, valor, inimigoId) {
        this.x = x;
        this.y = y;
        this.tipo = tipo; // 'dano', 'critico', 'cura', 'xp', 'ouro'
        this.valor = valor || 0;
        this.valorTotal = valor || 0; // Para agrupamento
        this.vida = 1.0;
        this.maxVida = 1.0;
        this.velY = -30 - Math.random() * 40; // sobe
        this.velX = (Math.random() - 0.5) * 40;
        this.escala = 1;
        this.cor = this._corPorTipo(tipo);
        this.fonte = 'bold 14px "Courier New", monospace';
        this.inimigoId = inimigoId || null; // Para agrupar dano no mesmo inimigo
        this.tempoAgrupar = 0.3; // Tempo para agrupar (300ms)
    }

    Particula.prototype._corPorTipo = function(tipo) {
        switch (tipo) {
            case 'dano': return '#ff4444';
            case 'critico': return '#ffff00';
            case 'cura': return '#44ff44';
            case 'xp': return '#66ff88';
            case 'ouro': return '#ffdd00';
            default: return '#ffffff';
        }
    };

    // Tentar mesclar com outra partícula do mesmo inimigo (Etapa 10)
    Particula.prototype.tentarMesclar = function(outra) {
        if (this.tipo !== outra.tipo) return false;
        if (this.inimigoId === null || outra.inimigoId === null) return false;
        if (this.inimigoId !== outra.inimigoId) return false;
        if (this.tempoAgrupar <= 0 || outra.tempoAgrupar <= 0) return false;

        // Mesclar valores
        this.valorTotal += outra.valor;
        this.valor = this.valorTotal;
        // Resetar tempo de vida para manter visível
        this.vida = this.maxVida;
        this.tempoAgrupar = 0.3;
        return true;
    };

    Particula.prototype.atualizar = function(dt) {
        // Proteção contra dt inválido
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60;
        }

        // Proteção: posição e velocidade não podem ser NaN
        if (!isFinite(this.x) || !isFinite(this.y) || !isFinite(this.velX) || !isFinite(this.velY)) {
            return false;
        }

        this.vida -= dt;
        this.tempoAgrupar -= dt;
        this.y += this.velY * dt;
        this.x += this.velX * dt;
        this.velY += 60 * dt; // gravidade
        this.velX *= 0.98; // atrito
        this.escala = this.vida / this.maxVida;

        // Proteção: posição não pode virar NaN
        if (!isFinite(this.x) || !isFinite(this.y)) {
            return false;
        }

        return this.vida > 0;
    };

    Particula.prototype.desenhar = function(ctx) {
        if (this.vida <= 0) return;

        ctx.save();
        ctx.globalAlpha = this.vida / this.maxVida;
        ctx.font = this.fonte;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = this.cor;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;

        var texto = this.valorTotal > 0 ? (this.tipo === 'critico' ? 'CRIT ' + this.valorTotal : this.valorTotal) : '';
        if (this.tipo === 'xp') texto = '+' + this.valorTotal + ' XP';
        else if (this.tipo === 'ouro') texto = '+' + this.valorTotal + ' $';

        ctx.strokeText(texto, this.x, this.y);
        ctx.fillText(texto, this.x, this.y);
        ctx.restore();
    };

    return Particula;
})();

var Mundo = (function() {
    function Mundo(largura, altura) {
        this.largura = largura;
        this.altura = altura;
        this.orbsXP = [];
        this.orbsOuro = [];
        this.particulas = [];
        this.efeitos = []; // efeitos visuais curtos das armas (anéis de explosão, raios)
        this.baus = [];
        this.itensChao = [];
        this.callbacks = null;
        this.tilesChao = SpriteFactory.tilesChao();
        this.shakeX = 0;
        this.shakeY = 0;
        this.shakeTempo = 0;
        this.shakeIntensidade = 0;
        this.tremorAtivo = true; // Etapa 10: opção para desligar tremor

        // Flash vermelho ao levar dano (Etapa 11)
        this.flashVermelhoTempo = 0;
        this.flashVermelhoMax = 0;
        // Vinheta pulsante quando vida < 25%
        this.vignettePulso = false;
        this.vignetteTempo = 0;
    }

    Mundo.prototype.spawnarXP = function(x, y, valor) {
        var qtd = Math.min(4, Math.max(1, Math.floor(valor / 8)));
        for (var i = 0; i < qtd; i++) {
            var ang = Math.random() * Math.PI * 2;
            var dist = 8 + Math.random() * 18;
            this.orbsXP.push(new OrbXP(
                x + Math.cos(ang) * dist,
                y + Math.sin(ang) * dist,
                Math.ceil(valor / qtd)
            ));
        }
    };

    Mundo.prototype.spawnarOuro = function(x, y, valor) {
        var qtd = Math.min(3, Math.max(1, Math.floor(valor / 5)));
        for (var i = 0; i < qtd; i++) {
            var ang = Math.random() * Math.PI * 2;
            var dist = 10 + Math.random() * 20;
            this.orbsOuro.push(new OrbOuro(
                x + Math.cos(ang) * dist,
                y + Math.sin(ang) * dist,
                Math.ceil(valor / qtd)
            ));
        }
    };

    // Adicionar partícula de dano com agrupamento (Etapa 10)
    Mundo.prototype.adicionarParticula = function(x, y, tipo, valor, inimigoId) {
        // Limitar partículas para performance (máx 60 na tela)
        var MAX_PARTICULAS = 60;
        if (this.particulas.length >= MAX_PARTICULAS) {
            // Remover a mais antiga se for do mesmo tipo não-crítico
            var idxRemover = -1;
            for (var i = 0; i < this.particulas.length; i++) {
                if (this.particulas[i].tipo !== 'critico' && this.particulas[i].tipo !== 'xp' && this.particulas[i].tipo !== 'ouro') {
                    idxRemover = i;
                    break;
                }
            }
            if (idxRemover >= 0) {
                this.particulas.splice(idxRemover, 1);
            } else {
                return; // Cheio de partículas importantes
            }
        }

        // Tentar agrupar com partícula existente do mesmo inimigo (Etapa 10)
        if (inimigoId && (tipo === 'dano' || tipo === 'critico')) {
            for (var i = 0; i < this.particulas.length; i++) {
                var p = this.particulas[i];
                if (p.tentarMesclar({ tipo: tipo, valor: valor, inimigoId: inimigoId, tempoAgrupar: 0.3 })) {
                    return; // Mesclou, não criar nova
                }
            }
        }

        this.particulas.push(new Particula(x, y, tipo, valor, inimigoId));
    };

    // Faíscas de acerto: n quadradinhos saindo de (x,y) em leque na direção ang (ang indefinido = em todas as direções)
    Mundo.prototype.faiscar = function(x, y, ang, n, cor, vel, tam) {
        if (!this.faiscas) this.faiscas = [];
        var fa = this.faiscas;
        for (var i = 0; i < n; i++) {
            if (fa.length >= 120) return;
            var a = (ang === undefined || ang === null) ? Math.random() * Math.PI * 2 : ang + (Math.random() - 0.5) * 1.5;
            var v = (vel || 150) * (0.5 + Math.random() * 0.7);
            fa.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, dur: 0.18 + Math.random() * 0.16,
                s: (tam || 3) + (Math.random() < 0.3 ? 1 : 0), cor: Math.random() < 0.55 ? (cor || '#ffffff') : '#ffe9a8' });
        }
    };

    // Efeito visual curto: { tipo: 'anel', x, y, r, cor } ou { tipo: 'raio', x, y, x2, y2, cor }
    Mundo.prototype.adicionarEfeito = function(ef) {
        if (this.efeitos.length >= 70) return; // limite para não pesar com muitos acertos
        ef.t = 0;
        ef.dur = ef.tipo === 'raio' ? 0.16 : 0.3;
        if (ef.tipo === 'raio') {
            // ponto do meio deslocado: dá o zigue-zague do raio
            var mx = (ef.x + ef.x2) / 2, my = (ef.y + ef.y2) / 2;
            var d = Math.hypot(ef.x2 - ef.x, ef.y2 - ef.y);
            ef.mx = mx + (Math.random() - 0.5) * d * 0.35;
            ef.my = my + (Math.random() - 0.5) * d * 0.35;
        }
        this.efeitos.push(ef);
    };

    Mundo.prototype._desenharEfeitos = function(ctx) {
        for (var i = 0; i < this.efeitos.length; i++) {
            var ef = this.efeitos[i];
            var p = Math.min(1, ef.t / ef.dur);
            ctx.save();
            ctx.globalAlpha = 1 - p;
            ctx.strokeStyle = ef.cor || '#ffffff';
            if (ef.tipo === 'anel') {
                var raio = ef.r * (0.35 + 0.65 * p);
                ctx.fillStyle = ef.cor || '#ffffff';
                ctx.globalAlpha = (1 - p) * 0.22;
                ctx.beginPath();
                ctx.arc(ef.x, ef.y, raio, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = (1 - p) * 0.9;
                ctx.lineWidth = 3;
                ctx.stroke();
            } else {
                ctx.lineWidth = 3;
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo(ef.x, ef.y);
                ctx.lineTo(ef.mx, ef.my);
                ctx.lineTo(ef.x2, ef.y2);
                ctx.stroke();
                ctx.lineWidth = 1;
                ctx.strokeStyle = '#ffffff';
                ctx.stroke();
            }
            ctx.restore();
        }
    };

    Mundo.prototype.screenShake = function(intensidade, duracao) {
        if (!this.tremorAtivo) return; // Etapa 10: respeitar configuração
        this.shakeIntensidade = Math.max(this.shakeIntensidade, intensidade);
        this.shakeTempo = Math.max(this.shakeTempo, duracao);
    };

    // Flash dourado para evolução de união (Etapa 8)
    Mundo.prototype.flashDourado = function(duracao) {
        this.flashDouradoTempo = Math.max(this.flashDouradoTempo || 0, duracao);
        this.flashDouradoMax = duracao;
    };

    // Definir se tremor está ativo (Etapa 10)
    Mundo.prototype.setTremorAtivo = function(ativo) {
        this.tremorAtivo = ativo;
    };

    // Flash vermelho curto ao levar dano (Etapa 11)
    Mundo.prototype.flashDano = function() {
        this.flashVermelhoTempo = 0.15; // 150ms
        this.flashVermelhoMax = 0.15;
    };

    // Atualizar vinheta pulsante baseada na vida do jogador (Etapa 11)
    Mundo.prototype.atualizarVignette = function(jogador) {
        if (jogador && jogador.vidaMax > 0) {
            var ratio = jogador.vida / jogador.vidaMax;
            if (ratio < 0.25) {
                this.vignettePulso = true; // Ativar pulsação
                this.vignetteTempo = (this.vignetteTempo || 0) + 1; // Contador para animação
            } else {
                this.vignettePulso = false;
                this.vignetteTempo = 0;
            }
        } else {
            this.vignettePulso = false;
            this.vignetteTempo = 0;
        }
    };

    Mundo.prototype.atualizar = function(dt, jogador) {
        // Proteção contra dt inválido
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60;
        }

        // Flash vermelho ao levar dano (Etapa 11)
        if (this.flashVermelhoTempo > 0) {
            this.flashVermelhoTempo -= dt;
            if (this.flashVermelhoTempo < 0) this.flashVermelhoTempo = 0;
        }

        // Atualizar vinheta pulsante (Etapa 11)
        this.atualizarVignette(jogador);

        // Orbs XP (passar array para permitir fusão)
        for (var i = 0; i < this.orbsXP.length; i++) {
            this.orbsXP[i].atualizar(dt, jogador, this.orbsXP);
        }
        this.orbsXP = this.orbsXP.filter(function(o) { return o.ativo; });

        // Orbs Ouro (passar array para permitir fusão)
        for (var i = 0; i < this.orbsOuro.length; i++) {
            this.orbsOuro[i].atualizar(dt, jogador, this.orbsOuro);
        }
        this.orbsOuro = this.orbsOuro.filter(function(o) { return o.ativo; });

        // Baús e itens no chão (Etapa 12)
        var cb = this.callbacks;
        for (var b = 0; b < this.baus.length; b++) {
            this.baus[b].atualizar(dt, jogador, this, cb);
        }
        this.baus = this.baus.filter(function(o) { return o.ativo; });
        for (var it = 0; it < this.itensChao.length; it++) {
            this.itensChao[it].atualizar(dt, jogador, this, cb);
        }
        this.itensChao = this.itensChao.filter(function(o) { return o.ativo; });

        // Partículas
        for (var i = this.particulas.length - 1; i >= 0; i--) {
            if (!this.particulas[i].atualizar(dt)) {
                this.particulas.splice(i, 1);
            }
        }
        // Faíscas de acerto (quadradinhos que voam e somem rápido)
        var fa = this.faiscas;
        if (fa) {
            var atr = Math.exp(-5 * dt);
            for (var fi = fa.length - 1; fi >= 0; fi--) {
                var f = fa[fi];
                f.t += dt;
                if (f.t >= f.dur) { fa[fi] = fa[fa.length - 1]; fa.pop(); continue; }
                f.x += f.vx * dt; f.y += f.vy * dt;
                f.vx *= atr; f.vy *= atr;
            }
        }
        // Efeitos visuais das armas
        for (var ie = this.efeitos.length - 1; ie >= 0; ie--) {
            this.efeitos[ie].t += dt;
            if (this.efeitos[ie].t >= this.efeitos[ie].dur) this.efeitos.splice(ie, 1);
        }

        // Screen shake
        if (this.shakeTempo > 0) {
            this.shakeTempo -= dt;
            if (this.tremorAtivo) {
                this.shakeX = (Math.random() - 0.5) * this.shakeIntensidade * 2;
                this.shakeY = (Math.random() - 0.5) * this.shakeIntensidade * 2;
            } else {
                this.shakeX = 0;
                this.shakeY = 0;
            }
            this.shakeIntensidade *= 0.95;
            if (this.shakeTempo <= 0) {
                this.shakeX = 0;
                this.shakeY = 0;
            }
        }

        // Flash dourado (Etapa 8)
        if (this.flashDouradoTempo > 0) {
            this.flashDouradoTempo -= dt;
            if (this.flashDouradoTempo <= 0) {
                this.flashDouradoTempo = 0;
            }
        }

        // Proteção: shake não pode ser NaN
        if (!isFinite(this.shakeX)) this.shakeX = 0;
        if (!isFinite(this.shakeY)) this.shakeY = 0;
    };

    // Bloco de chão 512x512 (16x16 lajes), guardado em cache (no máximo 48 blocos na memória)
    Mundo.prototype._bloco = function(bx, by) {
        var chave = (bx + 1000) * 4001 + (by + 1000);
        var c = this._blocos.get(chave);
        if (c) return c;
        var TAM = 512, lajes = 16, tamLaje = 32;
        c = document.createElement('canvas');
        c.width = TAM; c.height = TAM;
        var g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        for (var ty = 0; ty < lajes; ty++) {
            for (var tx = 0; tx < lajes; tx++) {
                var gx = bx * lajes + tx, gy = by * lajes + ty;
                // mesmo sorteio de laje de antes, para o chão continuar igual
                var idx = ((Math.abs(gx * 73856093) ^ Math.abs(gy * 19349663)) >>> 0) % this.tilesChao.length;
                this.tilesChao[idx].desenhar(g, tx * tamLaje, ty * tamLaje, 2);
            }
        }
        if (typeof CENARIO !== 'undefined') CENARIO.decorar(g, bx, by);
        // escurece e suaviza o chão para personagens, inimigos e ataques se destacarem
        g.fillStyle = 'rgba(12,10,28,0.42)';
        g.fillRect(0, 0, TAM, TAM);
        this._blocos.set(chave, c);
        this._blocosOrdem.push(chave);
        if (this._blocosOrdem.length > 60) this._blocos.delete(this._blocosOrdem.shift());
        return c;
    };

    Mundo.prototype.desenhar = function(ctx, camera) {
        // camera.x/y já incluem shake (adicionado em main.js). Não somar shake novamente.
        var cx = camera.x;
        var cy = camera.y;
        // Área visível do mundo (com zoom ela muda; main.js informa em camera.w/h)
        var cw = camera.w || ctx.canvas.width;
        var ch = camera.h || ctx.canvas.height;

        // Fundo
        ctx.fillStyle = '#0d0d1a';
        ctx.fillRect(cx, cy, cw, ch);

        // Chão: desenhado em blocos de 16x16 lajes (512 px) já prontos, guardados em cache.
        // Antes eram ~700 desenhos de laje por quadro; agora são só uns 6 a 20 blocos.
        var TAM = 512;
        if (!this._blocos) { this._blocos = new Map(); this._blocosOrdem = []; }
        var b0x = Math.floor(cx / TAM), b1x = Math.floor((cx + cw) / TAM);
        var b0y = Math.floor(cy / TAM), b1y = Math.floor((cy + ch) / TAM);
        ctx.imageSmoothingEnabled = false;
        for (var by = b0y; by <= b1y; by++) {
            for (var bx = b0x; bx <= b1x; bx++) {
                ctx.drawImage(this._bloco(bx, by), bx * TAM, by * TAM);
            }
        }
        if (typeof CENARIO !== 'undefined') CENARIO.desenharChao(ctx, camera, cw, ch);
        // Mapa sem bordas visíveis (praticamente infinito)

        // Margem para não desenhar o que está fora da tela
        var vx0 = cx - 40, vx1 = cx + cw + 40, vy0 = cy - 40, vy1 = cy + ch + 40;

        // Orbs XP
        for (var i = 0; i < this.orbsXP.length; i++) {
            var oxp = this.orbsXP[i];
            if (oxp.x < vx0 || oxp.x > vx1 || oxp.y < vy0 || oxp.y > vy1) continue;
            oxp.desenhar(ctx);
        }

        // Orbs Ouro
        for (var i = 0; i < this.orbsOuro.length; i++) {
            var oou = this.orbsOuro[i];
            if (oou.x < vx0 || oou.x > vx1 || oou.y < vy0 || oou.y > vy1) continue;
            oou.desenhar(ctx);
        }

        for (var b = 0; b < this.baus.length; b++) {
            this.baus[b].desenhar(ctx);
        }
        for (var it = 0; it < this.itensChao.length; it++) {
            this.itensChao[it].desenhar(ctx);
        }

        // Faíscas de acerto
        if (this.faiscas && this.faiscas.length) {
            for (var fj = 0; fj < this.faiscas.length; fj++) {
                var g = this.faiscas[fj];
                var rest = 1 - g.t / g.dur;
                var tam = Math.max(1, Math.round(g.s * (0.4 + 0.6 * rest)));
                ctx.globalAlpha = Math.min(1, rest * 1.6);
                ctx.fillStyle = g.cor;
                ctx.fillRect(Math.round(g.x - tam / 2), Math.round(g.y - tam / 2), tam, tam);
            }
            ctx.globalAlpha = 1;
        }

        // Partículas (números de dano, etc.)
        for (var i = 0; i < this.particulas.length; i++) {
            this.particulas[i].desenhar(ctx);
        }

        // Flash dourado para evolução de união (Etapa 8) - desenhar por cima de tudo em tela
        if (this.flashDouradoTempo > 0) {
            var alpha = (this.flashDouradoTempo / this.flashDouradoMax) * 0.4;
            // Pulsar o flash
            var pulso = Math.sin((1 - this.flashDouradoTempo / this.flashDouradoMax) * Math.PI * 4) * 0.3 + 0.7;
            ctx.save();
            ctx.globalAlpha = alpha * pulso;
            ctx.fillStyle = '#ffdd00';
            ctx.fillRect(cx, cy, cw, ch);
            ctx.restore();
        }

        // Escuridão do Devorador de Sombras: só se enxerga em volta do herói
        if (this.escuridao && this.jogadorRef) {
            var jx = this.jogadorRef.x, jy = this.jogadorRef.y;
            var gr = ctx.createRadialGradient(jx, jy, 120, jx, jy, 340);
            gr.addColorStop(0, 'rgba(4,2,14,0)');
            gr.addColorStop(1, 'rgba(4,2,14,0.93)');
            ctx.save();
            ctx.fillStyle = gr;
            ctx.fillRect(cx, cy, cw, ch);
            ctx.restore();
        }

        // Tinta de evento (ex.: Lua de Sangue)
        if (this.tinta) {
            ctx.save();
            ctx.globalAlpha = this.tinta.alfa;
            ctx.fillStyle = this.tinta.cor;
            ctx.fillRect(cx, cy, cw, ch);
            ctx.restore();
        }

        // Flash vermelho ao levar dano (Etapa 11) - por cima de tudo, até do flash dourado
        if (this.flashVermelhoTempo > 0) {
            var alpha = (this.flashVermelhoTempo / this.flashVermelhoMax) * 0.35;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(cx, cy, cw, ch);
            ctx.restore();
        }

        // Vinheta pulsante quando vida < 25% (Etapa 11) - por cima de tudo
        if (this.vignettePulso) {
            var tempo = this.vignetteTempo || 0;
            var intensidade = 0.15 + Math.sin(tempo * 0.5) * 0.08; // Pulsar suave
            ctx.save();
            ctx.globalAlpha = intensidade;
            // Gradiente radial para vinheta nos cantos
            var grad = ctx.createRadialGradient(
                cx + cw/2, cy + ch/2, 0,
                cx + cw/2, cy + ch/2, Math.max(cw, ch) * 0.7
            );
            grad.addColorStop(0, 'rgba(0,0,0,0)');
            grad.addColorStop(0.6, 'rgba(0,0,0,0)');
            grad.addColorStop(1, 'rgba(180,0,0,1)');
            ctx.fillStyle = grad;
            ctx.fillRect(cx, cy, cw, ch);
            ctx.restore();
        }
    };

    // ============================================================
    // BAÚ (Etapa 12) - Dropped by elites/bosses, periodic spawn
    // ============================================================
    var Bau = (function() {
        function Bau(x, y, tipo) {
            this.x = x;
            this.y = y;
            this.tipo = tipo || 'normal'; // 'normal', 'periodico'
            this.ativo = true;
            this.raio = 18;
            this.tempoVida = 0;
            this.abertura = 0; // 0 = fechado, 1 = abrindo, 2 = aberto
            this.tempoAnimacao = 0;
            this.duracaoAnimacao = 1.5; // 1.5s de animação
            this.recompensas = []; // Array de recompensas geradas ao abrir
            this.sprite = SpriteFactory.bau();
            this.pulso = 0;
            this.indicadorBorda = false; // Para baú periódico: mostrar seta na borda da tela
        }

        Bau.prototype.atualizar = function(dt, jogador, mundo, callbacks) {
            if (!isFinite(dt) || dt <= 0 || dt > 0.1) dt = 1/60;

            this.tempoVida += dt;
            this.pulso += dt * 3;

            // Animação de abertura
            if (this.abertura > 0) {
                this.tempoAnimacao += dt;
                var progresso = Math.min(this.tempoAnimacao / this.duracaoAnimacao, 1);
                if (progresso >= 1) {
                    this.abertura = 2; // Totalmente aberto
                    // Gerar recompensas se ainda não gerou
                    if (this.recompensas.length === 0 && callbacks && callbacks.aoAbrirBau) {
                        this.recompensas = callbacks.aoAbrirBau(this, jogador, mundo);
                    }
                    // Desativar após animação completa + tempo para pegar
                    if (this.tempoAnimacao > this.duracaoAnimacao + 0.5) {
                        this.ativo = false;
                    }
                }
            }

            // Verificar colisão com jogador (apenas se não estiver abrindo/aberto)
            if (this.abertura === 0 && jogador) {
                var dx = jogador.x - this.x;
                var dy = jogador.y - this.y;
                var dist = Math.hypot(dx, dy);
                if (dist < jogador.raio + this.raio) {
                    this.abertura = 1; // Iniciar abertura
                    this.tempoAnimacao = 0;
                    if (mundo && mundo.adicionarParticula) {
                        mundo.adicionarParticula(this.x, this.y - 20, 'xp', 'Baú!');
                    }
                }
            }

            // Baú periódico expira se não for coletado
            if (this.tipo === 'periodico' && this.tempoVida > 60) {
                this.ativo = false;
            }

            // Proteção
            if (!isFinite(this.x) || !isFinite(this.y)) this.ativo = false;

            return this.ativo;
        };

        Bau.prototype.desenhar = function(ctx) {
            if (!this.ativo) return;

            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.imageSmoothingEnabled = false;

            var escala = 1.5; // Baú maior na tela
            var sprite = this.sprite;

            if (this.abertura === 0) {
                // Fechado - com pulso dourado
                var pulsoEscala = 1 + Math.sin(this.pulso) * 0.05;
                var offsetX = -sprite.largura / 2 * escala * pulsoEscala;
                var offsetY = -sprite.altura / 2 * escala * pulsoEscala;
                sprite.desenhar(ctx, offsetX, offsetY, escala * pulsoEscala);

                // Brilho dourado pulsante ao redor
                ctx.save();
                ctx.globalAlpha = 0.3 + Math.sin(this.pulso) * 0.2;
                ctx.strokeStyle = '#ffdd00';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(0, 0, 20 * escala * pulsoEscala, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            } else if (this.abertura === 1) {
                // Abrindo - animar tampa subindo
                var progresso = Math.min(this.tempoAnimacao / this.duracaoAnimacao, 1);
                var anguloTampa = -progresso * Math.PI * 0.8; // Tampa abre para trás

                // Base do baú
                var offsetX = -sprite.largura / 2 * escala;
                var offsetY = -sprite.altura / 2 * escala;
                sprite.desenhar(ctx, offsetX, offsetY, escala);

                // Partículas de brilho saindo
                for (var i = 0; i < 8; i++) {
                    var ang = (i / 8) * Math.PI * 2 + this.tempoAnimacao * 10;
                    var dist = 15 + progresso * 30;
                    var px = Math.cos(ang) * dist;
                    var py = Math.sin(ang) * dist;
                    var alpha = 1 - progresso;
                    ctx.save();
                    ctx.globalAlpha = alpha;
                    ctx.fillStyle = '#ffdd00';
                    ctx.beginPath();
                    ctx.arc(px, py, 3 * (1 - progresso), 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            } else {
                // Aberto - mostrar recompensas flutuando
                var offsetX = -sprite.largura / 2 * escala;
                var offsetY = -sprite.altura / 2 * escala;
                // Desenhar base aberta (sprite ainda serve como base)
                sprite.desenhar(ctx, offsetX, offsetY, escala);

                // Recompensas flutuando acima
                for (var i = 0; i < this.recompensas.length; i++) {
                    var rec = this.recompensas[i];
                    var floatY = -40 - i * 18 + Math.sin(this.tempoVida * 3 + i) * 4;
                    ctx.save();
                    ctx.font = 'bold 14px Arial';
                    ctx.textAlign = 'center';
                    ctx.fillStyle = rec.cor || '#ffdd00';
                    ctx.strokeStyle = '#000';
                    ctx.lineWidth = 2;
                    var texto = rec.texto || 'Recompensa';
                    ctx.strokeText(texto, 0, floatY);
                    ctx.fillText(texto, 0, floatY);
                    ctx.restore();
                }
            }

            ctx.restore();
        };

        return Bau;
    })();

    // ============================================================
    // ITENS NO CHÃO (Etapa 12) - Pão, Ímã, Bomba de Cristal, Relógio
    // ============================================================
    var ItemChao = (function() {
        var TIPOS = {
            pao: { nome: 'Pão', cor: '#d4a574', icone: '🍞', duracao: 20, efeito: 'cura', valor: 0.2 }, // Cura 20% vida
            ima: { nome: 'Ímã', cor: '#ff4488', icone: '🧲', duracao: 20, efeito: 'atrair', valor: 1 }, // Puxa todos orbs
            bomba: { nome: 'Bomba', cor: '#ff8844', icone: '💣', duracao: 20, efeito: 'explodir', valor: 1 }, // Dano em área limitada
            relogio: { nome: 'Relógio', cor: '#ffdd00', icone: '⏰', duracao: 20, efeito: 'congelar', valor: 4 } // Congela 4s
        };

        function ItemChao(x, y, tipo) {
            this.x = x;
            this.y = y;
            this.tipo = tipo || 'pao';
            this.def = TIPOS[this.tipo];
            this.ativo = true;
            this.raio = 12;
            this.tempoVida = 0;
            this.piscar = false;
            this.tempoPiscar = 0;
            this.sprite = SpriteFactory.itemChao(this.tipo);
        }

        ItemChao.prototype.atualizar = function(dt, jogador, mundo, callbacks) {
            if (!isFinite(dt) || dt <= 0 || dt > 0.1) dt = 1/60;

            this.tempoVida += dt;

            // Começar a piscar nos últimos 5 segundos
            if (this.tempoVida > this.def.duracao - 5) {
                this.tempoPiscar += dt * 10;
                this.piscar = Math.floor(this.tempoPiscar) % 2 === 0;
            }

            // Expirar
            if (this.tempoVida > this.def.duracao) {
                this.ativo = false;
                return false;
            }

            // Verificar colisão com jogador
            if (jogador) {
                var dx = jogador.x - this.x;
                var dy = jogador.y - this.y;
                var dist = Math.hypot(dx, dy);
                if (dist < jogador.raio + this.raio) {
                    this.aplicarEfeito(jogador, mundo, callbacks);
                    this.ativo = false;
                    return false;
                }
            }

            // Proteção
            if (!isFinite(this.x) || !isFinite(this.y)) this.ativo = false;

            return this.ativo;
        };

        ItemChao.prototype.aplicarEfeito = function(jogador, mundo, callbacks) {
            if (callbacks && callbacks.aoColetarItem) callbacks.aoColetarItem(this.tipo);
            switch (this.tipo) {
                case 'pao':
                    // Cura 30% da vida máxima
                    var cura = Math.floor(jogador.vidaMax * this.def.valor);
                    jogador.vida = Math.min(jogador.vidaMax, jogador.vida + cura);
                    if (mundo && mundo.adicionarParticula) {
                        mundo.adicionarParticula(this.x, this.y - 20, 'cura', '+' + cura);
                    }
                    if (callbacks && callbacks.som) callbacks.som.cura();
                    break;

                case 'ima':
                    // Puxa todos os orbs de XP e Ouro da tela
                    if (mundo) {
                        for (var i = 0; i < mundo.orbsXP.length; i++) {
                            var orb = mundo.orbsXP[i];
                            orb.x = jogador.x;
                            orb.y = jogador.y;
                        }
                        for (var j = 0; j < mundo.orbsOuro.length; j++) {
                            var orb2 = mundo.orbsOuro[j];
                            orb2.x = jogador.x;
                            orb2.y = jogador.y;
                        }
                    }
                    if (mundo && mundo.adicionarParticula) {
                        mundo.adicionarParticula(this.x, this.y - 20, 'xp', 'Ímã!');
                    }
                    if (callbacks && callbacks.som) callbacks.som.ima();
                    break;

                case 'bomba':
                    // Explode e causa dano grande a todos os inimigos visíveis (exceto chefes)
                    if (callbacks && callbacks.explodirBomba) {
                        callbacks.explodirBomba(this.x, this.y, jogador);
                    }
                    if (mundo) {
                        mundo.screenShake(15, 0.5);
                        mundo.adicionarParticula(this.x, this.y, 'critico', 'BOOM!');
                    }
                    if (callbacks && callbacks.som) callbacks.som.explosao();
                    break;

                case 'relogio':
                    // Congela todos os inimigos por 4s
                    if (callbacks && callbacks.congelarInimigos) {
                        callbacks.congelarInimigos(this.def.valor);
                    }
                    if (mundo && mundo.adicionarParticula) {
                        mundo.adicionarParticula(this.x, this.y - 20, 'xp', 'Tempo Parado!');
                    }
                    if (callbacks && callbacks.som) callbacks.som.relogio();
                    break;
            }
        };

        ItemChao.prototype.desenhar = function(ctx) {
            if (!this.ativo || this.piscar) return; // Piscar: não desenhar em frames pares

            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.imageSmoothingEnabled = false;

            var escala = 1.2;
            var sprite = this.sprite;
            var offsetX = -sprite.largura / 2 * escala;
            var offsetY = -sprite.altura / 2 * escala;
            sprite.desenhar(ctx, offsetX, offsetY, escala);

            // Efeito de brilho/flutuação
            var floatY = Math.sin(this.tempoVida * 4) * 3;
            ctx.save();
            ctx.translate(0, floatY);
            ctx.globalAlpha = 0.5;
            ctx.strokeStyle = this.def.cor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 16 * escala, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            ctx.restore();
        };

        ItemChao.TIPOS = TIPOS;

        return ItemChao;
    })();

    // Expor as classes da etapa 12 para o main.js (estavam presas neste escopo)
    window.Bau = Bau;
    window.ItemChao = ItemChao;

    return Mundo;
})();