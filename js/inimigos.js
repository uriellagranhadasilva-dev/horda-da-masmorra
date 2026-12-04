// Inimigos - perseguição, tipos variados, chefes com ataques únicos, evita sobreposição
var Inimigo = (function() {
    function Inimigo(x, y, tipo) {
        this.x = x;
        this.y = y;
        this.tipo = tipo || 'basico';
        this.ativo = true;
        this.atravessa = false;
        this.ehChefe = false;
        this.animFrame = 0;
        this.animTempo = 0;
        this.direcao = 0;
        // Props para chefes
        this.ataqueTimer = 0;
        this.fase = 1;
        this.invocacaoTimer = 0;
        // Etapa 10: Avisos visuais antes de ataques fortes
        this.avisos = []; // Array de {x, y, raio, tempoRestante, tipo, cor}
        this._configurarTipo(this.tipo);
        this.sprite = SpriteFactory.inimigo(this.tipo, this.raio);
    }

    Inimigo.prototype._configurarTipo = function(tipo) {
        var configs = {
            // Inimigos normais (6 tipos distintos - Etapa 9)
            morcego: { raio: 10, vida: 15, velocidade: 160, dano: 6, xp: 3, ouro: 1 },
            esqueleto: { raio: 14, vida: 35, velocidade: 75, dano: 12, xp: 6, ouro: 2 },
            slime: { raio: 16, vida: 50, velocidade: 50, dano: 10, xp: 8, ouro: 2 },
            fantasma: { raio: 14, vida: 25, velocidade: 110, dano: 10, xp: 10, ouro: 3, atravessa: true },
            orc: { raio: 18, vida: 80, velocidade: 60, dano: 18, xp: 18, ouro: 5 },
            caveiraCapuz: { raio: 15, vida: 40, velocidade: 85, dano: 14, xp: 12, ouro: 4 },
            // Compatibilidade com tipos antigos
            basico: { raio: 14, vida: 30, velocidade: 80, dano: 10, xp: 5, ouro: 1 },
            rapido: { raio: 12, vida: 20, velocidade: 140, dano: 8, xp: 8, ouro: 2 },
            tanque: { raio: 20, vida: 100, velocidade: 50, dano: 20, xp: 20, ouro: 5 },
            elite: { raio: 18, vida: 60, velocidade: 90, dano: 15, xp: 30, ouro: 8 },
            // Chefes base (serão sobrescritos pelo _configurarChefe)
            chefe1: { raio: 40, vida: 1400, velocidade: 50, dano: 25, xp: 500, ouro: 200 },
            chefe2: { raio: 45, vida: 2600, velocidade: 40, dano: 30, xp: 800, ouro: 350 },
            chefe3: { raio: 50, vida: 4500, velocidade: 35, dano: 35, xp: 1500, ouro: 600 },
            // Inimigos novos (variedade): goblin rápido, zumbi lento, orc mascarado forte, chort veloz; 'espelho' = cópia do Mago dos Espelhos
            goblin: { raio: 11, vida: 22, velocidade: 130, dano: 7, xp: 4, ouro: 1 },
            zumbi: { raio: 13, vida: 45, velocidade: 65, dano: 11, xp: 7, ouro: 2 },
            mascarado: { raio: 19, vida: 95, velocidade: 70, dano: 20, xp: 22, ouro: 6 },
            chort: { raio: 14, vida: 38, velocidade: 100, dano: 13, xp: 13, ouro: 4 },
            espelho: { raio: 20, vida: 30, velocidade: 85, dano: 16, xp: 0, ouro: 0 },
            // Arqueiro: atira de longe e mantém distância. Pulador: avisa no chão e salta em cima do herói
            arqueiro: { raio: 13, vida: 40, velocidade: 70, dano: 12, xp: 14, ouro: 4 },
            pulador: { raio: 15, vida: 55, velocidade: 75, dano: 18, xp: 16, ouro: 5 },
            // Chefes novos
            chefe4: { raio: 40, vida: 1500, velocidade: 55, dano: 26, xp: 600, ouro: 250 },
            chefe5: { raio: 40, vida: 2800, velocidade: 45, dano: 30, xp: 900, ouro: 380 },
            chefe6: { raio: 48, vida: 4600, velocidade: 40, dano: 34, xp: 1500, ouro: 620 },
            // Chefe final (Etapa 10)
            chefeFinal: { raio: 60, vida: 9000, velocidade: 60, dano: 50, xp: 5000, ouro: 2000 }
        };

        var cfg = configs[tipo] || configs.basico;
        for (var key in cfg) {
            this[key] = cfg[key];
        }
        this.vidaMax = this.vida;
        if (tipo === 'fantasma') this.atravessa = true;
        if (tipo.indexOf('chefe') === 0) this.ehChefe = true;
    };

    Inimigo.prototype.atualizar = function(dt, jogador, larguraMundo, alturaMundo, projeteis, callbacks) {
        if (!this.ativo) return;
        this._relogio = (this._relogio || 0) + ((isFinite(dt) && dt > 0 && dt <= 0.1) ? dt : 1 / 60); // relógio do jogo (para o limite de dano dos chefes)

        // Proteção contra dt inválido
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60;
        }

        // Proteção: posição atual não pode ser NaN
        if (!isFinite(this.x) || !isFinite(this.y)) {
            this.x = larguraMundo / 2;
            this.y = alturaMundo / 2;
        }

        // Proteção: jogador não pode ser NaN
        if (!jogador || !isFinite(jogador.x) || !isFinite(jogador.y)) {
            return;
        }

        var dx = jogador.x - this.x;
        var dy = jogador.y - this.y;
        var dist = Math.hypot(dx, dy);

        // Atualizar direção para sprite
        if (dist > 0) {
            if (Math.abs(dx) > Math.abs(dy)) {
                this.direcao = dx > 0 ? 1 : 3;
            } else {
                this.direcao = dy > 0 ? 0 : 2;
            }

            // Lentidão (armas de raio/veneno/nuvem): chefes são menos afetados
            var fatorLento = (this.lentoAte && this._relogio < this.lentoAte) ? (this.ehChefe ? 0.8 : 0.5) : 1;
            // arqueiro: aproxima até ~300 px, recua se o herói chegar perto; pulador: parado no aviso e no ar
            var fatorMov = 1;
            if (this.tipo === 'arqueiro') fatorMov = dist > 300 ? 1 : (dist < 210 ? -0.7 : 0);
            else if (this.tipo === 'pulador' && this.estadoPulo) fatorMov = 0;
            if (this._kx || this._ky) fatorMov *= 0.15; // atordoado pelo golpe: quase não anda enquanto é empurrado
            var velUsada = (!this.ehChefe && this.limiteVel && this.velocidade > this.limiteVel) ? this.limiteVel : this.velocidade;
            var vx = (dx / dist) * velUsada * fatorLento * fatorMov * dt;
            var vy = (dy / dist) * velUsada * fatorLento * fatorMov * dt;

            var novaX = this.x + vx;
            var novaY = this.y + vy;

            if (!this.atravessa) {
                var margem = this.raio;
                this.x = Math.max(margem, Math.min(larguraMundo - margem, novaX));
                this.y = Math.max(margem, Math.min(alturaMundo - margem, novaY));
            } else {
                this.x = novaX;
                this.y = novaY;
            }
        }

        // Recuo do golpe (decai rápido), clarão e achatamento
        this._jx = jogador.x; this._jy = jogador.y;
        if (this._kx || this._ky) {
            var nx = this.x + this._kx * dt, ny = this.y + this._ky * dt;
            if (!this.atravessa) {
                nx = Math.max(this.raio, Math.min(larguraMundo - this.raio, nx));
                ny = Math.max(this.raio, Math.min(alturaMundo - this.raio, ny));
            }
            this.x = nx; this.y = ny;
            var atr = Math.exp(-14 * dt);
            this._kx *= atr; this._ky *= atr;
            if (Math.abs(this._kx) + Math.abs(this._ky) < 25) { this._kx = 0; this._ky = 0; }
        }
        if (this._kres > 0) this._kres = Math.max(0, this._kres - dt * 1.2);
        if (this._flash > 0) this._flash -= dt;
        if (this._sq > 0) this._sq -= dt;

        // Proteção: posição não pode virar NaN
        if (!isFinite(this.x) || !isFinite(this.y)) {
            this.x = larguraMundo / 2;
            this.y = alturaMundo / 2;
        }

        // Lógica específica de chefes
        if (this.ehChefe) {
            this._atualizarChefe(dt, jogador, projeteis, callbacks, larguraMundo, alturaMundo);
        } else if (this.tipo === 'arqueiro' || this.tipo === 'pulador') {
            this._especial(dt, jogador, dist, projeteis, callbacks);
        }

        // Animação
        this.animTempo += dt * 8;
        this.animFrame = Math.floor(this.animTempo) % 4;
    };

    // Inimigos especiais: o arqueiro atira de longe; o pulador mostra um círculo vermelho no chão (0,8 s) e salta ali
    Inimigo.prototype._especial = function(dt, jogador, dist, projeteis, callbacks) {
        if (this.tipo === 'arqueiro') {
            if (this._tiro === undefined) this._tiro = 1 + Math.random() * 1.5;
            this._tiro -= dt;
            if (this._tiro <= 0 && dist < 420) {
                this._tiro = 2.4;
                var a = Math.atan2(jogador.y - this.y, jogador.x - this.x);
                this._lancar(new Projetil(this.x, this.y, a, this.dano, 240, 7, 'sombras', false, 1, 3.5), projeteis, 0.8);
            }
            return;
        }
        // pulador
        if (!this.estadoPulo) {
            if (this._cdPulo === undefined) this._cdPulo = 1.5 + Math.random() * 2;
            this._cdPulo -= dt;
            if (this._cdPulo <= 0 && dist < 300 && dist > 70) {
                this.estadoPulo = 'aviso'; this._tPulo = 0.8;
                this._alvoX = jogador.x; this._alvoY = jogador.y; // o alvo fica parado: dá tempo de desviar
            }
            return;
        }
        this._tPulo -= dt;
        if (this.estadoPulo === 'aviso') {
            if (this._tPulo <= 0) { this.estadoPulo = 'ar'; this._tPulo = 0.4; this._iniX = this.x; this._iniY = this.y; }
        } else {
            var u = 1 - Math.max(0, this._tPulo) / 0.4;
            this.x = this._iniX + (this._alvoX - this._iniX) * u;
            this.y = this._iniY + (this._alvoY - this._iniY) * u;
            this.alturaPulo = Math.sin(u * Math.PI) * 50;
            if (this._tPulo <= 0) {
                this.estadoPulo = null; this.alturaPulo = 0; this._cdPulo = 3.5 + Math.random();
                if (Math.hypot(jogador.x - this.x, jogador.y - this.y) < 60 && jogador.invencivelAte <= 0 && callbacks && callbacks.aoColidirJogador) {
                    callbacks.aoColidirJogador(this);
                }
            }
        }
    };

    Inimigo.prototype._atualizarChefe = function(dt, jogador, projeteis, callbacks, larguraMundo, alturaMundo) {
        // Proteção contra dt inválido
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60;
        }

        // Proteção: jogador precisa existir e ter posição válida
        if (!jogador || !isFinite(jogador.x) || !isFinite(jogador.y)) {
            return;
        }

        this.ataqueTimer -= dt;
        this.invocacaoTimer -= dt;

        // Proteção: timers não podem ser NaN
        if (!isFinite(this.ataqueTimer)) this.ataqueTimer = 0;
        if (!isFinite(this.invocacaoTimer)) this.invocacaoTimer = 0;

        // Atualizar avisos visuais (Etapa 10)
        for (var i = this.avisos.length - 1; i >= 0; i--) {
            var aviso = this.avisos[i];
            aviso.tempoRestante -= dt;
            if (aviso.tempoRestante <= 0) {
                this.avisos.splice(i, 1);
            }
        }

        // Transição de fase baseada em % de vida
        var pctVida = this.vida / this.vidaMax;
        if (pctVida < 0.5 && this.fase === 1) {
            this.fase = 2;
            this.velocidade *= 1.3;
            this.ataqueTimer = 0.5;
        } else if (pctVida < 0.2 && this.fase === 2) {
            this.fase = 3;
            this.velocidade *= 1.2;
            this.ataqueTimer = 0.3;
        }

        if (this.tipo === 'chefe1') {
            this._chefe1Comportamento(dt, jogador, projeteis, callbacks);
        } else if (this.tipo === 'chefe2') {
            this._chefe2Comportamento(dt, jogador, projeteis, callbacks);
        } else if (this.tipo === 'chefe3') {
            this._chefe3Comportamento(dt, jogador, projeteis, callbacks, larguraMundo, alturaMundo);
        } else if (this.tipo === 'chefe4') {
            this._chefe4Comportamento(dt, jogador, projeteis, callbacks);
        } else if (this.tipo === 'chefe5') {
            this._chefe5Comportamento(dt, jogador, projeteis, callbacks, larguraMundo, alturaMundo);
        } else if (this.tipo === 'chefe6') {
            this._chefe6Comportamento(dt, jogador, projeteis, callbacks);
        } else if (this.tipo === 'chefeFinal') {
            this._chefeFinalComportamento(dt, jogador, projeteis, callbacks, larguraMundo, alturaMundo);
        }
    };

    // Adicionar aviso visual antes de ataque forte (Etapa 10)
    Inimigo.prototype._adicionarAviso = function(x, y, raio, duracao, tipo, cor, angulo, anguloFim) {
        this.avisos.push({
            x: x,
            y: y,
            raio: raio,
            tempoRestante: duracao,
            tempoMax: duracao,
            tipo: tipo, // 'circulo', 'linha', 'area'
            cor: cor || '#ff4444',
            angulo: angulo || 0,
            anguloFim: anguloFim || 0
        });
    };

    // CHEFE 1: Gólem de Pedra - Projéteis em leque + invocação de rochas
    Inimigo.prototype._chefe1Comportamento = function(dt, jogador, projeteis, callbacks) {
        var intervaloBase = this.fase === 1 ? 2.0 : (this.fase === 2 ? 1.5 : 1.0);
        if (this.ataqueTimer <= 0) {
            this.ataqueTimer = intervaloBase;
            // Aviso visual antes do ataque principal
            this._adicionarAviso(this.x, this.y, 200, 0.8, 'circulo', '#ff8800');
            // Ataque 1: Leque de 5 projéteis
            var anguloBase = Math.atan2(jogador.y - this.y, jogador.x - this.x);
            for (var i = -2; i <= 2; i++) {
                var angulo = anguloBase + i * 0.25;
                var p = new Projetil(
                    this.x, this.y, angulo,
                    this.dano, 300, 10, 'trovão', false, 1, 5
                );
                this._lancar(p, projeteis, 0.6);
            }
            // Ataque 2 (fase 2+): Invocar rochas caindo
            if (this.fase >= 2) {
                this._adicionarAviso(this.x + (Math.random()-0.5)*200, this.y - 100, 30, 0.8, 'circulo', '#ff8800');
                for (var j = 0; j < 3; j++) {
                    setTimeout(function(x, y) {
                        var p = new Projetil(x, y, Math.PI/2, this.dano * 1.5, 200, 18, 'trovão', false, 1, 5);
                        this._lancar(p, projeteis, 0.6);
                    }.bind(this, this.x + (Math.random()-0.5)*200, this.y - 100), j * 200);
                }
            }
            // Ataque 3 (fase 3): Investida com linha de aviso
            if (this.fase >= 3) {
                var angulo = Math.atan2(jogador.y - this.y, jogador.x - this.x);
                var fimX = this.x + Math.cos(angulo) * 400;
                var fimY = this.y + Math.sin(angulo) * 400;
                this._adicionarAviso(this.x, this.y, 400, 0.8, 'linha', '#ff8800', angulo);
            }
        }
    };

    // CHEFE 2: Lich Sombrio - Raios encadeados + invocação de fantasmas
    Inimigo.prototype._chefe2Comportamento = function(dt, jogador, projeteis, callbacks) {
        var intervaloBase = this.fase === 1 ? 1.8 : (this.fase === 2 ? 1.2 : 0.8);
        if (this.ataqueTimer <= 0) {
            this.ataqueTimer = intervaloBase;
            // Aviso visual antes do raio principal
            this._adicionarAviso(jogador.x, jogador.y, 60, 0.8, 'circulo', '#aa44ff');
            // Ataque 1: Raio principal no jogador
            var angulo = Math.atan2(jogador.y - this.y, jogador.x - this.x);
            var p = new Projetil(this.x, this.y, angulo, this.dano * 2, 500, 8, 'sombras', true, 5, 5);
            p.critico = true;
            this._lancar(p, projeteis, 0.6);

            // Ataque 2 (fase 2+): Círculo de projéteis
            if (this.fase >= 2) {
                this._adicionarAviso(this.x, this.y, 200, 0.8, 'circulo', '#aa44ff');
                for (var i = 0; i < 12; i++) {
                    var a = (i / 12) * Math.PI * 2;
                    var p2 = new Projetil(this.x, this.y, a, this.dano, 250, 6, 'sombras', false, 1, 5);
                    this._lancar(p2, projeteis, 0.6);
                }
            }

            // Invocação (fase 3)
            if (this.fase === 3 && this.invocacaoTimer <= 0) {
                this.invocacaoTimer = 8;
                this._adicionarAviso(this.x, this.y, 150, 0.8, 'circulo', '#aa44ff');
                // Sinalizar para o gerenciador spawnar fantasmas
                if (callbacks && callbacks.chefeInvocar) callbacks.chefeInvocar(this.x, this.y, 'fantasma', 4);
            }
        }
    };

    // CHEFE 3: Dragão Ancião - Sopro de fogo + meteoros + investida
    Inimigo.prototype._chefe3Comportamento = function(dt, jogador, projeteis, callbacks, larguraMundo, alturaMundo) {
        var intervaloBase = this.fase === 1 ? 2.5 : (this.fase === 2 ? 1.8 : 1.2);
        if (this.ataqueTimer <= 0) {
            this.ataqueTimer = intervaloBase;
            var escolha = Math.random();

            if (escolha < 0.4) {
                // Sopro de fogo (leque largo)
                var anguloBase = Math.atan2(jogador.y - this.y, jogador.x - this.x);
                this._adicionarAviso(this.x, this.y, 250, 0.8, 'area', '#ff4400', anguloBase - 0.6, anguloBase + 0.6);
                for (var i = -3; i <= 3; i++) {
                    var a = anguloBase + i * 0.2;
                    var p = new Projetil(this.x, this.y, a, this.dano, 350, 12, 'fogo', true, 3, 5);
                    this._lancar(p, projeteis, 0.6);
                }
            } else if (escolha < 0.7) {
                // Chuva de meteoros (área ao redor do jogador)
                for (var j = 0; j < 6; j++) {
                    var mx = jogador.x + (Math.random() - 0.5) * 300;
                    var my = jogador.y + (Math.random() - 0.5) * 300;
                    mx = Math.max(50, Math.min(larguraMundo - 50, mx));
                    my = Math.max(50, Math.min(alturaMundo - 50, my));
                    this._adicionarAviso(mx, my, 40, 0.8, 'circulo', '#ff4400');
                    setTimeout(function(x, y) {
                        var p = new Projetil(x, y, Math.PI/2, this.dano * 2, 150, 22, 'fogo', false, 1, 5);
                        this._lancar(p, projeteis, 0.6);
                    }.bind(this, mx, my), j * 150);
                }
            } else {
                // Investida (fase 2+)
                if (this.fase >= 2) {
                    var anguloInv = Math.atan2(jogador.y - this.y, jogador.x - this.x);
                    this._adicionarAviso(this.x, this.y, 400, 0.8, 'linha', '#ff4400', anguloInv);
                    this.velocidade *= 3;
                    setTimeout(function() { this.velocidade /= 3; }.bind(this), 800);
                    // Projéteis durante investida
                    for (var k = 0; k < 8; k++) {
                        var a = anguloInv + (Math.random() - 0.5) * 0.5;
                        var p = new Projetil(this.x, this.y, a, this.dano, 400, 10, 'fogo', false, 1, 5);
                        this._lancar(p, projeteis, 0.6);
                    }
                }
            }
        }
    };

    // Os tiros dos chefes vão para a lista de projéteis dos chefes (antes iam para a lista do jogador e não feriam ninguém)
    Inimigo.prototype._lancar = function(p, projeteis, fator) {
        if (fator) p.dano *= fator;
        if (projeteis && projeteis.length < 200) projeteis.push(p);
    };

    // CHEFE 4: Rainha das Teias - teias que prendem (lentidão), cuspe em leque e crias velozes
    Inimigo.prototype._chefe4Comportamento = function(dt, jogador, projeteis, callbacks) {
        var self = this;
        this.zonas = this.zonas || [];
        for (var i = this.zonas.length - 1; i >= 0; i--) {
            var z = this.zonas[i];
            z.t -= dt;
            if (z.t <= 0) { this.zonas.splice(i, 1); continue; }
            if (Math.hypot(jogador.x - z.x, jogador.y - z.y) < z.r) jogador.lentidao = 0.3; // preso na teia
        }
        var intervalo = this.fase === 1 ? 2.6 : (this.fase === 2 ? 1.9 : 1.4);
        if (this.ataqueTimer <= 0) {
            this.ataqueTimer = intervalo;
            var zx = jogador.x + (Math.random() - 0.5) * 90, zy = jogador.y + (Math.random() - 0.5) * 90;
            this._adicionarAviso(zx, zy, 110, 0.8, 'circulo', '#cfd8ff');
            setTimeout(function() {
                if (!self.ativo) return;
                if (self.zonas.length >= 6) self.zonas.shift();
                self.zonas.push({ x: zx, y: zy, r: 110, t: 7 });
            }, 800);
            var a = Math.atan2(jogador.y - this.y, jogador.x - this.x);
            for (var k = -1; k <= 1; k++) {
                this._lancar(new Projetil(this.x, this.y, a + k * 0.3, this.dano, 320, 9, 'sombras', false, 1, 4), projeteis, 0.6);
            }
            if (this.fase >= 2 && this.invocacaoTimer <= 0) {
                this.invocacaoTimer = 7;
                if (callbacks && callbacks.chefeInvocar) callbacks.chefeInvocar(this.x, this.y, 'goblin', 4);
            }
        }
    };

    // CHEFE 5: Mago dos Espelhos - some e reaparece em volta do herói entre cópias; só o verdadeiro tem aura e barra de vida
    Inimigo.prototype._chefe5Comportamento = function(dt, jogador, projeteis, callbacks, larguraMundo, alturaMundo) {
        this.tpTimer = (this.tpTimer === undefined ? 3 : this.tpTimer) - dt;
        if (this.tpTimer <= 0) {
            this.tpTimer = this.fase === 3 ? 3.2 : 4.2;
            var copias = this.fase === 1 ? 2 : (this.fase === 2 ? 3 : 4);
            var total = copias + 1, base = Math.random() * Math.PI * 2, real = Math.floor(Math.random() * total);
            for (var i = 0; i < total; i++) {
                var ang = base + i * Math.PI * 2 / total;
                var px = Math.max(60, Math.min(larguraMundo - 60, jogador.x + Math.cos(ang) * 260));
                var py = Math.max(60, Math.min(alturaMundo - 60, jogador.y + Math.sin(ang) * 260));
                this._adicionarAviso(px, py, 40, 0.6, 'circulo', '#ff88ff');
                if (i === real) { this.x = px; this.y = py; }
                else if (callbacks && callbacks.chefeInvocar) callbacks.chefeInvocar(px, py, 'espelho', 1);
            }
        }
        var intervalo = this.fase === 1 ? 2.2 : (this.fase === 2 ? 1.6 : 1.1);
        if (this.ataqueTimer <= 0) {
            this.ataqueTimer = intervalo;
            var a = Math.atan2(jogador.y - this.y, jogador.x - this.x);
            for (var k = -2; k <= 2; k++) {
                this._lancar(new Projetil(this.x, this.y, a + k * 0.22, this.dano, 340, 8, 'sombras', false, 1, 4), projeteis, 0.6);
            }
        }
    };

    // CHEFE 6: Devorador de Sombras - escurece a tela em volta do herói e abre poças de sombra no chão
    Inimigo.prototype._chefe6Comportamento = function(dt, jogador, projeteis, callbacks) {
        if (callbacks && callbacks.escurecer) callbacks.escurecer(true); // a tela só escurece enquanto ele estiver vivo
        var self = this;
        var intervalo = this.fase === 1 ? 2.4 : (this.fase === 2 ? 1.8 : 1.3);
        if (this.ataqueTimer <= 0) {
            this.ataqueTimer = intervalo;
            var pocas = this.fase === 3 ? 5 : 3;
            for (var i = 0; i < pocas; i++) {
                var ang = Math.random() * Math.PI * 2, d = 40 + Math.random() * 140;
                var px = jogador.x + Math.cos(ang) * d, py = jogador.y + Math.sin(ang) * d;
                this._adicionarAviso(px, py, 55, 0.9, 'circulo', '#aa55ff');
                setTimeout(function(x, y) {
                    if (!self.ativo) return;
                    for (var m = 0; m < 8; m++) {
                        self._lancar(new Projetil(x, y, (m / 8) * Math.PI * 2, self.dano, 190, 8, 'sombras', false, 1, 1.2), projeteis, 0.6);
                    }
                }.bind(null, px, py), 900);
            }
            if (this.fase >= 2) {
                for (var c = 0; c < 12; c++) {
                    this._lancar(new Projetil(this.x, this.y, (c / 12) * Math.PI * 2, this.dano, 240, 7, 'sombras', false, 1, 4), projeteis, 0.6);
                }
            }
            if (this.fase === 3 && this.invocacaoTimer <= 0) {
                this.invocacaoTimer = 8;
                if (callbacks && callbacks.chefeInvocar) callbacks.chefeInvocar(this.x, this.y, 'chort', 3);
            }
        }
    };

    // CHEFE FINAL: Senhor da Masmorra - Combina todos os padrões + ataques únicos
    Inimigo.prototype._chefeFinalComportamento = function(dt, jogador, projeteis, callbacks, larguraMundo, alturaMundo) {
        var intervaloBase = this.fase === 1 ? 1.5 : (this.fase === 2 ? 1.0 : 0.7);
        if (this.ataqueTimer <= 0) {
            this.ataqueTimer = intervaloBase;
            var escolha = Math.random();

            if (escolha < 0.3) {
                // Ataque 1: Círculo de projéteis em expansão (como Chefe 2 fase 2)
                this._adicionarAviso(this.x, this.y, 250, 0.8, 'circulo', '#ff00aa');
                for (var i = 0; i < 16; i++) {
                    var a = (i / 16) * Math.PI * 2;
                    var p = new Projetil(this.x, this.y, a, this.dano, 300, 10, 'sombras', true, 3, 5);
                    this._lancar(p, projeteis, 0.6);
                }
            } else if (escolha < 0.55) {
                // Ataque 2: Leque triplo de fogo (como Chefe 3)
                var anguloBase = Math.atan2(jogador.y - this.y, jogador.x - this.x);
                this._adicionarAviso(this.x, this.y, 300, 0.8, 'area', '#ff4400', anguloBase - 0.8, anguloBase + 0.8);
                for (var k = -2; k <= 2; k++) {
                    var a = anguloBase + k * 0.3;
                    var p = new Projetil(this.x, this.y, a, this.dano * 1.2, 400, 14, 'fogo', true, 3, 5);
                    this._lancar(p, projeteis, 0.6);
                }
            } else if (escolha < 0.75) {
                // Ataque 3: Chuva de rochas (como Chefe 1 fase 2)
                this._adicionarAviso(jogador.x, jogador.y, 150, 0.8, 'circulo', '#ff8800');
                for (var j = 0; j < 5; j++) {
                    var mx = jogador.x + (Math.random() - 0.5) * 200;
                    var my = jogador.y + (Math.random() - 0.5) * 200;
                    mx = Math.max(50, Math.min(larguraMundo - 50, mx));
                    my = Math.max(50, Math.min(alturaMundo - 50, my));
                    this._adicionarAviso(mx, my, 35, 0.8, 'circulo', '#ff8800');
                    setTimeout(function(x, y) {
                        var p = new Projetil(x, y, Math.PI/2, this.dano * 1.5, 180, 20, 'trovão', false, 1, 5);
                        this._lancar(p, projeteis, 0.6);
                    }.bind(this, mx, my), j * 100);
                }
            } else {
                // Ataque 4: Investida suprema (fase 2+) - atravessa a tela
                if (this.fase >= 2) {
                    var anguloInv = Math.atan2(jogador.y - this.y, jogador.x - this.x);
                    this._adicionarAviso(this.x, this.y, Math.max(larguraMundo, alturaMundo), 0.8, 'linha', '#ff00aa', anguloInv);
                    this.velocidade *= 5;
                    setTimeout(function() { this.velocidade /= 5; }.bind(this), 1000);
                    // Projéteis durante investida
                    for (var m = 0; m < 12; m++) {
                        var a = anguloInv + (Math.random() - 0.5) * 0.6;
                        var p = new Projetil(this.x, this.y, a, this.dano, 500, 12, 'sombras', true, 5, 5);
                        this._lancar(p, projeteis, 0.6);
                    }
                }
            }

            // Invocação de elite (fase 3)
            if (this.fase === 3 && this.invocacaoTimer <= 0) {
                this.invocacaoTimer = 6;
                this._adicionarAviso(this.x, this.y, 200, 0.8, 'circulo', '#ff00aa');
                if (callbacks && callbacks.chefeInvocar) callbacks.chefeInvocar(this.x, this.y, 'caveiraCapuz', 3);
            }
        }

        // Movimento: Perseguir jogador
        var dx = jogador.x - this.x;
        var dy = jogador.y - this.y;
        var dist = Math.hypot(dx, dy);
        if (dist > 0) {
            this.x += (dx / dist) * this.velocidade * dt * 0.8;
            this.y += (dy / dist) * this.velocidade * dt * 0.8;
        }
    };

    Inimigo.prototype.receberDano = function(qtd, ox, oy, forca) {
        // Acerto: clarão branco curto + recuo (como no Vampire Survivors: o inimigo é empurrado para trás por ~0,15 s,
        // e acertos seguidos empurram cada vez menos, para o inimigo não ficar preso no ar)
        this._flash = this.ehChefe ? 0.06 : 0.09;
        this._sq = 0.12;
        if (ox === undefined || !isFinite(ox)) { ox = this._jx; oy = this._jy; }
        if (ox !== undefined && isFinite(oy)) {
            var kdx = this.x - ox, kdy = this.y - oy, kd = Math.hypot(kdx, kdy);
            if (kd < 0.001) { kdx = 1; kdy = 0; kd = 1; }
            var kv = 300 * (forca || 1) / (1 + (this._kres || 0)) * (this.ehChefe ? 0.1 : 1);
            this._kx = kdx / kd * kv; this._ky = kdy / kd * kv;
            this._kres = Math.min(3, (this._kres || 0) + 0.35);
        }
        // Chefes têm limite de dano por segundo (um "balde" que enche com o tempo): evita que armas de área
        // gigantes derrubem um chefe em um instante
        if (this.ehChefe) {
            var taxa = (this.tipo === 'chefeFinal' ? 0.07 : 0.10) * this.vidaMax; // vida por segundo
            var agora = this._relogio || 0;
            if (this._balde === undefined) { this._balde = taxa * 1.5; this._baldeT = agora; }
            this._balde = Math.min(taxa * 1.5, this._balde + (agora - this._baldeT) * taxa);
            this._baldeT = agora;
            if (qtd > this._balde) qtd = this._balde;
            this._balde -= qtd;
        }
        this.vida -= qtd;
        if (this.vida <= 0) {
            this.ativo = false;
            return true;
        }
        return false;
    };

    Inimigo.prototype.colidirJogador = function(jogador) {
        if (this.estadoPulo === 'ar') return false; // no ar não encosta (o dano vem da aterrissagem)
        var dx = jogador.x - this.x;
        var dy = jogador.y - this.y;
        var dist = Math.hypot(dx, dy);
        return dist < this.raio + jogador.raio;
    };

    Inimigo.prototype.empurrarParaFora = function(jogador) {
        var dx = this.x - jogador.x;
        var dy = this.y - jogador.y;
        var dist = Math.hypot(dx, dy);
        if (dist === 0) return;

        var forca = this.ehChefe ? 30 : 22;
        this.x += (dx / dist) * forca;
        this.y += (dy / dist) * forca;
    };

    // Sombra pré-desenhada (uma por tamanho): desenhar uma imagem é bem mais barato que montar uma elipse a cada quadro
    var _sombras = {};
    function _sombra(rx, ry, alfa) {
        var chave = rx + '|' + ry + '|' + alfa;
        var c = _sombras[chave];
        if (!c) {
            c = document.createElement('canvas');
            c.width = Math.ceil(rx * 2) + 2;
            c.height = Math.ceil(ry * 2) + 2;
            var g = c.getContext('2d');
            g.fillStyle = 'rgba(0,0,0,' + alfa + ')';
            g.beginPath();
            g.ellipse(c.width / 2, c.height / 2, rx, ry, 0, 0, Math.PI * 2);
            g.fill();
            _sombras[chave] = c;
        }
        return c;
    }

    Inimigo.prototype.desenhar = function(ctx) {
        if (!this.ativo) return;

        // Aviso do pulo do pulador: círculo vermelho no ponto onde ele vai cair
        if (this.estadoPulo && this._alvoX !== undefined) {
            var fr = this.estadoPulo === 'aviso' ? 1 - Math.max(0, this._tPulo) / 0.8 : 1;
            ctx.save();
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(255,70,70,0.9)';
            ctx.fillStyle = 'rgba(255,60,60,' + (0.10 + 0.15 * fr) + ')';
            ctx.beginPath(); ctx.arc(this._alvoX, this._alvoY, 60, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(this._alvoX, this._alvoY, 60 * fr, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }

        // Caminho rápido (inimigos comuns, sem efeito de lentidão/veneno): sem save/restore nem translate
        var lento = this.lentoAte && this._relogio < this.lentoAte;
        var veneno = this.venenoAte && this._relogio < this.venenoAte;
        if (!this.ehChefe && !lento && !veneno) {
            var spr = this.sprite[this.direcao][this.animFrame];
            var voando = this.tipo === 'fantasma' || this.tipo === 'morcego';
            var rx = this.raio * (voando ? 0.55 : 0.85), ry = this.raio * (voando ? 0.2 : 0.3);
            var som = _sombra(rx, ry, voando ? 0.2 : 0.36);
            var px = Math.round(this.x), py = Math.round(this.y);
            ctx.drawImage(som, px - som.width / 2, py + this.raio * (voando ? 1.0 : 0.78) - som.height / 2);
            if (spr) {
                var sx = Math.round(px - spr.largura / 2), sy = Math.round(py - spr.altura / 2 - (this.alturaPulo || 0));
                if (this._sq > 0) {
                    // achatamento rápido no acerto: mais largo e mais baixo (pés fixos no chão)
                    var sqf = this._sq / 0.12, sw = Math.round(spr.largura * (1 + 0.18 * sqf)), sh = Math.round(spr.altura * (1 - 0.14 * sqf));
                    sx = Math.round(px - sw / 2); sy = sy + spr.altura - sh;
                    if (this._flash > 0 && spr.desenharBranco) spr.desenharBranco(ctx, sx, sy, sw, sh);
                    else ctx.drawImage(spr.canvas, sx, sy, sw, sh);
                } else spr.desenhar(ctx, sx, sy, 1);
            }
            if (this.vida < this.vidaMax) {
                var larg = this.raio * 2;
                ctx.fillStyle = '#333';
                ctx.fillRect(px - this.raio, py - this.raio - 8, larg, 3);
                ctx.fillStyle = '#6bcb77';
                ctx.fillRect(px - this.raio, py - this.raio - 8, larg * (this.vida / this.vidaMax), 3);
            }
            return;
        }

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.imageSmoothingEnabled = false;

        var sprite = this.sprite[this.direcao][this.animFrame];
        // Sombra no chão (fantasmas e morcegos flutuam: sombra menor e mais fraca)
        var voa = this.tipo === 'fantasma' || this.tipo === 'morcego';
        ctx.fillStyle = voa ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.36)';
        ctx.beginPath();
        ctx.ellipse(0, this.raio * (voa ? 1.0 : 0.78), this.raio * (voa ? 0.55 : 0.85), this.raio * (voa ? 0.2 : 0.3), 0, 0, Math.PI * 2);
        ctx.fill();
        // Estados: lento (azul) e envenenado (verde): aura no chão + bolinha acima da cabeça
        var estaLento = this.lentoAte && this._relogio < this.lentoAte;
        var estaVeneno = this.venenoAte && this._relogio < this.venenoAte;
        if (estaLento || estaVeneno) {
            ctx.fillStyle = estaVeneno ? 'rgba(90,230,90,0.45)' : 'rgba(90,170,255,0.45)';
            ctx.beginPath();
            ctx.ellipse(0, this.raio * 0.8, this.raio * 1.05, this.raio * 0.38, 0, 0, Math.PI * 2);
            ctx.fill();
            if (estaVeneno && estaLento) {
                ctx.fillStyle = 'rgba(90,170,255,0.9)';
                ctx.beginPath(); ctx.arc(this.raio * 0.5, -this.raio - 2, 2.5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = estaVeneno ? '#6cf06c' : '#7fc4ff';
            ctx.beginPath(); ctx.arc(0, -this.raio - 2, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        if (sprite) {
            var escala = 1;
            var offsetX = -sprite.largura / 2 * escala;
            var offsetY = -sprite.altura / 2 * escala;
            if (this._flash > 0 && sprite.desenharBranco) sprite.desenharBranco(ctx, offsetX, offsetY, sprite.largura * escala, sprite.altura * escala);
            else sprite.desenhar(ctx, offsetX, offsetY, escala);
        }

        // Barra de vida
        if (this.vida < this.vidaMax) {
            var barraLargura = this.raio * 2;
            var barraAltura = 3;
            ctx.fillStyle = '#333';
            ctx.fillRect(-this.raio, -this.raio - 8, barraLargura, barraAltura);
            ctx.fillStyle = this.ehChefe ? '#ff4444' : '#6bcb77';
            ctx.fillRect(-this.raio, -this.raio - 8, barraLargura * (this.vida / this.vidaMax), barraAltura);
        }

        // Efeito de chefe
        if (this.ehChefe) {
            var corAura = { chefe1: '#ff8800', chefe2: '#aa44ff', chefe4: '#cfd8ff', chefe5: '#ff66ff', chefe6: '#7a3cff' }[this.tipo] || '#ff4400';
            ctx.strokeStyle = corAura;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, this.raio + 6 + Math.sin(this.animTempo * 3) * 4, 0, Math.PI * 2);
            ctx.stroke();
            // Indicador de fase
            if (this.fase > 1) {
                ctx.fillStyle = corAura;
                ctx.font = 'bold 12px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('FASE ' + this.fase, 0, -this.raio - 18);
            }
        }

        ctx.restore();

        // Teias da Rainha (zonas que deixam o herói lento)
        if (this.zonas && this.zonas.length) {
            ctx.save();
            for (var zi = 0; zi < this.zonas.length; zi++) {
                var zn = this.zonas[zi];
                ctx.globalAlpha = Math.min(1, zn.t / 1.5) * 0.9;
                ctx.fillStyle = 'rgba(220,228,255,0.18)';
                ctx.strokeStyle = 'rgba(235,240,255,0.85)';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(zn.x, zn.y, zn.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(zn.x, zn.y, zn.r * 0.55, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath();
                for (var rr = 0; rr < 8; rr++) {
                    ctx.moveTo(zn.x, zn.y);
                    ctx.lineTo(zn.x + Math.cos(rr * Math.PI / 4) * zn.r, zn.y + Math.sin(rr * Math.PI / 4) * zn.r);
                }
                ctx.stroke();
            }
            ctx.restore();
        }

        // Desenhar avisos visuais (Etapa 10) - em coordenadas do mundo
        if (this.avisos.length > 0) {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            for (var i = 0; i < this.avisos.length; i++) {
                var aviso = this.avisos[i];
                var pct = 1 - (aviso.tempoRestante / aviso.tempoMax);
                var alpha = 0.8 * (1 - pct); // Fade out
                var escala = 0.5 + pct * 1.5; // Expandir de 0.5x para 2x

                ctx.globalAlpha = alpha;
                ctx.strokeStyle = aviso.cor;
                ctx.lineWidth = 3;

                if (aviso.tipo === 'circulo') {
                    ctx.beginPath();
                    ctx.arc(aviso.x, aviso.y, aviso.raio * escala, 0, Math.PI * 2);
                    ctx.stroke();
                    // Círculo interno pulsante
                    ctx.beginPath();
                    ctx.arc(aviso.x, aviso.y, aviso.raio * escala * 0.6, 0, Math.PI * 2);
                    ctx.stroke();
                } else if (aviso.tipo === 'linha') {
                    // Linha indicando direção do ataque
                    var ang = aviso.angulo;
                    var x1 = aviso.x - Math.cos(ang) * aviso.raio * escala;
                    var y1 = aviso.y - Math.sin(ang) * aviso.raio * escala;
                    var x2 = aviso.x + Math.cos(ang) * aviso.raio * escala;
                    var y2 = aviso.y + Math.sin(ang) * aviso.raio * escala;
                    ctx.beginPath();
                    ctx.moveTo(x1, y1);
                    ctx.lineTo(x2, y2);
                    ctx.stroke();
                    // Setas nas extremidades
                    var tamSeta = 15;
                    for (var s = 0; s < 2; s++) {
                        var sx = s === 0 ? x1 : x2;
                        var sy = s === 0 ? y1 : y2;
                        var sang = s === 0 ? ang + Math.PI : ang;
                        ctx.beginPath();
                        ctx.moveTo(sx, sy);
                        ctx.lineTo(sx + Math.cos(sang + 0.5) * tamSeta, sy + Math.sin(sang + 0.5) * tamSeta);
                        ctx.moveTo(sx, sy);
                        ctx.lineTo(sx + Math.cos(sang - 0.5) * tamSeta, sy + Math.sin(sang - 0.5) * tamSeta);
                        ctx.stroke();
                    }
                } else if (aviso.tipo === 'area') {
                    // Setor circular (leque) - sopro de fogo
                    var angIni = aviso.angulo;
                    var angFim = aviso.anguloFim;
                    ctx.beginPath();
                    ctx.moveTo(aviso.x, aviso.y);
                    ctx.arc(aviso.x, aviso.y, aviso.raio * escala, angIni, angFim);
                    ctx.closePath();
                    ctx.stroke();
                    // Preenchimento semitransparente
                    ctx.fillStyle = aviso.cor;
                    ctx.globalAlpha = alpha * 0.3;
                    ctx.fill();
                    ctx.globalAlpha = alpha;
                }
            }
            ctx.restore();
        }
    };

    return Inimigo;
})();

// Projetil é definido em armas.js (carregado antes deste arquivo)
// Usamos o Projetil global com maxTempoVida configurável

var GerenciadorInimigos = (function() {
    function GerenciadorInimigos(larguraMundo, alturaMundo) {
        this.larguraMundo = larguraMundo;
        this.alturaMundo = alturaMundo;
        this.inimigos = [];
        this.tempoSpawn = 0;
        this.intervaloSpawn = 1000;
        this.dificuldade = 1;
        this.tempoDecorrido = 0;
        this.chefesSpawnados = 0;
        this.callbacks = null;
        this.som = null;
        this.projeteisChefe = []; // Projéteis disparados pelos chefes
        // Grade espacial para otimização (Etapa 11)
        this.spatialHash = new SpatialHash(100);
    }

    GerenciadorInimigos.prototype.atualizar = function(dt, jogador, som, callbacks) {
        this.som = som;
        this.callbacks = callbacks;

        // Proteção contra dt inválido
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60;
        }

        this.tempoDecorrido += dt;
        this.tempoSpawn += dt * 1000;

        // Proteção contra NaN nos contadores de tempo
        if (!isFinite(this.tempoDecorrido)) this.tempoDecorrido = 0;
        if (!isFinite(this.tempoSpawn)) this.tempoSpawn = 0;

        this._atualizarDificuldade();
        this._spawnarInimigos(dt, jogador);
        this._atualizarInimigos(dt, jogador);
        this._atualizarProjeteisChefe(dt);
        this._limparMortos();
        this._evitarSobreposicao();
    };

    GerenciadorInimigos.prototype._atualizarDificuldade = function() {
        this.dificuldade = 1 + Math.floor(this.tempoDecorrido / 45);
        this.dificuldade = Math.min(this.dificuldade, 15);
        this.intervaloSpawn = Math.max(300, 1000 - this.dificuldade * 55) * (this.fatorIntervalo || 1) / (1 + 0.1 * (this.maldicao || 0)); // fator < 1 na Lua de Sangue; Maldição acelera
    };

    GerenciadorInimigos.prototype._spawnarInimigos = function(dt, jogador) {
        if (this.tempoSpawn >= this.intervaloSpawn) {
            this.tempoSpawn = 0;

            // Limite máximo de inimigos ativos para performance (meta: 200)
            var inimigosAtivos = this.inimigos.length; // (mortos são removidos todo quadro em _limparMortos)
            var MAX_INIMIGOS = 200;
            var rampa = Math.min(1, (this.tempoDecorrido || 0) / 480); // aumentos graduais: chegam ao máximo aos 8 min
            var qtd = Math.min(3 + Math.floor(this.dificuldade * 0.9), 17);
            qtd = Math.round(qtd * (1 + 0.25 * rampa)); // até +25% de inimigos
            qtd += Math.min(6, Math.floor(Math.max(0, (this.tempoDecorrido || 0) - 630) / 90)); // depois do nível 15: +1 por leva a cada 1,5 min (até +6)
            qtd = Math.min(qtd, Math.max(0, MAX_INIMIGOS - inimigosAtivos));

            for (var i = 0; i < qtd; i++) {
                this._spawnarUmInimigo(jogador);
            }

            // Chefe a cada 3 minutos (180s), max 3 chefes diferentes
            var chefeIdx = Math.floor(this.tempoDecorrido / 180);
            if (chefeIdx > this.chefesSpawnados && this.chefesSpawnados < 3) {
                this._spawnarChefe(jogador, this.chefesSpawnados);
                this.chefesSpawnados = chefeIdx;
            }
        }
    };

    GerenciadorInimigos.prototype._spawnarUmInimigo = function(jogador) {
        var ponto = pontoForaDaTela(jogador, 20 + Math.random() * 60);
        var x = ponto.x, y = ponto.y;

        // 6 novos tipos de inimigos (Etapa 9) com progressão por dificuldade
        var tipo = 'morcego'; // Inimigo base mais fraco
        var r = Math.random();

        if (this.dificuldade >= 1) {
            // Dificuldade 1-2: Morcegos e Esqueletos
            if (r < 0.6) tipo = 'morcego';
            else tipo = 'esqueleto';
        }
        if (this.dificuldade >= 3) {
            // Dificuldade 3-4: Slimes aparecem
            if (r < 0.4) tipo = 'morcego';
            else if (r < 0.7) tipo = 'esqueleto';
            else tipo = 'slime';
        }
        if (this.dificuldade >= 5) {
            // Dificuldade 5-6: Fantasmas aparecem
            if (r < 0.3) tipo = 'morcego';
            else if (r < 0.55) tipo = 'esqueleto';
            else if (r < 0.75) tipo = 'slime';
            else tipo = 'fantasma';
        }
        if (this.dificuldade >= 7) {
            // Dificuldade 7-8: Orcs aparecem
            if (r < 0.25) tipo = 'morcego';
            else if (r < 0.45) tipo = 'esqueleto';
            else if (r < 0.65) tipo = 'slime';
            else if (r < 0.8) tipo = 'fantasma';
            else tipo = 'orc';
        }
        if (this.dificuldade >= 9) {
            // Dificuldade 9-10: Caveiras com capuz
            if (r < 0.2) tipo = 'morcego';
            else if (r < 0.35) tipo = 'esqueleto';
            else if (r < 0.5) tipo = 'slime';
            else if (r < 0.65) tipo = 'fantasma';
            else if (r < 0.8) tipo = 'orc';
            else tipo = 'caveiraCapuz';
        }
        if (this.dificuldade >= 11) {
            // Dificuldade 11+: Distribuição equilibrada de todos
            var tipos = ['morcego', 'esqueleto', 'slime', 'fantasma', 'orc', 'caveiraCapuz'];
            tipo = tipos[Math.floor(Math.random() * tipos.length)];
        }
        if (this.dificuldade >= 13) {
            // Dificuldade 13+: Mais inimigos fortes
            var tiposFortes = ['esqueleto', 'slime', 'fantasma', 'orc', 'caveiraCapuz'];
            tipo = tiposFortes[Math.floor(Math.random() * tiposFortes.length)];
        }

        // Variedade: parte dos inimigos vira uma versão diferente (visual e ritmo próprios)
        var sorteio = Math.random();
        if (tipo === 'morcego' && this.dificuldade >= 2 && sorteio < 0.35) tipo = 'goblin';
        else if (tipo === 'esqueleto' && sorteio < 0.35) tipo = 'zumbi';
        else if (tipo === 'orc' && sorteio < 0.4) tipo = 'mascarado';
        else if (tipo === 'caveiraCapuz' && sorteio < 0.4) tipo = 'chort';

        // Especiais: pulador (a partir de ~4 min) e arqueiro (a partir de ~2 min)
        var s3 = Math.random();
        if (this.dificuldade >= 6 && s3 < 0.08) tipo = 'pulador';
        else if (this.dificuldade >= 3 && s3 < 0.14) tipo = 'arqueiro';

        var inimigo = new Inimigo(x, y, tipo);
        this._aplicarEscalonamentoDificuldade(inimigo);
        if (this.maldicao) { // Maldição: mais vida e mais velocidade
            inimigo.vida = Math.floor(inimigo.vida * (1 + 0.1 * this.maldicao));
            inimigo.vidaMax = inimigo.vida;
            inimigo.velocidade = Math.floor(inimigo.velocidade * (1 + 0.1 * this.maldicao));
        }
        this.inimigos.push(inimigo);
    };

    GerenciadorInimigos.prototype._aplicarEscalonamentoDificuldade = function(inimigo, multTempo) {
        var multVida = (1 + (this.dificuldade - 1) * 0.15) * (1 + 0.20 * Math.min(1, (this.tempoDecorrido || 0) / 480)); // até +20% de vida aos 8 min
        var multDano = (1 + (this.dificuldade - 1) * 0.18) * (1 + (this.dificuldade >= 2 ? 0.45 : 0.30) * Math.min(1, (this.tempoDecorrido || 0) / 480)); // dano cresce aos poucos: +30% (Difícil) / +45% (Pesadelo) aos 8 min
        var multVel = 1 + (this.dificuldade - 1) * 0.035;
        // Depois do nível 15 (10 min 30 s) a dificuldade continua subindo aos poucos, para a partida nunca "zerar":
        // a cada 45 s: +5% de vida, +4% de dano e +1% de velocidade (velocidade com teto de +25%)
        var extra = Math.max(0, ((this.tempoDecorrido || 0) - 630) / 45);
        if (extra > 0) {
            multVida *= 1 + 0.05 * extra;
            multDano *= 1 + 0.04 * extra;
            multVel *= Math.min(1.25, 1 + 0.01 * extra);
        }
        var multXp = 1 + (this.dificuldade - 1) * 0.1;
        var multOuro = 1 + (this.dificuldade - 1) * 0.08;

        // Aplicar multiplicador de tempo (Etapa 12) se fornecido
        if (multTempo && multTempo > 1) {
            multVida *= multTempo;
        }

        inimigo.vida = Math.floor(inimigo.vida * multVida);
        inimigo.vidaMax = inimigo.vida;
        inimigo.dano = Math.floor(inimigo.dano * multDano);
        inimigo.velocidade = Math.floor(inimigo.velocidade * multVel);
        inimigo.xp = Math.floor(inimigo.xp * multXp);
        inimigo.ouro = Math.floor(inimigo.ouro * multOuro);

        if (inimigo.ehChefe) {
            inimigo.vida = Math.floor(inimigo.vida * 1.5);
            inimigo.vidaMax = inimigo.vida;
            inimigo.dano = Math.floor(inimigo.dano * 1.3);
        }
    };

    GerenciadorInimigos.prototype._spawnarChefe = function(jogador, chefeIndex) {
        var ponto = pontoForaDaTela(jogador, 120);
        var x = ponto.x, y = ponto.y;

        // Cada vaga de chefe sorteia entre o clássico e um novo (3 min, 6 min e 9 min)
        var opcoesChefe = [['chefe1', 'chefe4'], ['chefe2', 'chefe5'], ['chefe3', 'chefe6']];
        var par = opcoesChefe[chefeIndex % opcoesChefe.length];
        var tipo = par[Math.floor(Math.random() * par.length)];

        var chefe = new Inimigo(x, y, tipo);
        // Vida escala com tempo e chefes anteriores mortos
        var multTempo = 1 + this.tempoDecorrido / 600;
        var multChefes = 1 + this.chefesSpawnados * 0.3;
        chefe.vida = Math.floor(chefe.vida * multTempo * multChefes);
        chefe.vidaMax = chefe.vida;
        chefe.tipo = tipo;
        chefe.ehChefe = true;
        chefe.nomeChefe = this._getNomeChefe(tipo);

        this.inimigos.push(chefe);

        // Som único por chefe
        if (this.som) {
            switch (tipo) {
                case 'chefe1': this.som.chefeSpawnGolem(); break;
                case 'chefe2': this.som.chefeSpawnLich(); break;
                case 'chefe3': this.som.chefeSpawnDragao(); break;
                default: this.som.chefeSpawn();
            }
        }
        if (this.mundo && this.mundo.adicionarParticula) {
            this.mundo.adicionarParticula(chefe.x, chefe.y - 60, 'xp', '⚠ ' + chefe.nomeChefe + ' ⚠');
        }

        // Callback para notificar spawn de chefe (para conquistas)
        if (this.callbacks && this.callbacks.chefeSpawnou) {
            this.callbacks.chefeSpawnou(chefe);
        }
    };

    GerenciadorInimigos.prototype._getNomeChefe = function(tipo) {
        switch (tipo) {
            case 'chefe1': return 'Gólem de Pedra';
            case 'chefe2': return 'Lich Sombrio';
            case 'chefe3': return 'Dragão Ancião';
            case 'chefe4': return 'Rainha das Teias';
            case 'chefe5': return 'Mago dos Espelhos';
            case 'chefe6': return 'Devorador de Sombras';
            default: return 'Chefe';
        }
    };

    GerenciadorInimigos.prototype._atualizarInimigos = function(dt, jogador) {
        // velocidade máxima dos inimigos comuns: fração da velocidade do herói (mínimo de referência 170 px/s)
        this._limiteVel = Math.max((jogador.velocidade || 220) * (jogador.velocidadeMult || 1), 170) * (this.fracVel || 0.9);
        // (a grade espacial é reconstruída uma vez só por quadro, em _evitarSobreposicao, depois de todos se moverem)
        for (var i = 0; i < this.inimigos.length; i++) {
            var inimigo = this.inimigos[i];
            if (!inimigo.ativo) continue;

            // Passar projeteisChefe e callbacks para chefes poderem atirar
            inimigo.limiteVel = this._limiteVel;
            inimigo.atualizar(dt, jogador, this.larguraMundo, this.alturaMundo, this.projeteisChefe, this.callbacks);

            // Veneno: dano ao longo do tempo (aplicado a cada 0,5 s)
            if (inimigo.venenoAte && inimigo._relogio < inimigo.venenoAte) {
                inimigo._venenoTick = (inimigo._venenoTick || 0) + dt;
                if (inimigo._venenoTick >= 0.5) {
                    inimigo._venenoTick = 0;
                    if (inimigo.receberDano(inimigo.venenoDps * 0.5) && this.callbacks && this.callbacks.aoMatarInimigo) {
                        this.callbacks.aoMatarInimigo(inimigo, this.som);
                    }
                    if (!inimigo.ativo) continue;
                }
            }

            // Dano de contato: cada inimigo encostado bate por conta própria (a cada 0,8 s dele); o herói só
            // fica invencível 0,2 s depois de cada golpe, então uma multidão machuca de verdade.
            if (inimigo.colidirJogador(jogador) && (inimigo._contatoAte || 0) <= inimigo._relogio && jogador.invencivelAte <= 0) {
                var vidaAntes = jogador.vida;
                var rampa = Math.min(1, 0.4 + this.tempoDecorrido / 180); // começo da partida mais leve: cheio só aos ~2 min
                var morto = jogador.receberDano(Math.max(1, Math.round(inimigo.dano * rampa)), this.mundo, true);
                if (jogador.vida < vidaAntes || morto) {
                    inimigo._contatoAte = inimigo._relogio + 1.0;
                    if (this.som) this.som.dano();
                    if (this.callbacks && this.callbacks.aoColidirJogador) {
                        this.callbacks.aoColidirJogador(inimigo);
                    }
                    inimigo.empurrarParaFora(jogador);
                    if (morto && this.callbacks && this.callbacks.gameOver) {
                        this.callbacks.gameOver();
                    }
                }
            }
        }
    };

    GerenciadorInimigos.prototype._atualizarProjeteisChefe = function(dt) {
        for (var i = this.projeteisChefe.length - 1; i >= 0; i--) {
            var p = this.projeteisChefe[i];
            p.atualizar(dt);
            if (p.morto) {
                this.projeteisChefe.splice(i, 1);
            }
        }
    };

    GerenciadorInimigos.prototype._evitarSobreposicao = function() {
        // Usar grade espacial para separação eficiente (Etapa 11)
        // Chefes não são empurrados
        this.spatialHash.separarInimigos(this.inimigos, 0.4);
    };

    GerenciadorInimigos.prototype._limparMortos = function() {
        this.inimigos = this.inimigos.filter(function(i) { return i.ativo; });
    };

    // Callback para chefes criarem projéteis
    GerenciadorInimigos.prototype.adicionarProjetilChefe = function(projetil) {
        // Limite de projéteis de chefes
        if (this.projeteisChefe.length < 200) {
            this.projeteisChefe.push(projetil);
        }
    };

    // Callback para chefes invocarem inimigos
    GerenciadorInimigos.prototype.invocarInimigos = function(x, y, tipo, qtd) {
        for (var i = 0; i < qtd; i++) {
            var ang = Math.random() * Math.PI * 2;
            var dist = 40 + Math.random() * 60;
            var inv = new Inimigo(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, tipo);
            this._aplicarEscalonamentoDificuldade(inv);
            inv.vida = Math.floor(inv.vida * 0.5); // Invocados são mais fracos
            inv.vidaMax = inv.vida;
            this.inimigos.push(inv);
        }
    };

    GerenciadorInimigos.prototype.verificarColisaoProjetil = function(projetil, som, callbacks) {
        // Proteção: projetil precisa ter posição válida
        if (!projetil || !isFinite(projetil.x) || !isFinite(projetil.y)) {
            return false;
        }

        // Usar grade espacial para obter apenas inimigos próximos (Etapa 11)
        var raioBusca = projetil.raio + 50; // Margem extra
        var candidatos = this.spatialHash.obterProximos(projetil.x, projetil.y, raioBusca);

        for (var i = 0; i < candidatos.length; i++) {
            var inimigo = candidatos[i];
            if (!inimigo.ativo) continue;

            // Proteção: inimigo precisa ter posição válida
            if (!isFinite(inimigo.x) || !isFinite(inimigo.y)) {
                continue;
            }

            var dx = inimigo.x - projetil.x;
            var dy = inimigo.y - projetil.y;
            var dist = Math.hypot(dx, dy);

            if (dist < inimigo.raio + projetil.raio) {
                var dano = projetil.dano;
                var critico = projetil.critico;
                var morto = inimigo.receberDano(dano, projetil.x - Math.cos(projetil.angulo || 0), projetil.y - Math.sin(projetil.angulo || 0));

                if (callbacks && callbacks.aoDanificarInimigo) {
                    callbacks.aoDanificarInimigo(inimigo, dano, critico);
                }

                if (morto) {
                    if (callbacks && callbacks.aoMatarInimigo) {
                        callbacks.aoMatarInimigo(inimigo, som);
                    }
                    if (inimigo.ehChefe && this.mundo && this.mundo.adicionarParticula) {
                        this.mundo.adicionarParticula(inimigo.x, inimigo.y - 40, 'ouro', 'CHEFE DERROTADO!');
                        this.mundo.screenShake(20, 0.8);
                    }
                } else if (som) {
                    som.dano();
                }

                if (projetil.lento || projetil.explode || projetil.cadeia || projetil.veneno) {
                    this._efeitosAoAcertar(projetil, inimigo, dano, som, callbacks);
                }

                if (projetil.perfurante) {
                    projetil.atingidos = projetil.atingidos || 0;
                    projetil.atingidos++;
                    if (projetil.atingidos >= projetil.maxAtingidos) {
                        projetil.morto = true;
                    }
                } else {
                    projetil.morto = true;
                }
                return true;
            }
        }
        return false;
    };

    // Efeitos especiais das armas: lentidão, veneno, explosão em área e corrente de raios
    GerenciadorInimigos.prototype._efeitosAoAcertar = function(p, alvo, dano, som, callbacks) {
        var self = this;
        var matar = function(e) {
            if (callbacks && callbacks.aoMatarInimigo) callbacks.aoMatarInimigo(e, som);
        };
        var aplicarStatus = function(e) {
            if (p.lento) e.lentoAte = (e._relogio || 0) + p.lento;
            if (p.veneno) {
                var dps = dano * p.veneno; // dano por segundo
                if (!e.venenoDps || dps > e.venenoDps || !(e.venenoAte > (e._relogio || 0))) e.venenoDps = dps;
                e.venenoAte = (e._relogio || 0) + 3;
            }
        };
        aplicarStatus(alvo);

        if (p.explode && this.mundo && this.mundo.adicionarEfeito) {
            this.mundo.adicionarEfeito({ tipo: 'anel', x: p.x, y: p.y, r: p.explode, cor: p.corEfeito || '#ffaa33' });
        }
        if (p.explode) {
            var r = p.explode;
            var cand = this.spatialHash.obterProximos(p.x, p.y, r + 50);
            for (var i = 0; i < cand.length; i++) {
                var e = cand[i];
                if (e === alvo || !e.ativo) continue;
                if (Math.hypot(e.x - p.x, e.y - p.y) < r + e.raio) {
                    aplicarStatus(e);
                    if (e.receberDano(dano * 0.5)) matar(e);
                }
            }
        }

        if (p.cadeia) {
            var atual = alvo;
            var usados = new Set([alvo]);
            for (var s = 0; s < p.cadeia; s++) {
                var vizinhos = this.spatialHash.obterProximos(atual.x, atual.y, 220);
                var melhor = null, menor = 220;
                for (var k = 0; k < vizinhos.length; k++) {
                    var v = vizinhos[k];
                    if (!v.ativo || usados.has(v)) continue;
                    var d = Math.hypot(v.x - atual.x, v.y - atual.y);
                    if (d < menor) { menor = d; melhor = v; }
                }
                if (!melhor) break;
                usados.add(melhor);
                if (this.mundo && this.mundo.adicionarEfeito) {
                    this.mundo.adicionarEfeito({ tipo: 'raio', x: atual.x, y: atual.y, x2: melhor.x, y2: melhor.y, cor: p.corEfeito || '#88ddff' });
                }
                aplicarStatus(melhor);
                if (melhor.receberDano(dano * 0.6)) matar(melhor);
                atual = melhor;
            }
        }
    };

    // Verificar colisão dos projéteis dos chefes com o jogador
    GerenciadorInimigos.prototype.verificarProjeteisChefeJogador = function(jogador, som, callbacks) {
        // Proteção: jogador precisa ter posição válida
        if (!jogador || !isFinite(jogador.x) || !isFinite(jogador.y)) {
            return;
        }

        for (var i = this.projeteisChefe.length - 1; i >= 0; i--) {
            var p = this.projeteisChefe[i];
            // Proteção: projetil precisa ter posição válida
            if (!p || !isFinite(p.x) || !isFinite(p.y)) {
                this.projeteisChefe.splice(i, 1);
                continue;
            }

            var dx = jogador.x - p.x;
            var dy = jogador.y - p.y;
            var dist = Math.hypot(dx, dy);

            if (dist < jogador.raio + p.raio) {
                var morto = jogador.receberDano(p.dano, this.mundo);
                if (som) som.dano();
                if (callbacks && callbacks.aoColidirJogador) {
                    callbacks.aoColidirJogador({ dano: p.dano, ehProjetil: true });
                }
                if (this.mundo && this.mundo.adicionarParticula) {
                    this.mundo.adicionarParticula(jogador.x, jogador.y - 10, 'dano', '-' + p.dano);
                }
                p.morto = true;
                if (morto && callbacks && callbacks.gameOver) {
                    callbacks.gameOver();
                }
            }
        }
    };

    GerenciadorInimigos.prototype.aplicarDanoArea = function(x, y, raio, dano, jogador) {
        // Proteção: parâmetros precisam ser válidos
        if (!isFinite(x) || !isFinite(y) || !isFinite(raio) || !isFinite(dano)) {
            return;
        }

        // Usar grade espacial para obter apenas inimigos próximos (Etapa 11)
        var candidatos = this.spatialHash.obterProximos(x, y, raio + 50);

        for (var i = 0; i < candidatos.length; i++) {
            var inimigo = candidatos[i];
            if (!inimigo.ativo) continue;

            // Proteção: inimigo precisa ter posição válida
            if (!isFinite(inimigo.x) || !isFinite(inimigo.y)) {
                continue;
            }

            var dx = inimigo.x - x;
            var dy = inimigo.y - y;
            var dist = Math.hypot(dx, dy);

            if (dist < raio + inimigo.raio) {
                var morto = inimigo.receberDano(dano);
                if (morto && this.callbacks && this.callbacks.aoMatarInimigo) {
                    this.callbacks.aoMatarInimigo(inimigo, this.som);
                }
            }
        }
    };

    GerenciadorInimigos.prototype.aplicarRaio = function(origem, dano, maxSaltos, jogador) {
        // Proteção: parâmetros precisam ser válidos
        if (!origem || !isFinite(origem.x) || !isFinite(origem.y) || !isFinite(dano)) {
            return [];
        }

        // Usar grade espacial para buscar inimigos próximos (Etapa 11)
        // Busca inicial com raio grande para pegar o primeiro alvo
        var alvos = this.spatialHash.obterProximos(origem.x, origem.y, 500);
        var atual = origem;
        var saltos = 0;
        var atingidos = [];
        var atingidosSet = new Set();

        while (saltos < maxSaltos && alvos.length > 0) {
            var maisPerto = null;
            var menorDist = Infinity;

            for (var k = 0; k < alvos.length; k++) {
                var inimigo = alvos[k];
                if (atingidosSet.has(inimigo)) continue;
                var dx = inimigo.x - atual.x;
                var dy = inimigo.y - atual.y;
                var dist = Math.hypot(dx, dy);
                if (dist < menorDist) {
                    menorDist = dist;
                    maisPerto = inimigo;
                }
            }

            if (!maisPerto) break;

            var morto = maisPerto.receberDano(dano);
            if (morto && this.callbacks && this.callbacks.aoMatarInimigo) {
                this.callbacks.aoMatarInimigo(maisPerto, this.som);
            }
            atingidosSet.add(maisPerto);
            atingidos.push(maisPerto);
            atual = maisPerto;
            saltos++;

            // Para o próximo salto, buscar inimigos perto do alvo atingido
            if (saltos < maxSaltos) {
                alvos = this.spatialHash.obterProximos(atual.x, atual.y, 400);
            }
        }

        return atingidos;
    };

    GerenciadorInimigos.prototype.desenhar = function(ctx, vista) {
        // Desenhar só os inimigos que aparecem na tela (vista = área visível do mundo, com margem)
        ctx.imageSmoothingEnabled = false;
        for (var i = 0; i < this.inimigos.length; i++) {
            var e = this.inimigos[i];
            if (vista && !e.ehChefe && (e.x < vista.x0 || e.x > vista.x1 || e.y < vista.y0 || e.y > vista.y1)) continue;
            e.desenhar(ctx);
        }
        // Desenhar projéteis dos chefes
        for (var i = 0; i < this.projeteisChefe.length; i++) {
            this.projeteisChefe[i].desenhar(ctx);
        }
    };

    return GerenciadorInimigos;
})();