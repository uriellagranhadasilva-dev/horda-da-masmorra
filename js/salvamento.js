// Sistema de salvamento em localStorage com versionamento e tratamento de erros
var Salvamento = (function() {
    var VERSAO_FORMATO = 7; // Etapa 12: revive, banidos, eventos, evolucoesVistas

    var PADRAO = {
        versao: VERSAO_FORMATO,
        ouroTotal: 0,
        heroisDesbloqueados: ['aldric'], // Etapa 9: Aldric é o herói inicial
        heroiAtual: 'aldric',
        melhorias: {
            vidaMax: 0,
            dano: 0,
            velocidade: 0,
            imãXP: 0,
            ouroExtra: 0,
            regenVida: 0,
            sorte: 0,
            projeteis: 0,
            area: 0,
            velAtaque: 0,
            penetracao: 0,
            segundoFolego: 0 // Etapa 12: revive comprável
        },
        estatisticas: {
            partidasJogadas: 0,
            tempoTotal: 0,
            inimigosDerrotados: 0,
            chefesDerrotados: 0,
            maiorNivel: 1,
            maiorTempo: 0,
            ouroGastoTotal: 0,
            bausAbertos: 0, // Etapa 12: estatísticas de baús
            itensColetados: 0, // Etapa 12: estatísticas de itens
            eventosCompletados: 0 // Etapa 12: estatísticas de eventos
        },
        conquistas: {},
        conquistasDesbloqueadas: [],
        evolucoesDesbloqueadas: [], // Etapa 8: coleção de evoluções de união
        evolucoesVistas: [], // Etapa 12: evoluções já vistas na coleção (para selo "novo!")
        configuracoes: { // Etapa 10: configurações de jogo
            tremorTela: true
        },
        modoInfinito: false, // Etapa 10: se desbloqueou o modo infinito
        opcoesBanidas: [] // Etapa 12: opções de level-up banidas permanentemente
    };

    var CHAVE = 'masmorra_roguelike_save';

    function _cloneDeep(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function _validarSave(dados) {
        if (!dados || typeof dados !== 'object') return false;
        if (typeof dados.versao !== 'number') return false;
        if (typeof dados.ouroTotal !== 'number') return false;
        if (!Array.isArray(dados.heroisDesbloqueados)) return false;
        if (typeof dados.heroiAtual !== 'string') return false;
        if (!dados.melhorias || typeof dados.melhorias !== 'object') return false;
        if (!dados.estatisticas || typeof dados.estatisticas !== 'object') return false;
        if (!dados.conquistas || typeof dados.conquistas !== 'object') return false;
        return true;
    }

    function _migrarVersao(dados) {
        // Migração v1 -> v2: adicionar melhorias de projeteis, area, velAtaque, penetracao
        if (dados.versao < 2) {
            dados.melhorias.projeteis = dados.melhorias.projeteis || 0;
            dados.melhorias.area = dados.melhorias.area || 0;
            dados.melhorias.velAtaque = dados.melhorias.velAtaque || 0;
            dados.melhorias.penetracao = dados.melhorias.penetracao || 0;
            dados.versao = 2;
        }
        // Migração v2 -> v3: adicionar estatisticas de chefesDerrotados, maiorNivel, maiorTempo, ouroGastoTotal
        if (dados.versao < 3) {
            dados.estatisticas.chefesDerrotados = dados.estatisticas.chefesDerrotados || 0;
            dados.estatisticas.maiorNivel = dados.estatisticas.maiorNivel || 1;
            dados.estatisticas.maiorTempo = dados.estatisticas.maiorTempo || 0;
            dados.estatisticas.ouroGastoTotal = dados.estatisticas.ouroGastoTotal || 0;
            dados.versao = 3;
        }
        // Migração v3 -> v4: adicionar evolucoesDesbloqueadas (Etapa 8)
        if (dados.versao < 4) {
            dados.evolucoesDesbloqueadas = [];
            dados.versao = 4;
        }
        // Migração v4 -> v5: novos heróis (Etapa 9) - migrar heróis antigos para novos
        if (dados.versao < 5) {
            // Mapear heróis antigos para novos equivalentes
            var mapaHerois = {
                'cavaleiro': 'aldric',
                'mago': 'morgana',
                'ladino': 'nyx',
                'paladino': 'brom',
                'druida': 'lira',
                'necromante': 'morgana',
                'berserker': 'brom',
                'arcanista': 'sol'
            };
            var novosDesbloqueados = [];
            for (var i = 0; i < dados.heroisDesbloqueados.length; i++) {
                var antigo = dados.heroisDesbloqueados[i];
                var novo = mapaHerois[antigo] || antigo;
                if (novosDesbloqueados.indexOf(novo) === -1) {
                    novosDesbloqueados.push(novo);
                }
            }
            // Garantir que aldric esteja desbloqueado
            if (novosDesbloqueados.indexOf('aldric') === -1) {
                novosDesbloqueados.unshift('aldric');
            }
            dados.heroisDesbloqueados = novosDesbloqueados;

            // Migrar herói atual
            if (mapaHerois[dados.heroiAtual]) {
                dados.heroiAtual = mapaHerois[dados.heroiAtual];
            } else if (dados.heroisDesbloqueados.indexOf(dados.heroiAtual) === -1) {
                dados.heroiAtual = 'aldric';
            }

            dados.versao = 5;
        }
        // Migração v5 -> v6: configurações e modo infinito (Etapa 10)
        if (dados.versao < 6) {
            dados.configuracoes = {
                tremorTela: true
            };
            dados.modoInfinito = false;
            dados.versao = 6;
        }
        // Migração v6 -> v7: revive (Segundo Fôlego), banidos, estatísticas de baús/itens/eventos, evolucoesVistas (Etapa 12)
        if (dados.versao < 7) {
            dados.melhorias.segundoFolego = dados.melhorias.segundoFolego || 0;
            dados.estatisticas.bausAbertos = dados.estatisticas.bausAbertos || 0;
            dados.estatisticas.itensColetados = dados.estatisticas.itensColetados || 0;
            dados.estatisticas.eventosCompletados = dados.estatisticas.eventosCompletados || 0;
            dados.evolucoesVistas = dados.evolucoesVistas || [];
            dados.opcoesBanidas = dados.opcoesBanidas || [];
            dados.versao = 7;
        }
        return dados;
    }

    function carregar() {
        try {
            var bruto = localStorage.getItem(CHAVE);
            if (!bruto) {
                return _cloneDeep(PADRAO);
            }
            var dados = JSON.parse(bruto);
            if (!_validarSave(dados)) {
                console.warn('Save inválido, resetando para padrão');
                return _cloneDeep(PADRAO);
            }
            dados = _migrarVersao(dados);
            // Garantir que todos os campos do padrão existam
            return _mesclarComPadrao(dados);
        } catch (e) {
            console.error('Erro ao carregar save:', e);
            // Save corrompido - voltar ao padrão sem travar
            return _cloneDeep(PADRAO);
        }
    }

    function _mesclarComPadrao(dados) {
        var resultado = _cloneDeep(PADRAO);
        // Mesclar campos existentes
        for (var key in dados) {
            if (dados.hasOwnProperty(key)) {
                if (typeof dados[key] === 'object' && !Array.isArray(dados[key]) && resultado[key]) {
                    resultado[key] = Object.assign({}, resultado[key], dados[key]);
                } else {
                    resultado[key] = dados[key];
                }
            }
        }
        return resultado;
    }

    function salvar(dados) {
        try {
            var paraSalvar = _cloneDeep(dados);
            paraSalvar.versao = VERSAO_FORMATO;
            localStorage.setItem(CHAVE, JSON.stringify(paraSalvar));
            return true;
        } catch (e) {
            console.error('Erro ao salvar:', e);
            return false;
        }
    }

    function apagar() {
        try {
            localStorage.removeItem(CHAVE);
            return true;
        } catch (e) {
            console.error('Erro ao apagar save:', e);
            return false;
        }
    }

    // API pública
    return {
        PADRAO: PADRAO,
        VERSAO_FORMATO: VERSAO_FORMATO,
        CHAVE: CHAVE,
        carregar: carregar,
        salvar: salvar,
        apagar: apagar,
        _validarSave: _validarSave,
        _migrarVersao: _migrarVersao
    };
})();