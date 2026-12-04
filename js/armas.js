// Fator geral do dano das armas do herói (v27: 0,85 = -15%, para a partida não ficar fácil demais depois do nível 15)
var FATOR_DANO_ARMAS = 0.85;
// ============================================================
// ITENS PASSIVOS - Novos para Etapa 8
// ============================================================
var Passivo = (function() {
    function Passivo(jogador, id, config) {
        this.jogador = jogador;
        this.id = id;
        this.nome = config.nome;
        this.desc = config.desc;
        this.icone = config.icone || '⭐';
        this.cor = config.cor || '#ffd93d';
        this.tipo = config.tipo; // 'vidaMax', 'velocidade', 'velAtaque', 'dano', 'area', 'imaXP', 'sorte', 'regen'
        this.valorBase = config.valor || 0;
        this.valorPorNivel = config.valorPorNivel || 0;
        this.nivel = 1;
        this.maxNivel = config.maxNivel || 5;
        this.armaEvolucao = config.armaEvolucao || null; // ID da arma que este passivo faz evoluir
        this.ativo = true;
    }

    Passivo.prototype.aplicarEfeito = function() {
        var valorTotal = this.valorBase + (this.nivel - 1) * this.valorPorNivel;
        switch (this.tipo) {
            case 'vidaMax':
                this.jogador.vidaMax += valorTotal;
                this.jogador.vida += valorTotal;
                break;
            case 'velocidade':
                this.jogador.velocidadeMult += valorTotal;
                break;
            case 'velAtaque':
                this.jogador.velAtaqueMult += valorTotal;
                break;
            case 'dano':
                this.jogador.danoMult += valorTotal;
                break;
            case 'area':
                this.jogador.areaMult += valorTotal;
                break;
            case 'imaXP':
                this.jogador.raioAtracaoXP += valorTotal;
                this.jogador.raioAtracaoOuro += valorTotal * 1.25;
                break;
            case 'sorte':
                this.jogador.sorteMult += valorTotal;
                break;
            case 'regen':
                this.jogador.regenVida += valorTotal;
                break;
        }
    };

    Passivo.prototype.removerEfeito = function() {
        var valorTotal = this.valorBase + (this.nivel - 1) * this.valorPorNivel;
        switch (this.tipo) {
            case 'vidaMax':
                this.jogador.vidaMax -= valorTotal;
                this.jogador.vida = Math.min(this.jogador.vida, this.jogador.vidaMax);
                break;
            case 'velocidade':
                this.jogador.velocidadeMult -= valorTotal;
                break;
            case 'velAtaque':
                this.jogador.velAtaqueMult -= valorTotal;
                break;
            case 'dano':
                this.jogador.danoMult -= valorTotal;
                break;
            case 'area':
                this.jogador.areaMult -= valorTotal;
                break;
            case 'imaXP':
                this.jogador.raioAtracaoXP -= valorTotal;
                this.jogador.raioAtracaoOuro -= valorTotal * 1.25;
                break;
            case 'sorte':
                this.jogador.sorteMult -= valorTotal;
                break;
            case 'regen':
                this.jogador.regenVida -= valorTotal;
                break;
        }
    };

    Passivo.prototype.melhorar = function() {
        if (this.nivel < this.maxNivel) {
            this.removerEfeito();
            this.nivel++;
            this.aplicarEfeito();
        }
    };

    Passivo.prototype.getDescricaoNivel = function() {
        var valorAtual = this.valorBase + (this.nivel - 1) * this.valorPorNivel;
        var valorProx = this.valorBase + this.nivel * this.valorPorNivel;
        var labels = {
            'vidaMax': 'Vida Máx',
            'velocidade': 'Velocidade',
            'velAtaque': 'Vel. Ataque',
            'dano': 'Dano',
            'area': 'Área',
            'imaXP': 'Raio Atração',
            'sorte': 'Sorte',
            'regen': 'Regen/s'
        };
        var label = labels[this.tipo] || this.tipo;
        if (this.nivel >= this.maxNivel) {
            return label + ': +' + valorAtual + ' (MÁX)';
        }
        return label + ': +' + valorAtual + ' → +' + valorProx;
    };

    return Passivo;
})();

// Definições dos 8 itens passivos (cada um com 5 níveis)
var PASSIVOS_DISPONIVEIS = {
    coracaoFerro: {
        id: 'coracaoFerro',
        nome: 'Coração de Ferro',
        desc: 'Aumenta a vida máxima permanentemente',
        icone: 'coracao',
        cor: '#ff4444',
        tipo: 'vidaMax',
        valorBase: 30,
        valorPorNivel: 20,
        maxNivel: 5,
        armaEvolucao: 'basica' // Evolui Lâmina Arcana
    },
    botasLeves: {
        id: 'botasLeves',
        nome: 'Botas Leves',
        desc: 'Aumenta a velocidade de movimento',
        icone: 'bota',
        cor: '#88ccff',
        tipo: 'velocidade',
        valorBase: 0.10,
        valorPorNivel: 0.08,
        maxNivel: 5,
        armaEvolucao: 'vento' // Evolui Cortes de Vento
    },
    tomoAntigo: {
        id: 'tomoAntigo',
        nome: 'Tomo Antigo',
        desc: 'Reduz o tempo de recarga das armas',
        icone: 'livro',
        cor: '#aa88ff',
        tipo: 'velAtaque',
        valorBase: 0.12,
        valorPorNivel: 0.10,
        maxNivel: 5,
        armaEvolucao: 'raio' // Evolui Raio Congelante
    },
    anelPoder: {
        id: 'anelPoder',
        nome: 'Anel de Poder',
        desc: 'Aumenta o dano de todas as armas',
        icone: 'anel',
        cor: '#ffcc00',
        tipo: 'dano',
        valorBase: 0.15,
        valorPorNivel: 0.12,
        maxNivel: 5,
        armaEvolucao: 'trovao' // Evolui Martelo de Trovão
    },
    lenteCristal: {
        id: 'lenteCristal',
        nome: 'Lente de Cristal',
        desc: 'Aumenta a área de efeito das armas',
        icone: 'lupa',
        cor: '#00ffff',
        tipo: 'area',
        valorBase: 0.20,
        valorPorNivel: 0.15,
        maxNivel: 5,
        armaEvolucao: 'fogo' // Evolui Orbe de Fogo
    },
    imaAlma: {
        id: 'imaAlma',
        nome: 'Ímã de Alma',
        desc: 'Aumenta o raio de coleta de XP e ouro',
        icone: 'ima',
        cor: '#ff88ff',
        tipo: 'imaXP',
        valorBase: 40,
        valorPorNivel: 30,
        maxNivel: 5,
        armaEvolucao: 'sombras' // Evolui Lâminas Sombrias
    },
    trevoDourado: {
        id: 'trevoDourado',
        nome: 'Trevo Dourado',
        desc: 'Aumenta sorte: crítico, ouro e XP',
        icone: 'trevo',
        cor: '#88ff88',
        tipo: 'sorte',
        valorBase: 0.15,
        valorPorNivel: 0.10,
        maxNivel: 5,
        armaEvolucao: 'sagrado' // Evolui Luz Sagrada
    },
    amuletoVital: {
        id: 'amuletoVital',
        nome: 'Amuleto Vital',
        desc: 'Regenera vida por segundo',
        icone: 'coracaoVerde',
        cor: '#44ff44',
        tipo: 'regen',
        valorBase: 1.5,
        valorPorNivel: 1.0,
        maxNivel: 5,
        armaEvolucao: 'veneno' // Evolui Nuvem Venenosa
    }
};

// Armas - ataque automático no inimigo mais próximo + evolução
var Projetil = (function() {
    function Projetil(x, y, angulo, dano, velocidade, raio, tipo, perfurante, maxAtingidos, maxTempoVida) {
        this.x = x;
        this.y = y;
        this.angulo = angulo;
        this.dano = dano;
        this.velocidade = velocidade;
        this.raio = raio;
        this.tipo = tipo; // para sprite
        this.perfurante = perfurante || false;
        this.maxAtingidos = maxAtingidos || 1;
        this.atingidos = 0;
        this.morto = false;
        this.tempoVida = 0;
        this.maxTempoVida = maxTempoVida || 3;
        this.sprite = (tipo === 'onda') ? null : SpriteFactory.projetil(tipo, raio);
    }

    Projetil.prototype.atualizar = function(dt) {
        // Proteção contra dt inválido
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60;
        }

        // Proteção: posição não pode ser NaN
        if (!isFinite(this.x) || !isFinite(this.y)) {
            this.morto = true;
            return;
        }

        this.x += Math.cos(this.angulo) * this.velocidade * dt;
        this.y += Math.sin(this.angulo) * this.velocidade * dt;
        this.tempoVida += dt;
        // Rotação visual para projéteis estacionários (vórtice/tornado)
        if (this.estacionario && this.velocidade === 0) {
            this.angulo += dt * 8; // Gira rápido
        }
        if (this.tempoVida >= this.maxTempoVida) this.morto = true;

        // Proteção: posição não pode virar NaN após atualização
        if (!isFinite(this.x) || !isFinite(this.y)) {
            this.morto = true;
        }
    };

    Projetil.prototype.desenhar = function(ctx) {
        // Onda de choque: três arcos ")))" que se afastam, com brilho. Visível, mas não cobre a tela.
        if (this.tipo === 'onda') {
            var r = this.raio, cor = this.corEfeito || '#ffdd44', fase = Math.min(1, this.tempoVida / this.maxTempoVida);
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angulo);
            ctx.lineCap = 'round';
            for (var i = 0; i < 3; i++) {
                ctx.globalAlpha = (0.95 - i * 0.28) * (1 - fase * 0.5);
                ctx.strokeStyle = cor;
                ctx.lineWidth = Math.max(2, 6 - i * 1.5);
                ctx.shadowColor = cor;
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.arc(-r * 1.1 - i * r * 0.5, 0, r * (1.15 + i * 0.5), -0.85, 0.85);
                ctx.stroke();
            }
            ctx.shadowBlur = 0;
            ctx.globalAlpha = 0.9;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(-r * 1.1, 0, r * 1.15, -0.6, 0.6);
            ctx.stroke();
            ctx.restore();
            return;
        }
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angulo);
        ctx.imageSmoothingEnabled = false;

        if (this.sprite) {
            var escala = 1;
            var offsetX = -this.sprite.largura / 2 * escala;
            var offsetY = -this.sprite.altura / 2 * escala;
            this.sprite.desenhar(ctx, offsetX, offsetY, escala);
        } else {
            // Fallback
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(0, 0, this.raio, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    };

    return Projetil;
})();

var Arma = (function() {
    function Arma(jogador, id, config) {
        this.jogador = jogador;
        this.id = id; // identificador único
        // O nome fica na definição da arma (ARMAS_DISPONIVEIS), não no config
        this.nome = config.nome || (typeof ARMAS_DISPONIVEIS !== 'undefined' && ARMAS_DISPONIVEIS[id] && ARMAS_DISPONIVEIS[id].nome) || id;
        this.desc = config.desc;
        this.danoBase = config.dano;
        this.velocidadeBase = config.velocidade;
        this.raioBase = config.raio;
        this.intervaloBase = config.intervalo;
        this.projeteisBase = config.projeteis || 1;
        this.espalhamento = config.espalhamento || 0;
        this.perfurante = config.perfurante || false;
        this.maxAtingidos = config.maxAtingidos || 1;
        this.tipoProjetil = config.tipoProjetil || 'basico';
        this.cor = config.cor || '#ffd93d';
        this.tempoUltimoTiro = 0;
        this.ativo = true;
        this.nivel = 1;
        this.maxNivel = config.maxNivel || 5;
        this.evolucao = config.evolucao || null; // { nivel: 5, novaArma: 'id', nome: 'Nome Evoluído' }
        this.config = config; // Referência ao config original para maxTempoVida etc.
    }

    Arma.prototype.atualizar = function(dt, inimigos, som, callbacks) {
        if (!this.ativo) return;

        // Proteção contra dt inválido
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60;
        }

        // Armas de área (lâminas giratórias, aura) não atiram
        if (this.config && this.config.corte) { this._atualizarCorte(dt, inimigos, som, callbacks); return; }
        if (this.config && (this.config.orbita || this.config.aura)) {
            this._atualizarArea(dt, inimigos, som, callbacks);
            return;
        }

        this.tempoUltimoTiro += dt;

        var intervalo = this.intervaloBase / this.jogador.velAtaqueMult;
        // Proteção contra intervalo inválido
        if (!isFinite(intervalo) || intervalo <= 0) intervalo = 0.1;

        if (this.tempoUltimoTiro >= intervalo) {
            this.tempoUltimoTiro = 0;
            this.atirar(inimigos, som, callbacks);
        }
    };

    Arma.prototype.atirar = function(inimigos, som, callbacks) {
        var listaInimigos = inimigos.inimigos || inimigos;
        var alvo = null;
        var menorDist = Infinity;

        for (var i = 0; i < listaInimigos.length; i++) {
            var inimigo = listaInimigos[i];
            if (!inimigo.ativo) continue;
            var dx = inimigo.x - this.jogador.x;
            var dy = inimigo.y - this.jogador.y;
            var dist = dx * dx + dy * dy;
            if (dist < menorDist) {
                menorDist = dist;
                alvo = inimigo;
            }
        }

        if (!alvo) return;

        var anguloBase = Math.atan2(alvo.y - this.jogador.y, alvo.x - this.jogador.x);
        // Armas direcionais (flecha, vento, ondas de choque) miram para onde o joystick/teclas apontam (ou a última direção andada)
        if (this.config && this.config.mira === 'joystick' && (this.jogador.ultimaDirX || this.jogador.ultimaDirY)) {
            anguloBase = Math.atan2(this.jogador.ultimaDirY || 0, this.jogador.ultimaDirX || 0);
        }
        // Lâminas Sombrias: o bônus de projéteis da loja só vale a partir do nível 3 da arma (no início é um só)
        var extraProj = (this.config && this.config.extraProjDeNivel && this.nivel < this.config.extraProjDeNivel) ? 0 : this.jogador.projeteisExtra;
        var totalProj = this.projeteisBase + extraProj;
        var inicio = -(totalProj - 1) * this.espalhamento / 2;

        // Para armas estacionárias (velocidade 0, ex: Tornado), spawnar no alvo
        var spawnX = this.jogador.x;
        var spawnY = this.jogador.y;
        var ehEstacionaria = this.velocidadeBase === 0;
        if (ehEstacionaria) {
            spawnX = alvo.x;
            spawnY = alvo.y;
        }

        for (var i = 0; i < totalProj; i++) {
            var angulo = anguloBase + inicio + i * this.espalhamento;
            var dano = this.danoBase * this.jogador.danoMult * FATOR_DANO_ARMAS;
            // Chance de crítico baseada na sorte
            var critico = Math.random() < 0.05 * this.jogador.sorteMult;
            if (critico) dano *= 2;

            var maxTempoVida = this.config && this.config.maxTempoVida ? this.config.maxTempoVida : undefined;
            // tamanho máximo do projétil (bônus de área empilhado não pode cobrir a tela inteira)
            var raioProj = Math.min(this.raioBase * this.jogador.areaMult, (this.config && this.config.uniao) ? 240 : 120);
            if (this.tipoProjetil === 'onda') raioProj = Math.min(raioProj, (this.config && this.config.uniao) ? 80 : 56); // ondas nunca cobrem a tela
            var proj = new Projetil(
                spawnX,
                spawnY,
                angulo,
                dano,
                this.velocidadeBase,
                raioProj,
                this.tipoProjetil,
                this.perfurante || this.jogador.penetracao > 0, // Perfuração geral faz qualquer projétil atravessar
                this.maxAtingidos + this.jogador.penetracao,
                maxTempoVida
            );
            proj.critico = critico;
            proj.estacionario = ehEstacionaria;
            // Efeitos especiais (definidos em EFEITOS_ARMAS)
            var cfg = this.config || {};
            if (cfg.explode) proj.explode = Math.min(cfg.explode * this.jogador.areaMult, 200);
            if (cfg.lento) proj.lento = cfg.lento;
            if (cfg.cadeia) proj.cadeia = cfg.cadeia;
            if (cfg.veneno) proj.veneno = cfg.veneno;
            if (cfg.perseguir) proj.perseguir = cfg.perseguir;
            proj.corEfeito = this.cor;
            if (callbacks && callbacks.aoCriarProjetil) {
                callbacks.aoCriarProjetil(proj);
            }
        }

        if (som) som.tiro();
    };

    Arma.prototype.melhorar = function(tipo, valor) {
        switch (tipo) {
            case 'dano': this.danoBase += valor; break;
            case 'velocidade': this.velocidadeBase += valor; break;
            case 'raio': this.raioBase += valor; break;
            case 'intervalo': this.intervaloBase = Math.max(0.08, this.intervaloBase * (1 - valor)); break; // valor = fração (0.13 = -13%)
            case 'projeteis': this.projeteisBase += valor; break;
            case 'penetracao': this.maxAtingidos += valor; break;
        }
        this.nivel++;
    };

    Arma.prototype.podeEvoluir = function() {
        return this.evolucao && this.nivel >= this.evolucao.nivel;
    };

    Arma.prototype.getEvolucao = function() {
        return this.evolucao;
    };

    return Arma;
})();

// ============================================================
// DEFINIÇÕES DE ARMAS COM EVOLUÇÃO (8+ armas base + evoluções)
// ============================================================
var ARMAS_DISPONIVEIS = {
    // 1. LÂMINA ARCANA → Espada Vórpal → Lâmina do Vazio
    basica: {
        nome: 'Lâmina Arcana',
        desc: 'Dispara lâminas mágicas no inimigo mais próximo',
        config: {
            dano: 15, velocidade: 500, raio: 6, intervalo: 0.55,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'basico', cor: '#00d9ff',
            maxNivel: 5,
            evolucao: { nivel: 5, novaArma: 'espadaVorpal', nome: 'Espada Vórpal' },
            passivoEvolucao: 'coracaoFerro' // Coração de Ferro
        }
    },
    espadaVorpal: {
        nome: 'Espada Vórpal',
        desc: 'Lâminas maiores, perfuram e causam sangramento',
        config: {
            dano: 30, velocidade: 550, raio: 9, intervalo: 0.65,
            projeteis: 2, espalhamento: 0.1, tipoProjetil: 'basico', cor: '#44ffff',
            perfurante: true, maxAtingidos: 3, maxNivel: 7,
            evolucao: { nivel: 7, novaArma: 'laminaVazio', nome: 'Lâmina do Vazio' }
        }
    },
    laminaVazio: {
        nome: 'Lâmina do Vazio',
        desc: 'Cortes dimensionais que ignoram defesa e buscam alvos',
        config: {
            dano: 68, velocidade: 650, raio: 12, intervalo: 0.7,
            projeteis: 3, espalhamento: 0.15, tipoProjetil: 'sombras', cor: '#8844ff',
            perfurante: true, maxAtingidos: 6, maxNivel: 10
        }
    },

    // 2. ORBE DE FOGO → Meteoro → Supernova
    fogo: {
        nome: 'Orbe de Fogo',
        desc: 'Bolas de fogo que perfuram inimigos',
        config: {
            dano: 30, velocidade: 350, raio: 12, intervalo: 1.2,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'fogo', cor: '#ff6600',
            perfurante: true, maxAtingidos: 3, maxNivel: 5,
            evolucao: { nivel: 5, novaArma: 'meteoro', nome: 'Meteoro' },
            passivoEvolucao: 'lenteCristal' // Lente de Cristal
        }
    },
    meteoro: {
        nome: 'Meteoro',
        desc: 'Projéteis explosivos que causam dano em área',
        config: {
            dano: 60, velocidade: 280, raio: 18, intervalo: 1.5,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'fogo', cor: '#ff8800',
            perfurante: false, maxAtingidos: 1, maxNivel: 7,
            evolucao: { nivel: 7, novaArma: 'supernova', nome: 'Supernova' }
        }
    },
    supernova: {
        nome: 'Supernova',
        desc: 'Explosão solar massiva, dano em área enorme',
        config: {
            dano: 140, velocidade: 200, raio: 35, intervalo: 2.5,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'trovão', cor: '#ffff00',
            perfurante: false, maxAtingidos: 1, maxNivel: 10
        }
    },

    // 3. RAIO CONGELANTE → Cadeia de Raios → Tempestade
    raio: {
        nome: 'Raio Congelante',
        desc: 'Rajadas rápidas em leque que encadeiam',
        config: {
            dano: 10, velocidade: 650, raio: 5, intervalo: 0.3,
            projeteis: 3, espalhamento: 0.25, tipoProjetil: 'raio', cor: '#44aaff',
            maxNivel: 5,
            evolucao: { nivel: 5, novaArma: 'cadeiaRaio', nome: 'Cadeia de Raios' },
            passivoEvolucao: 'tomoAntigo' // Tomo Antigo
        }
    },
    cadeiaRaio: {
        nome: 'Cadeia de Raios',
        desc: 'Raios que saltam entre até 5 inimigos',
        config: {
            dano: 22, velocidade: 750, raio: 6, intervalo: 0.35,
            projeteis: 6, espalhamento: 0.2, tipoProjetil: 'raio', cor: '#88ddff',
            maxNivel: 7,
            evolucao: { nivel: 7, novaArma: 'tempestade', nome: 'Tempestade' }
        }
    },
    tempestade: {
        nome: 'Tempestade',
        desc: 'Chuva de raios em área ampla, salta 8 vezes',
        config: {
            dano: 38, velocidade: 850, raio: 7, intervalo: 0.4,
            projeteis: 10, espalhamento: 0.3, tipoProjetil: 'raio', cor: '#aaffff',
            maxNivel: 10
        }
    },

    // 4. NUVEM VENENOSA → Praga → Apocalipse Verde
    veneno: {
        nome: 'Nuvem Venenosa',
        desc: 'Projéteis lentos que causam dano em área e envenenam',
        config: {
            dano: 25, velocidade: 180, raio: 18, intervalo: 1.6,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'veneno', cor: '#66ff66',
            maxNivel: 5,
            evolucao: { nivel: 5, novaArma: 'praga', nome: 'Praga' },
            passivoEvolucao: 'amuletoVital' // Amuleto Vital
        }
    },
    praga: {
        nome: 'Praga',
        desc: 'Nuvens tóxicas maiores, dano contínuo em área',
        config: {
            dano: 45, velocidade: 140, raio: 25, intervalo: 1.8,
            projeteis: 2, espalhamento: 0.3, tipoProjetil: 'veneno', cor: '#44cc44',
            maxNivel: 7,
            evolucao: { nivel: 7, novaArma: 'apocalipseVerde', nome: 'Apocalipse Verde' }
        }
    },
    apocalipseVerde: {
        nome: 'Apocalipse Verde',
        desc: 'Nuvem mortal que cobre a tela, mata tudo ao redor',
        config: {
            dano: 80, velocidade: 100, raio: 45, intervalo: 2.5,
            projeteis: 3, espalhamento: 0.5, tipoProjetil: 'veneno', cor: '#22aa22',
            maxNivel: 10
        }
    },

    // 5. LUZ SAGRADA → Júbilo → Ascensão
    sagrado: {
        nome: 'Luz Sagrada',
        desc: 'Dispara projéteis sagrados em todas as direções',
        config: {
            dano: 12, velocidade: 450, raio: 7, intervalo: 0.85,
            projeteis: 8, espalhamento: 0, tipoProjetil: 'sagrado', cor: '#fff888',
            maxNivel: 5,
            evolucao: { nivel: 5, novaArma: 'jubilo', nome: 'Júbilo' },
            passivoEvolucao: 'trevoDourado' // Trevo Dourado
        }
    },
    jubilo: {
        nome: 'Júbilo',
        desc: 'Onda de cura e dano, projéteis teleguiados',
        config: {
            dano: 38, velocidade: 400, raio: 8, intervalo: 1.1,
            projeteis: 6, espalhamento: 0, tipoProjetil: 'sagrado', cor: '#ffffaa',
            maxNivel: 7,
            evolucao: { nivel: 7, novaArma: 'ascensao', nome: 'Ascensão' }
        }
    },
    ascensao: {
        nome: 'Ascensão',
        desc: 'Feixes divinos que perfuram tudo e curam o jogador',
        config: {
            dano: 85, velocidade: 550, raio: 12, intervalo: 1.3,
            projeteis: 9, espalhamento: 0, tipoProjetil: 'sagrado', cor: '#ffffdd',
            perfurante: true, maxAtingidos: 10, maxNivel: 10
        }
    },

    // 6. LÂMINAS SOMBRIAS → Sombras Vivas → Abismo
    sombras: {
        nome: 'Lâminas Sombrias',
        desc: 'Tiro rápido, alta penetração, busca alvos',
        config: {
            dano: 16, velocidade: 400, raio: 5, intervalo: 0.45,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'sombras', cor: '#aa44ff',
            perfurante: true, maxAtingidos: 3, maxNivel: 5, extraProjDeNivel: 3,
            evolucao: { nivel: 5, novaArma: 'sombrasVivas', nome: 'Sombras Vivas' },
            passivoEvolucao: 'imaAlma' // Ímã de Alma
        }
    },
    sombrasVivas: {
        nome: 'Sombras Vivas',
        desc: 'Lâminas que perseguem inimigos independentemente',
        config: {
            dano: 30, velocidade: 430, raio: 6, intervalo: 0.5,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'sombras', cor: '#cc66ff',
            perfurante: true, maxAtingidos: 4, maxNivel: 7,
            evolucao: { nivel: 7, novaArma: 'abismo', nome: 'Abismo' }
        }
    },
    abismo: {
        nome: 'Abismo',
        desc: 'Enxame de sombras que devora tudo no caminho',
        config: {
            dano: 62, velocidade: 460, raio: 7, intervalo: 0.6,
            projeteis: 2, espalhamento: 0.15, tipoProjetil: 'sombras', cor: '#8800cc',
            perfurante: true, maxAtingidos: 7, maxNivel: 10
        }
    },

    // 7. MARTELO DE TROVÃO → Sísmico → Cataclismo
    trovao: {
        nome: 'Martelo de Trovão',
        desc: 'Projétil lento, dano massivo em área circular',
        config: {
            dano: 90, velocidade: 260, raio: 26, intervalo: 2.0,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'onda', cor: '#ffee55',
            perfurante: true, maxAtingidos: 4, maxTempoVida: 1.6,
            maxNivel: 5,
            evolucao: { nivel: 5, novaArma: 'sismico', nome: 'Impacto Sísmico' },
            passivoEvolucao: 'anelPoder' // Anel de Poder
        }
    },
    sismico: {
        nome: 'Impacto Sísmico',
        desc: 'Onda de choque que atordoa e danifica em linha',
        config: {
            dano: 130, velocidade: 270, raio: 34, intervalo: 2.2,
            projeteis: 2, espalhamento: 0.35, tipoProjetil: 'onda', cor: '#ffdd00',
            perfurante: true, maxAtingidos: 6, maxTempoVida: 1.7,
            maxNivel: 7,
            evolucao: { nivel: 7, novaArma: 'cataclismo', nome: 'Cataclismo' }
        }
    },
    cataclismo: {
        nome: 'Cataclismo',
        desc: 'Explosão mundial, dano em toda a tela',
        config: {
            dano: 240, velocidade: 280, raio: 44, intervalo: 2.6,
            projeteis: 3, espalhamento: 0.45, tipoProjetil: 'onda', cor: '#ffaa00',
            perfurante: true, maxAtingidos: 8, maxTempoVida: 1.8,
            maxNivel: 10
        }
    },

    // 8. CORTES DE VENTO → Furacão → Tornado
    vento: {
        nome: 'Cortes de Vento',
        desc: 'Múltiplos projéteis em leque largo, alta velocidade',
        config: {
            dano: 12, velocidade: 500, raio: 6, intervalo: 0.45,
            projeteis: 4, espalhamento: 0.5, tipoProjetil: 'vento', cor: '#aaffff',
            maxNivel: 5,
            evolucao: { nivel: 5, novaArma: 'furacao', nome: 'Furacão' },
            passivoEvolucao: 'botasLeves' // Botas Leves
        }
    },
    furacao: {
        nome: 'Furacão',
        desc: 'Ventania contínua que empurra e dilacera inimigos',
        config: {
            dano: 22, velocidade: 550, raio: 8, intervalo: 0.5,
            projeteis: 6, espalhamento: 0.55, tipoProjetil: 'vento', cor: '#88ffff',
            maxNivel: 7,
            evolucao: { nivel: 7, novaArma: 'tornado', nome: 'Tornado' }
        }
    },
    tornado: {
        nome: 'Tornado',
        desc: 'Vórtice estacionário que suga e destrói tudo',
        config: {
            dano: 45, velocidade: 0, raio: 40, intervalo: 3.5,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'vento', cor: '#66ffff',
            maxNivel: 10, maxTempoVida: 5.0
        }
    },

    // 9. ARCO SILVESTRE (arma inicial da Lira) → Arco Longo → Chuva de Flechas
    flecha: {
        nome: 'Arco Silvestre',
        desc: 'Flecha rápida que atravessa até 2 inimigos',
        config: {
            dano: 22, velocidade: 720, raio: 6, intervalo: 0.5,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'flecha', cor: '#d8dde8',
            perfurante: true, maxAtingidos: 2, maxNivel: 5,
            evolucao: { nivel: 5, novaArma: 'arcoLongo', nome: 'Arco Longo' }
        }
    },
    arcoLongo: {
        nome: 'Arco Longo',
        desc: 'Duas flechas potentes que atravessam 4 inimigos',
        config: {
            dano: 40, velocidade: 800, raio: 7, intervalo: 0.55,
            projeteis: 2, espalhamento: 0.06, tipoProjetil: 'flechaLonga', cor: '#96e6ff',
            perfurante: true, maxAtingidos: 4, maxNivel: 7,
            evolucao: { nivel: 7, novaArma: 'chuvaFlechas', nome: 'Chuva de Flechas' }
        }
    },
    chuvaFlechas: {
        nome: 'Chuva de Flechas',
        desc: 'Leque de flechas flamejantes que atravessam tudo',
        config: {
            dano: 55, velocidade: 850, raio: 7, intervalo: 0.6,
            projeteis: 7, espalhamento: 0.45, tipoProjetil: 'flechaChuva', cor: '#ffaa3c',
            perfurante: true, maxAtingidos: 6, maxNivel: 10
        }
    },

    // ============================================================
    // EVOLUÇÕES DE UNIÃO (Arma Nv.Máx + Passivo = Evolução Dourada)
    // ============================================================
    // 1. Lâmina Arcana (Nv.5) + Coração de Ferro → Lâmina do Vazio (União)
    laminaVazioUniao: {
        nome: 'Lâmina do Vazio ∞',
        desc: 'CORTES DIMENSIONAIS: Projéteis teleguiados que perfuram tudo, buscam alvos e explodem em área',
        config: {
            dano: 110, velocidade: 750, raio: 16, intervalo: 0.5,
            projeteis: 6, espalhamento: 0.2, tipoProjetil: 'sombras', cor: '#aa00ff',
            perfurante: true, maxAtingidos: 10, maxNivel: 1,
            uniao: true, armaBase: 'basica', passivoRequerido: 'coracaoFerro'
        }
    },
    // 2. Orbe de Fogo (Nv.5) + Lente de Cristal → Supernova (União)
    supernovaUniao: {
        nome: 'Supernova ∞',
        desc: 'ESTRELA CADENTE: Chuva de meteoros gigantes que cobrem a tela, cada um explode em área massiva',
        config: {
            dano: 250, velocidade: 220, raio: 50, intervalo: 2.0,
            projeteis: 4, espalhamento: 0.9, tipoProjetil: 'fogo', cor: '#ffaa00',
            perfurante: false, maxAtingidos: 1, maxNivel: 1,
            uniao: true, armaBase: 'fogo', passivoRequerido: 'lenteCristal'
        }
    },
    // 3. Raio Congelante (Nv.5) + Tomo Antigo → Tempestade (União)
    tempestadeUniao: {
        nome: 'Tempestade ∞',
        desc: 'OLHO DA TEMPESTADE: Raios caem continuamente em área enorme, encadeiam 12 vezes, congelam inimigos',
        config: {
            dano: 48, velocidade: 950, raio: 10, intervalo: 0.4,
            projeteis: 10, espalhamento: 0.4, tipoProjetil: 'raio', cor: '#00ffff',
            maxNivel: 1,
            uniao: true, armaBase: 'raio', passivoRequerido: 'tomoAntigo'
        }
    },
    // 4. Nuvem Venenosa (Nv.5) + Amuleto Vital → Apocalipse Verde (União)
    apocalipseVerdeUniao: {
        nome: 'Apocalipse Verde ∞',
        desc: 'JARDIM DA MORTE: Nuvem tóxica global que segue o jogador, cura aliado, mata tudo ao redor',
        config: {
            dano: 140, velocidade: 120, raio: 70, intervalo: 1.6,
            projeteis: 1, espalhamento: 0, tipoProjetil: 'veneno', cor: '#00ff44',
            maxNivel: 1,
            uniao: true, armaBase: 'veneno', passivoRequerido: 'amuletoVital'
        }
    },
    // 5. Luz Sagrada (Nv.5) + Trevo Dourado → Ascensão (União)
    ascensaoUniao: {
        nome: 'Ascensão ∞',
        desc: 'LUZ DIVINA: Feixes sagrados que perfuram tudo, curam o jogador, dão crítico garantido e ouro',
        config: {
            dano: 150, velocidade: 650, raio: 16, intervalo: 0.8,
            projeteis: 12, espalhamento: 0, tipoProjetil: 'sagrado', cor: '#ffff44',
            perfurante: true, maxAtingidos: 15, maxNivel: 1,
            uniao: true, armaBase: 'sagrado', passivoRequerido: 'trevoDourado'
        }
    },
    // 6. Lâminas Sombrias (Nv.5) + Ímã de Alma → Abismo (União)
    abismoUniao: {
        nome: 'Abismo ∞',
        desc: 'VÓRTICE NEGRO: Enxame de sombras que suga inimigos, rouba vida, explode ao matar',
        config: {
            dano: 95, velocidade: 500, raio: 12, intervalo: 0.55,
            projeteis: 3, espalhamento: 0.2, tipoProjetil: 'sombras', cor: '#cc00ff',
            perfurante: true, maxAtingidos: 10, maxNivel: 1,
            uniao: true, armaBase: 'sombras', passivoRequerido: 'imaAlma'
        }
    },
    // 7. Martelo de Trovão (Nv.5) + Anel de Poder → Cataclismo (União)
    cataclismoUniao: {
        nome: 'Cataclismo ∞',
        desc: 'FIM DO MUNDO: Explosão global instantânea, dano massivo em toda a tela, atordoa chefes',
        config: {
            dano: 450, velocidade: 300, raio: 58, intervalo: 3.0,
            projeteis: 5, espalhamento: 0.5, tipoProjetil: 'onda', cor: '#ff6600',
            perfurante: true, maxAtingidos: 12, maxTempoVida: 2.0,
            maxNivel: 1,
            uniao: true, armaBase: 'trovao', passivoRequerido: 'anelPoder'
        }
    },
    // 8. Cortes de Vento (Nv.5) + Botas Leves → Tornado (União)
    tornadoUniao: {
        nome: 'Tornado ∞',
        desc: 'FÚRIA DOS VENTOS: Múltiplos vórtices que seguem o jogador, sugam tudo, cortam em área enorme',
        config: {
            dano: 70, velocidade: 0, raio: 55, intervalo: 2.5,
            projeteis: 2, espalhamento: 0, tipoProjetil: 'vento', cor: '#44ffff',
            maxNivel: 1, maxTempoVida: 7.0,
            uniao: true, armaBase: 'vento', passivoRequerido: 'botasLeves'
        }
    }
};

// ============================================================
// EFEITOS ESPECIAIS E DESCRIÇÕES HONESTAS (o que a arma realmente faz)
//   perseguir: velocidade de giro (rad/s) | explode: raio da explosão (px) | lento: segundos de lentidão
//   cadeia: saltos para inimigos próximos | veneno: dano por segundo (fração do dano do tiro) por 3 s
// ============================================================
(function() {
    var EFEITOS = {
        laminaVazio:          { perseguir: 3 },
        laminaVazioUniao:     { perseguir: 4, explode: 60 },
        meteoro:              { explode: 60 },
        supernova:            { explode: 110 },
        supernovaUniao:       { explode: 150 },
        raio:                 { lento: 1.2 },
        cadeiaRaio:           { cadeia: 3, lento: 1.2 },
        tempestade:           { cadeia: 5, lento: 1.5 },
        tempestadeUniao:      { cadeia: 8, lento: 2 },
        veneno:               { veneno: 0.4, explode: 40 },
        praga:                { veneno: 0.5, explode: 55 },
        apocalipseVerde:      { veneno: 0.6, explode: 80, lento: 1 },
        apocalipseVerdeUniao: { veneno: 0.8, explode: 110, lento: 2 },
        jubilo:               { perseguir: 2.5 },
        sombras:              { perseguir: 2 },
        sombrasVivas:         { perseguir: 3 },
        abismo:               { perseguir: 3.5 },
        abismoUniao:          { perseguir: 4.5, explode: 50 },
        // família do trovão: ondas de choque em arco ")))" que atravessam os inimigos (explosões pequenas, nada de bola gigante)
        trovao:               { explode: 45 },
        sismico:              { explode: 55, lento: 1 },
        cataclismo:           { explode: 70, lento: 1.5 },
        cataclismoUniao:      { explode: 90, lento: 2 }
    };
    var DESCRICOES = {
        espadaVorpal:         'Duas lâminas maiores que atravessam até 3 inimigos',
        laminaVazio:          '3 lâminas sombrias que buscam alvos e atravessam até 6 inimigos',
        laminaVazioUniao:     'CORTES DIMENSIONAIS: 6 lâminas que buscam alvos, atravessam 10 inimigos e explodem em área',
        meteoro:              'Bola de fogo que explode em área ao acertar',
        supernova:            'Esfera solar que explode em área enorme',
        supernovaUniao:       'ESTRELA CADENTE: 4 meteoros gigantes em leque, cada um explode em área enorme',
        raio:                 'Rajadas em leque que deixam os inimigos lentos',
        cadeiaRaio:           'Raios que saltam para até 3 inimigos próximos e deixam todos lentos',
        tempestade:           '10 raios em leque, cada um salta para até 5 inimigos',
        tempestadeUniao:      'OLHO DA TEMPESTADE: 10 raios que saltam para até 8 inimigos e deixam todos lentos',
        veneno:               'Esfera tóxica que explode em área e envenena (dano por 3 s)',
        praga:                '2 esferas tóxicas maiores: área maior e veneno mais forte',
        apocalipseVerde:      '3 nuvens gigantes que envenenam e deixam os inimigos lentos',
        apocalipseVerdeUniao: 'JARDIM DA MORTE: nuvem tóxica enorme que envenena e deixa lentos todos na área',
        jubilo:               '6 projéteis sagrados que perseguem os inimigos',
        ascensao:             '9 feixes divinos que atravessam até 10 inimigos',
        ascensaoUniao:        'LUZ DIVINA: 12 feixes que atravessam até 15 inimigos',
        sombras:              'Lâmina lenta que persegue inimigos e atravessa até 3',
        sombrasVivas:         'Lâmina mais forte que persegue os inimigos e atravessa até 4',
        abismo:               '2 sombras que perseguem e atravessam até 7 inimigos',
        corteDuplo:           'Corta os dois lados de uma vez, com mais alcance',
        corteUniao:           'CEIFA CARMESIM: corta os dois lados num arco enorme e cura um pouco a cada golpe',
        abismoUniao:          'VÓRTICE NEGRO: 3 sombras que perseguem, atravessam 10 inimigos e explodem ao acertar',
        trovao:               'Onda de choque em arco que atravessa e abala os inimigos',
        sismico:              'Ondas de choque maiores que atravessam e deixam os inimigos lentos',
        cataclismo:           'Três ondas de choque em leque que atravessam e deixam os inimigos lentos',
        cataclismoUniao:      'FIM DO MUNDO: cinco ondas gigantes em leque que atravessam tudo e deixam os inimigos lentos',
        furacao:              '10 cortes de vento em leque largo',
        tornado:              'Vórtice parado no alvo que corta quem passa',
        tornadoUniao:         'FÚRIA DOS VENTOS: 3 vórtices parados no alvo, em área enorme'
    };
    for (var id in EFEITOS) {
        if (ARMAS_DISPONIVEIS[id]) for (var k in EFEITOS[id]) ARMAS_DISPONIVEIS[id].config[k] = EFEITOS[id][k];
    }
    for (var id2 in DESCRICOES) {
        if (ARMAS_DISPONIVEIS[id2]) ARMAS_DISPONIVEIS[id2].desc = DESCRICOES[id2];
    }
})();

// Armas direcionais: miram para onde o herói anda (quem foge atira para trás? não: atira para onde aponta o joystick).
// Valem as de flecha, vento e as ondas de choque do trovão (se o projétil tem velocidade).
(function() {
    for (var id in ARMAS_DISPONIVEIS) {
        var c = ARMAS_DISPONIVEIS[id].config;
        if (c && c.velocidade > 0 && /flecha|vento|onda/.test(c.tipoProjetil || '')) c.mira = 'joystick';
    }
})();

// Armas de área (não atiram): giram em volta do herói ou ficam como aura no chão. Inspiradas na Bíblia e no Alho do Vampire Survivors.
ARMAS_DISPONIVEIS.orbita = {
    nome: 'Lâminas Guardiãs',
    desc: 'Lâminas giram em volta de você e ferem quem encostar',
    config: { dano: 14, velocidade: 150, raio: 9, intervalo: 0.5, projeteis: 2, cor: '#7fd4ff', orbita: true, maxNivel: 6 }
};
ARMAS_DISPONIVEIS.aura = {
    nome: 'Aura Ardente',
    desc: 'Círculo de fogo em volta de você que queima os inimigos próximos',
    config: { dano: 9, velocidade: 0, raio: 75, intervalo: 0.6, projeteis: 1, cor: '#ff7a2a', aura: true, maxNivel: 6 }
};

// Corte Largo (arma inicial do Aldric): golpe de espada horizontal que atravessa todos os inimigos e alterna os lados.
// Com 2 ou mais "projéteis" ele corta os dois lados de uma vez. A união (Ceifa Carmesim) cura um pouco ao acertar.
ARMAS_DISPONIVEIS.corte = {
    nome: 'Corte Largo',
    desc: 'Golpe de espada horizontal que atravessa todos os inimigos, alternando os lados',
    config: {
        dano: 24, velocidade: 0, raio: 80, intervalo: 1.3, projeteis: 1, cor: '#dfefff', corte: true, maxNivel: 5,
        evolucao: { nivel: 5, novaArma: 'corteDuplo', nome: 'Golpe Duplo' },
        passivoEvolucao: 'coracaoFerro'
    }
};
ARMAS_DISPONIVEIS.corteDuplo = {
    nome: 'Golpe Duplo',
    desc: 'Corta os dois lados de uma vez, com mais alcance',
    config: { dano: 50, velocidade: 0, raio: 100, intervalo: 1.15, projeteis: 2, cor: '#bfe0ff', corte: true, maxNivel: 7 }
};
ARMAS_DISPONIVEIS.corteUniao = {
    nome: 'Ceifa Carmesim',
    desc: 'CEIFA CARMESIM: corta os dois lados num arco enorme e cura 3 de vida a cada golpe que acerta',
    config: {
        dano: 85, velocidade: 0, raio: 125, intervalo: 0.95, projeteis: 2, cor: '#ff5a6e', corte: true, cura: 3,
        maxNivel: 1, uniao: true, armaBase: 'corte', passivoRequerido: 'coracaoFerro'
    }
};

// Atualiza o Corte Largo: a cada 'intervalo' faz um golpe (lado da frente primeiro, depois alterna)
Arma.prototype._atualizarCorte = function(dt, inimigos, som, callbacks) {
    var j = this.jogador, cfg = this.config;
    this._golpes = (this._golpes || []).filter(function(g) { g.t -= dt; return g.t > 0; });
    this._curaT = Math.max(0, (this._curaT || 0) - dt);
    this.tempoUltimoTiro += dt;
    var intervalo = Math.max(0.3, this.intervaloBase / j.velAtaqueMult);
    if (this.tempoUltimoTiro < intervalo) return;
    this.tempoUltimoTiro = 0;
    var dois = this.projeteisBase >= 2 || j.projeteisExtra >= 2; // a 1ª melhoria de projétil da loja não dobra o golpe
    // direção: onde o joystick aponta; parado, usa a última direção (começa para a direita)
    var dx0 = j.ultimaDirX || 0, dy0 = j.ultimaDirY || 0;
    if (!dx0 && !dy0) { dx0 = 1; dy0 = 0; }
    var ang0 = Math.atan2(dy0, dx0);
    var angs = dois ? [ang0, ang0 + Math.PI] : [ang0];
    var R = Math.min(this.raioBase * (0.8 + 0.3 * j.areaMult), 230) * 0.9 + 30, meia = 0.95;
    var dano = this.danoBase * j.danoMult * FATOR_DANO_ARMAS, acertou = false, hash = inimigos.spatialHash;
    for (var s = 0; s < angs.length; s++) {
        var ang = angs[s];
        var g = { ang: ang, R: R, meia: meia, t: 0.2, tmax: 0.2, fagulhas: [], acertos: 0 };
        this._golpes.push(g);
        var cand = hash.obterProximos(j.x, j.y, R + 70);
        for (var k = 0; k < cand.length; k++) {
            var e = cand[k];
            if (!e.ativo) continue;
            var ex = e.x - j.x, ey = e.y - j.y, d = Math.sqrt(ex * ex + ey * ey);
            if (d > R + e.raio) continue;
            if (d > 36) {
                var da = Math.atan2(ey, ex) - ang;
                da = Math.atan2(Math.sin(da), Math.cos(da));
                if (Math.abs(da) > meia + e.raio / Math.max(d, 1)) continue;
            }
            acertou = true; g.acertos++;
            if (g.fagulhas.length < 10) g.fagulhas.push({ x: e.x, y: e.y, a: Math.random() * 6.28 });
            var morto = e.receberDano(dano);
            if (callbacks && callbacks.aoDanificarInimigo) callbacks.aoDanificarInimigo(e, dano, false);
            if (morto && callbacks && callbacks.aoMatarInimigo) callbacks.aoMatarInimigo(e, som);
        }
    }
    if (acertou && cfg.cura && this._curaT <= 0) { // cura limitada a uma vez por segundo
        this._curaT = 1;
        j.vida = Math.min(j.vidaMax, j.vida + cfg.cura);
    }
};

// Atualiza as armas de área: dano contínuo (cada inimigo só leva um golpe a cada 'intervalo')
Arma.prototype._atualizarArea = function(dt, inimigos, som, callbacks) {
    var j = this.jogador, cfg = this.config;
    this._t = (this._t || 0) + dt;
    this._ang = (this._ang || 0) + (this.velocidadeBase / 60) * dt; // velocidadeBase / 60 = radianos por segundo
    var pontos = [];
    if (cfg.orbita) {
        var n = Math.max(1, this.projeteisBase + j.projeteisExtra);
        var dist = 62 + 22 * Math.min(j.areaMult, 2.5);
        var r = Math.min(this.raioBase * (0.8 + 0.3 * j.areaMult), 34);
        for (var i = 0; i < n; i++) {
            var a = this._ang + i * Math.PI * 2 / n;
            pontos.push({ x: j.x + Math.cos(a) * dist, y: j.y + Math.sin(a) * dist, r: r });
        }
    } else {
        pontos.push({ x: j.x, y: j.y, r: Math.min(this.raioBase * j.areaMult, 260) });
    }
    this._pontos = pontos;
    var intervalo = Math.max(0.15, this.intervaloBase / j.velAtaqueMult);
    var chave = '_h_' + this.id;
    var dano = this.danoBase * j.danoMult * FATOR_DANO_ARMAS;
    var hash = inimigos.spatialHash;
    for (var p = 0; p < pontos.length; p++) {
        var pt = pontos[p];
        var cand = hash.obterProximos(pt.x, pt.y, pt.r + 40);
        for (var k = 0; k < cand.length; k++) {
            var e = cand[k];
            if (!e.ativo || (e[chave] || 0) > this._t) continue;
            var dx = e.x - pt.x, dy = e.y - pt.y, rr = pt.r + e.raio;
            if (dx * dx + dy * dy > rr * rr) continue;
            e[chave] = this._t + intervalo;
            var morto = e.receberDano(dano);
            if (callbacks && callbacks.aoDanificarInimigo) callbacks.aoDanificarInimigo(e, dano, false);
            if (morto && callbacks && callbacks.aoMatarInimigo) callbacks.aoMatarInimigo(e, som);
        }
    }
};

Arma.prototype.desenharEfeito = function(ctx) {
    if (this.config.corte) {
        // lâmina em crescente: uma curva só, cauda fina e ponta mais larga, branca com borda azul (estilo Vampire Survivors)
        var j = this.jogador, gs = this._golpes || [];
        ctx.save();
        for (var gi = 0; gi < gs.length; gi++) {
            var g = gs[gi], f = Math.max(0, g.t / g.tmax), p = 1 - f;
            var q = Math.min(1, p / 0.6);
            q = Math.round((1 - Math.pow(1 - q, 2)) * 6) / 6;   // avança em passos, como animação de pixel art
            var a0 = g.ang - g.meia, a1 = a0 + 2 * g.meia * q;
            var cauda = Math.max(a0, a1 - 1.5), N = 14;
            var W = g.R * 0.26;                                   // largura máxima da lâmina
            var pts = [], inn = [];
            for (var k = 0; k <= N; k++) {
                var u = k / N, an = cauda + (a1 - cauda) * u;
                var w = W * Math.pow(u, 1.3) * (1 - 0.25 * Math.pow(u, 8)); // fina na cauda, larga perto da ponta, afina no fim
                pts.push([j.x + Math.cos(an) * g.R, j.y + Math.sin(an) * g.R]);
                inn.push([j.x + Math.cos(an) * (g.R - w), j.y + Math.sin(an) * (g.R - w)]);
            }
            ctx.globalAlpha = Math.min(1, 1.4 * f);
            ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
            for (var k2 = 1; k2 <= N; k2++) ctx.lineTo(pts[k2][0], pts[k2][1]);
            for (var k3 = N; k3 >= 0; k3--) ctx.lineTo(inn[k3][0], inn[k3][1]);
            ctx.closePath();
            ctx.fillStyle = '#f4fbff'; ctx.fill();
            ctx.lineJoin = 'round'; ctx.strokeStyle = '#6ec1ff'; ctx.lineWidth = 2; ctx.stroke();
        }
        ctx.restore();
        return;
    }
        if (!this._pontos || !(this.config.orbita || this.config.aura)) return;
    ctx.save();
    for (var i = 0; i < this._pontos.length; i++) {
        var p = this._pontos[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        if (this.config.aura) {
            ctx.globalAlpha = 0.16; ctx.fillStyle = this.cor; ctx.fill();
            ctx.globalAlpha = 0.55; ctx.strokeStyle = this.cor; ctx.lineWidth = 3; ctx.stroke();
        } else {
            ctx.globalAlpha = 0.9; ctx.fillStyle = this.cor; ctx.fill();
            ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2); ctx.fill();
        }
    }
    ctx.restore();
};

// Armas iniciais disponíveis no nível 1
var ARMAS_INICIAIS = ['corte'];

// Armas que podem ser desbloqueadas via upgrade
var ARMAS_DESBLOQUEAVEIS = [
    'fogo', 'raio', 'veneno', 'sagrado', 'sombras', 'trovao', 'vento'
];