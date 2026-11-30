// Loja de melhorias permanentes e heróis desbloqueáveis
var Loja = (function() {
    // Definição dos heróis (6 novos - Etapa 9)
    var HERois = {
        aldric: {
            id: 'aldric',
            nome: 'Aldric',
            classe: 'Cavaleiro',
            desc: 'Largo, elmo com pluma, escudo. Vida alta, velocidade média.',
            armaInicial: 'basica',
            custo: 0,
            cor: '#4a90d9', // Azul-aço
            stats: { vida: 130, velocidade: 1.0, dano: 1.0, area: 1.0 }
        },
        lira: {
            id: 'lira',
            nome: 'Lira',
            classe: 'Arqueira',
            desc: 'Fina, capuz pontudo, arco grande. Vida baixa, velocidade alta, dano à distância.',
            armaInicial: 'flecha', // Arco Silvestre: flecha perfurante
            custo: 100,
            cor: '#2e8b57', // Verde-floresta
            stats: { vida: 70, velocidade: 1.3, dano: 1.3, area: 1.1 }
        },
        morgana: {
            id: 'morgana',
            nome: 'Morgana',
            classe: 'Maga',
            desc: 'Triangular (manto longo), chapéu alto. Vida baixa, área grande de ataque.',
            armaInicial: 'fogo', // Orbe de Fogo: orbe arcano da maga
            custo: 250,
            cor: '#8b4fa3', // Roxo
            stats: { vida: 60, velocidade: 0.9, dano: 1.4, area: 1.5 }
        },
        brom: {
            id: 'brom',
            nome: 'Brom',
            classe: 'Anão Bárbaro',
            desc: 'Baixo e largo, barba, machado enorme. Vida muito alta, velocidade baixa, dano alto.',
            armaInicial: 'trovao',
            custo: 400,
            cor: '#cd5c0f', // Laranja-ferrugem
            stats: { vida: 180, velocidade: 0.7, dano: 1.6, area: 0.9 }
        },
        nyx: {
            id: 'nyx',
            nome: 'Nyx',
            classe: 'Ladina',
            desc: 'Esguia, capa curta, adagas. Velocidade muito alta, ataque rápido, vida baixa.',
            armaInicial: 'sombras',
            custo: 600,
            cor: '#6a5acd', // Cinza-azulado e magenta
            stats: { vida: 65, velocidade: 1.5, dano: 1.2, area: 0.8 }
        },
        sol: {
            id: 'sol',
            nome: 'Sol',
            classe: 'Clérigo',
            desc: 'Robe claro, cajado com halo. Regeneração de vida, dano menor.',
            armaInicial: 'sagrado',
            custo: 900,
            cor: '#ffd700', // Dourado
            stats: { vida: 100, velocidade: 1.0, dano: 0.8, area: 1.2 }
        }
    };

    // Melhorias permanentes disponíveis
    var MELHORIAS = [
        {
            id: 'vidaMax',
            nome: 'Vitalidade',
            desc: '+20 Vida Máxima permanente',
            custoBase: 50,
            multiplicador: 1.5,
            maxNivel: 10,
            aplicar: function(save, jogador) {
                jogador.vidaMax += 20;
                jogador.vida += 20;
            }
        },
        {
            id: 'dano',
            nome: 'Força Bruta',
            desc: '+10% Dano permanente',
            custoBase: 75,
            multiplicador: 1.6,
            maxNivel: 10,
            aplicar: function(save, jogador) {
                jogador.danoMult += 0.1;
            }
        },
        {
            id: 'velocidade',
            nome: 'Pés Ligeiros',
            desc: '+8% Velocidade de movimento permanente',
            custoBase: 60,
            multiplicador: 1.5,
            maxNivel: 8,
            aplicar: function(save, jogador) {
                jogador.velocidadeMult += 0.08;
            }
        },
        {
            id: 'imãXP',
            nome: 'Ímã de Experiência',
            desc: '+25% Raio de atração de XP/Ouro',
            custoBase: 100,
            multiplicador: 1.7,
            maxNivel: 5,
            aplicar: function(save, jogador) {
                // (antes este bônus não fazia nada) +25% de alcance por nível
                jogador.raioAtracaoXP *= 1.25;
                jogador.raioAtracaoOuro *= 1.25;
            }
        },
        {
            id: 'crescimento',
            nome: 'Crescimento',
            desc: '+6% de XP ganho por nível',
            custoBase: 150,
            multiplicador: 1.7,
            maxNivel: 5,
            aplicar: function(save, jogador) {
                jogador.xpMult = (jogador.xpMult || 1) + 0.06;
            }
        },
        {
            id: 'maldicao',
            nome: 'Maldição',
            desc: 'DESAFIO: +10% de vida, velocidade e quantidade dos inimigos por nível, mas +8% de XP por nível',
            custoBase: 200,
            multiplicador: 1.8,
            maxNivel: 5,
            aplicar: function(save, jogador) {
                jogador.maldicao = (jogador.maldicao || 0) + 1;
                jogador.xpMult = (jogador.xpMult || 1) + 0.08;
            }
        },
        {
            id: 'ouroExtra',
            nome: 'Mão de Ouro',
            desc: '+15% Ouro ganho',
            custoBase: 120,
            multiplicador: 1.6,
            maxNivel: 8,
            aplicar: function(save, jogador) {
                jogador.sorteMult += 0.15;
            }
        },
        {
            id: 'regenVida',
            nome: 'Regeneração',
            desc: '+1 Vida/seg permanente',
            custoBase: 80,
            multiplicador: 1.5,
            maxNivel: 10,
            aplicar: function(save, jogador) {
                jogador.regenVida += 1;
            }
        },
        {
            id: 'sorte',
            nome: 'Sorte',
            desc: '+10% Chance de crítico e itens melhores',
            custoBase: 150,
            multiplicador: 1.8,
            maxNivel: 5,
            aplicar: function(save, jogador) {
                jogador.sorteMult += 0.1;
            }
        },
        {
            id: 'projeteis',
            nome: 'Tiro Múltiplo',
            desc: '+1 Projétil base permanente',
            custoBase: 200,
            multiplicador: 2.0,
            maxNivel: 3,
            aplicar: function(save, jogador) {
                jogador.projeteisExtra += 1;
            }
        },
        {
            id: 'area',
            nome: 'Alcance Amplo',
            desc: '+15% Área de efeito permanente',
            custoBase: 100,
            multiplicador: 1.6,
            maxNivel: 6,
            aplicar: function(save, jogador) {
                jogador.areaMult += 0.15;
            }
        },
        {
            id: 'velAtaque',
            nome: 'Mãos Rápidas',
            desc: '+10% Velocidade de ataque permanente',
            custoBase: 120,
            multiplicador: 1.6,
            maxNivel: 8,
            aplicar: function(save, jogador) {
                jogador.velAtaqueMult += 0.1;
            }
        },
        {
            id: 'penetracao',
            nome: 'Perfuração',
            desc: '+1 Penetração base permanente',
            custoBase: 180,
            multiplicador: 1.8,
            maxNivel: 4,
            aplicar: function(save, jogador) {
                jogador.penetracao += 1;
            }
        },
        // === ETAPA 12: SEGUNDO FÔLEGO ===
        {
            id: 'segundoFolego',
            nome: 'Segundo Fôlego',
            desc: '1 revive por partida com 50% de vida e explosão de empurrão',
            custoBase: 500,
            multiplicador: 2.0,
            maxNivel: 3,
            aplicar: function(save, jogador) {
                jogador.reviveDisponivel = true;
                jogador.reviveUsos = (jogador.reviveUsos || 0) + 1;
            }
        }
    ];

    // Economia: tudo custa 60% mais (testador chegou ao nível 20 e comprou quase a loja inteira numa partida só)
    (function() {
        var FATOR_PRECO = 1.6;
        for (var h in HERois) { if (HERois[h].custo) HERois[h].custo = Math.round(HERois[h].custo * 4 / 50) * 50; } // heróis eram muito baratos perto do ouro ganho: x4
        for (var m = 0; m < MELHORIAS.length; m++) MELHORIAS[m].custoBase = Math.round(MELHORIAS[m].custoBase * FATOR_PRECO / 10) * 10;
    })();

    function obterHeroi(id) {
        return HERois[id] || HERois.cavaleiro;
    }

    function obterTodosHerois() {
        return Object.values(HERois);
    }

    function obterMelhoria(id) {
        for (var i = 0; i < MELHORIAS.length; i++) {
            if (MELHORIAS[i].id === id) return MELHORIAS[i];
        }
        return null;
    }

    function obterTodasMelhorias() {
        return MELHORIAS;
    }

    function calcularCusto(melhoria, nivelAtual) {
        return Math.floor(melhoria.custoBase * Math.pow(melhoria.multiplicador, nivelAtual));
    }

    function podeComprarHeroi(save, heroiId) {
        var heroi = obterHeroi(heroiId);
        return save.ouroTotal >= heroi.custo && save.heroisDesbloqueados.indexOf(heroiId) === -1;
    }

    function comprarHeroi(save, heroiId) {
        var heroi = obterHeroi(heroiId);
        if (!podeComprarHeroi(save, heroiId)) return false;
        save.ouroTotal -= heroi.custo;
        save.estatisticas.ouroGastoTotal += heroi.custo;
        save.heroisDesbloqueados.push(heroiId);
        save.heroiAtual = heroiId;
        return true;
    }

    function podeComprarMelhoria(save, melhoriaId) {
        var melhoria = obterMelhoria(melhoriaId);
        var nivelAtual = save.melhorias[melhoriaId] || 0;
        if (nivelAtual >= melhoria.maxNivel) return false;
        var custo = calcularCusto(melhoria, nivelAtual);
        return save.ouroTotal >= custo;
    }

    function comprarMelhoria(save, melhoriaId) {
        var melhoria = obterMelhoria(melhoriaId);
        var nivelAtual = save.melhorias[melhoriaId] || 0;
        if (!podeComprarMelhoria(save, melhoriaId)) return false;
        var custo = calcularCusto(melhoria, nivelAtual);
        save.ouroTotal -= custo;
        save.estatisticas.ouroGastoTotal += custo;
        save.melhorias[melhoriaId] = nivelAtual + 1;
        return true;
    }

    function aplicarMelhorias(save, jogador) {
        for (var id in save.melhorias) {
            var nivel = save.melhorias[id];
            if (nivel > 0) {
                var melhoria = obterMelhoria(id);
                if (melhoria) {
                    for (var i = 0; i < nivel; i++) {
                        melhoria.aplicar(save, jogador);
                    }
                }
            }
        }
        // Aplicar stats do herói atual (Etapa 9: stats já são valores absolutos, não porcentagem)
        var heroi = obterHeroi(save.heroiAtual);
        if (heroi && heroi.stats) {
            jogador.vidaMax = Math.floor(jogador.vidaMax * heroi.stats.vida / 100);
            jogador.vida = jogador.vidaMax;
            jogador.velocidadeMult *= heroi.stats.velocidade;
            jogador.danoMult *= heroi.stats.dano;
            jogador.areaMult *= heroi.stats.area;
            // Regeneração para o Clérigo (Sol)
            if (heroi.id === 'sol') {
                jogador.regenVida += 2; // Regeneração base do Clérigo
            }
        }
    }

    function getHeroiInicialArma(save) {
        var heroi = obterHeroi(save.heroiAtual);
        return heroi ? heroi.armaInicial : 'basica';
    }

    return {
        HERois: HERois,
        MELHORIAS: MELHORIAS,
        obterHeroi: obterHeroi,
        obterTodosHerois: obterTodosHerois,
        obterMelhoria: obterMelhoria,
        obterTodasMelhorias: obterTodasMelhorias,
        calcularCusto: calcularCusto,
        podeComprarHeroi: podeComprarHeroi,
        comprarHeroi: comprarHeroi,
        podeComprarMelhoria: podeComprarMelhoria,
        comprarMelhoria: comprarMelhoria,
        aplicarMelhorias: aplicarMelhorias,
        getHeroiInicialArma: getHeroiInicialArma
    };
})();