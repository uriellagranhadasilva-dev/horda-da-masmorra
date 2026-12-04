// Sistema de Conquistas - 10+ conquistas com verificação automática
var Conquistas = (function() {
    // Definição de todas as conquistas
    var LISTA_CONQUISTAS = [
        {
            id: 'primeira_partida',
            nome: 'Primeiro Passo',
            desc: 'Complete sua primeira partida',
            icone: 'controle',
            condicao: function(save, stats) { return stats.partidasJogadas >= 1; }
        },
        {
            id: 'sobrevivente_5min',
            nome: 'Sobrevivente',
            desc: 'Sobreviva 5 minutos em uma partida',
            icone: 'relogio',
            condicao: function(save, stats) { return stats.maiorTempo >= 300; }
        },
        {
            id: 'sobrevivente_15min',
            nome: 'Veterano da Masmorra',
            desc: 'Sobreviva 15 minutos em uma partida',
            icone: 'bau',
            condicao: function(save, stats) { return stats.maiorTempo >= 900; }
        },
        {
            id: 'matador_100',
            nome: 'Caçador de Monstros',
            desc: 'Derrote 100 inimigos no total',
            icone: 'espada',
            condicao: function(save, stats) { return stats.inimigosDerrotados >= 100; }
        },
        {
            id: 'matador_1000',
            nome: 'Exterminador',
            desc: 'Derrote 1.000 inimigos no total',
            icone: 'caveira',
            condicao: function(save, stats) { return stats.inimigosDerrotados >= 1000; }
        },
        {
            id: 'primeiro_chefe',
            nome: 'Matador de Chefes',
            desc: 'Derrote seu primeiro chefe',
            icone: 'trofeu',
            condicao: function(save, stats) { return stats.chefesDerrotados >= 1; }
        },
        {
            id: 'chefes_10',
            nome: 'Senhor das Masmorras',
            desc: 'Derrote 10 chefes',
            icone: 'caveira',
            condicao: function(save, stats) { return stats.chefesDerrotados >= 10; }
        },
        {
            id: 'nivel_20',
            nome: 'Mestre das Armas',
            desc: 'Alcance o nível 20 em uma partida',
            icone: 'estrela',
            condicao: function(save, stats) { return stats.maiorNivel >= 20; }
        },
        {
            id: 'nivel_50',
            nome: 'Lenda Viva',
            desc: 'Alcance o nível 50 em uma partida',
            icone: 'estrela',
            condicao: function(save, stats) { return stats.maiorNivel >= 50; }
        },
        {
            id: 'ouro_5000',
            nome: 'Tesouro do Dragão',
            desc: 'Acumule 5.000 de ouro total',
            icone: 'moeda',
            condicao: function(save, stats) { return save.ouroTotal >= 5000; }
        },
        {
            id: 'colecionador_herois',
            nome: 'Colecionador de Heróis',
            desc: 'Desbloqueie todos os 8 heróis',
            icone: 'coracao',
            condicao: function(save, stats) { return save.heroisDesbloqueados && save.heroisDesbloqueados.length >= 8; }
        },
        {
            id: 'melhorias_max',
            nome: 'Perfeccionista',
            desc: 'Leve 5 melhorias ao nível máximo',
            icone: 'engrenagem',
            condicao: function(save, stats) {
                if (!save.melhorias) return false;
                var count = 0;
                for (var id in save.melhorias) {
                    var m = Loja.obterMelhoria(id);
                    if (m && save.melhorias[id] >= m.maxNivel) count++;
                }
                return count >= 5;
            }
        },
        {
            id: 'evolucao_arma',
            nome: 'Evolução Arcana',
            desc: 'Evolua uma arma pela primeira vez',
            icone: 'frasco',
            condicao: function(save, stats, jogo) {
                // Verificada dinamicamente no jogo quando arma evolui
                return jogo && jogo.armaEvoluidaPeloMenosUmaVez;
            }
        },
        {
            id: 'sem_dano_chefe',
            nome: 'Dança Perfeita',
            desc: 'Derrote um chefe sem receber dano',
            icone: 'bota',
            condicao: function(save, stats, jogo) {
                return jogo && jogo.derrotouChefeSemDano;
            }
        },
        {
            id: 'todas_armas',
            nome: 'Arsenal Completo',
            desc: 'Tenha 6 armas diferentes simultaneamente',
            icone: 'bau',
            condicao: function(save, stats, jogo) {
                return jogo && jogo.armas && jogo.armas.length >= 6;
            }
        },
        {
            id: 'primeira_uniao',
            nome: 'Primeira União',
            desc: 'Crie sua primeira evolução de união (arma + passivo)',
            icone: 'frasco',
            condicao: function(save, stats, jogo) {
                return jogo && jogo.uniaoFeitaPeloMenosUmaVez;
            }
        },
        {
            id: 'colecionador_unioes',
            nome: 'Mestre das Uniões',
            desc: 'Desbloqueie todas as 8 evoluções de união',
            icone: 'estrela',
            condicao: function(save, stats) {
                return save.evolucoesDesbloqueadas && save.evolucoesDesbloqueadas.length >= 8;
            }
        },
        // === ETAPA 12: NOVAS CONQUISTAS ===
        {
            id: 'abriu_baus_10',
            nome: 'Caçador de Tesouros',
            desc: 'Abra 10 baús no total',
            icone: 'bau',
            condicao: function(save, stats) { return stats.bausAbertos >= 10; }
        },
        {
            id: 'abriu_baus_50',
            nome: 'Mestre dos Baús',
            desc: 'Abra 50 baús no total',
            icone: 'chave',
            condicao: function(save, stats) { return stats.bausAbertos >= 50; }
        },
        {
            id: 'itens_coletados_20',
            nome: 'Coletor de Relíquias',
            desc: 'Colete 20 itens do chão no total',
            icone: 'pao',
            condicao: function(save, stats) { return stats.itensColetados >= 20; }
        },
        {
            id: 'eventos_completados_5',
            nome: 'Sobrevivente de Eventos',
            desc: 'Complete 5 eventos (Enxame, Cerco ou Horda de Elites)',
            icone: 'raio',
            condicao: function(save, stats) { return stats.eventosCompletados >= 5; }
        }
    ];

    function verificarTodas(save, stats, jogo) {
        var novas = [];
        for (var i = 0; i < LISTA_CONQUISTAS.length; i++) {
            var c = LISTA_CONQUISTAS[i];
            var jaTem = save.conquistasDesbloqueadas.indexOf(c.id) >= 0;
            if (!jaTem && c.condicao(save, stats, jogo)) {
                save.conquistasDesbloqueadas.push(c.id);
                novas.push(c);
            }
        }
        return novas;
    }

    function obterTodas() {
        return LISTA_CONQUISTAS;
    }

    function obterPorId(id) {
        for (var i = 0; i < LISTA_CONQUISTAS.length; i++) {
            if (LISTA_CONQUISTAS[i].id === id) return LISTA_CONQUISTAS[i];
        }
        return null;
    }

    function estaDesbloqueada(save, id) {
        return save.conquistasDesbloqueadas && save.conquistasDesbloqueadas.indexOf(id) >= 0;
    }

    return {
        LISTA_CONQUISTAS: LISTA_CONQUISTAS,
        verificarTodas: verificarTodas,
        obterTodas: obterTodas,
        obterPorId: obterPorId,
        estaDesbloqueada: estaDesbloqueada
    };
})();