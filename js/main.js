// Ponto de entrada principal do jogo - Versão com meta-progressão, chefes, heróis e loja
// Mapa praticamente infinito (como no Vampire Survivors): o herói começa no centro e o chão se repete.
// Os inimigos nascem em um anel ao redor da tela (veja pontoForaDaTela), não nas bordas do mapa.
var LARGURA_MUNDO = 200000;
var ALTURA_MUNDO = 200000;

// Ponto em volta do herói, logo fora da tela. 'folga' = distância extra além da borda da tela.
// Zoom da câmera (1 = normal; menor = enxerga mais longe; maior = mais perto do herói). Guardado no aparelho.
var ZOOM_JOGO = 1;
var ZOOMS_VALIDOS = [0.7, 0.85, 1, 1.25, 1.5];
try {
    var _zSalvo = parseFloat(localStorage.getItem('masmorra_zoom'));
    if (ZOOMS_VALIDOS.indexOf(_zSalvo) >= 0) ZOOM_JOGO = _zSalvo;
} catch (e) {}

function pontoForaDaTela(jogador, folga, angulo) {
    var c = document.getElementById('canvas');
    var meia = Math.hypot((c && c.width) || 960, (c && c.height) || 600) / 2 / ZOOM_JOGO; // tamanho visível no mundo
    var a = (angulo === undefined) ? Math.random() * Math.PI * 2 : angulo;
    // No mapa sem fim, quem foge em linha reta nunca é alcançado: 55% dos inimigos nascem à frente do herói
    if (angulo === undefined && typeof entrada !== 'undefined' && entrada.direcao &&
        (entrada.direcao.x || entrada.direcao.y) && Math.random() < 0.55) {
        a = Math.atan2(entrada.direcao.y, entrada.direcao.x) + (Math.random() - 0.5) * Math.PI * 0.8;
    }
    var d = meia + (folga === undefined ? 60 : folga);
    return { x: jogador.x + Math.cos(a) * d, y: jogador.y + Math.sin(a) * d };
}

var Jogo = (function() {
    function Jogo() {
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.rodando = false;
        this.pausado = false;
        this.ultimoTempo = 0;

        // Entidades
        this.jogador = null;
        this.inimigos = null;
        this.mundo = null;
        this.armas = [];
        this.projeteis = [];

        // Camera
        this.camera = { x: 0, y: 0 };

        // Meta-progressão
        this.save = Salvamento.carregar();
        this.ouroPartida = 0; // Ouro ganho nesta partida

        // Referência do mundo para inimigos (para chefes spawnarem partículas)
        this.inimigosMundoRef = null;

        // Flags para conquistas
        this.armaEvoluidaPeloMenosUmaVez = false;
        this.derrotouChefeSemDano = false;
        this.vidaChefeInicio = 0;
        this.chefeAtual = null;

        // Etapa 12: Baús
        this.tempoProximoBau = 60; // 1 minuto
        this.bauPeriodicoAtivo = null;

        // Etapa 12: Itens no chão
        this.itensChao = [];

        // Etapa 12: Level-up choices (Reroll, Skip, Banish)
        this.rerollUsos = 2;
        this.skipUsos = 0; // Ilimitado, mas ganha ouro
        this.banirUsos = 1;
        this.opcoesBanidas = [];

        // Etapa 12: Ondas e Eventos
        this.tempoProximoEvento = 120; // 2 minutos
        this.eventoAtivo = null;
        this.eventoAvisoTimer = 0;
        this.eventoAvisoTexto = '';
        this.multiplicadorVidaInimigos = 1;

        // Etapa 12: Revive (Segundo Fôlego)
        this.temRevive = false;
        this.reviveUsado = false;

        // Etapa 12: Números de dano agrupados
        this.danoAgrupado = {}; // { inimigoId: { dano: 0, tempo: 0, x: 0, y: 0 } }

        // Etapa 10: Ritmo de 12 minutos, chefe final e modo infinito
        this.tempoLimitePartida = 12 * 60; // 12 minutos em segundos
        this.chefeFinalSpawnou = false;
        this.chefeFinalDerrotado = false;
        this.modoInfinito = this.save.modoInfinito || false;
        this.partidaFinalizada = false;

        this.som = som; // (sem isso, todos os "if (this.som) this.som.x()" do jogo eram ignorados)
        // Callbacks para interface
        var self = this;
        this.callbacksUI = {
            som: som, // usado pelos itens do chão (Etapa 12)
            gameOver: function() { self.gameOver(); },
            aoColetarItem: function() {
                var est = self.save.estatisticas;
                est.itensColetados = (est.itensColetados || 0) + 1;
            },
            iniciarJogo: function() { self.iniciarJogo(); },
            continuarPartidaSalva: function() { self.continuarPartidaSalva(); },
            reiniciarJogo: function() { self.reiniciarJogo(); },
            voltarMenu: function() { self.voltarMenu(); },
            pausar: function() { self.pausar(); },
            continuar: function() { self.continuar(); },
            selecionarUpgrade: function(up) { self.aplicarUpgrade(up); },
            aoCriarProjetil: function(p) {
                // Limite máximo de projéteis para performance
                if (self.projeteis.length < 500) {
                    self.projeteis.push(p);
                }
            },
            aoMatarInimigo: function(inimigo, som) { self.aoMatarInimigo(inimigo, som); },
            aoColidirJogador: function(inimigo) { self.aoColidirJogador(inimigo); },
            aoDanificarInimigo: function(inimigo, dano, critico) { self.aoDanificarInimigo(inimigo, dano, critico); },
            chefeInvocar: function(x, y, tipo, qtd) { self.inimigos.invocarInimigos(x, y, tipo, qtd); },
            chefeSpawnou: function(chefe) { self.aoChefeSpawnou(chefe); },
            escurecer: function(ligado) { if (self.mundo) self.mundo.escuridao = !!ligado; }, // Devorador de Sombras

            // Etapa 12: Baú - chamado quando jogador encosta no baú
            aoAbrirBau: function(bau, jogador, mundo) { return self._processarRecompensasBau(bau, jogador, mundo); },

            // Etapa 12: Bomba de Cristal - explode inimigos na tela
            explodirBomba: function(x, y, jogador) { self._explodirBombaCristal(x, y, jogador); },

            // Etapa 12: Relógio - congela inimigos
            congelarInimigos: function(duracao) { self._congelarInimigos(duracao); },

            // Etapa 12: Level-up - reroll, skip, banish
            rerollUpgrade: function() { self._rerollUpgrade(); },
            skipUpgrade: function() { self._skipUpgrade(); },
            banirUpgrade: function(idx) { self._banirUpgrade(idx); },

            // Etapa 12: Revive
            usarRevive: function() { return self._usarRevive(); }
        };

        this.interface = new Interface(null, som, this.callbacksUI);
        this.interface.jogo = this; // Referência para acessar save, loja, etc.

        // Pausa ao perder foco da aba
        var selfRef = this;
        window.addEventListener('blur', function() {
            if (selfRef.interface.estado === 'jogando' && !selfRef.pausado) {
                selfRef.pausar();
            }
        });
        // Ao sair do app/aba (trocar de app, bloquear a tela, fechar): guarda a partida e pausa
        document.addEventListener('visibilitychange', function() {
            if (document.hidden) {
                if (selfRef.interface.estado === 'jogando' && !selfRef.pausado) selfRef.pausar();
                else selfRef.salvarPartida();
            }
        });
        window.addEventListener('pagehide', function() { selfRef.salvarPartida(); });
    }

    Jogo.prototype.init = function() {
        var self = this;
        this.redimensionar();
        window.addEventListener('resize', function() { self.redimensionar(); });

        som.init();
        // Navegadores só liberam o áudio depois de um clique/toque/tecla: começa a música no primeiro gesto
        var primeiroGesto = function() {
            document.removeEventListener('pointerdown', primeiroGesto, true);
            document.removeEventListener('keydown', primeiroGesto, true);
            som.resume();
            var est = self.interface.estado;
            if (est === 'jogando' || est === 'pausado' || est === 'levelup') som.musica(self.chefeAtual ? 'chefe' : 'jogo');
            else som.musica('menu');
        };
        document.addEventListener('pointerdown', primeiroGesto, true);
        document.addEventListener('keydown', primeiroGesto, true);
        entrada.init(this.canvas, function() { self.pausar(); });

        // Botões de pausa e zoom (no canto da tela), roda do mouse e teclas + / -
        var devolverFoco = function() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); self.canvas.focus(); };
        var bPausa = document.getElementById('btn-pausa');
        if (bPausa) bPausa.addEventListener('click', function() { self.pausar(); devolverFoco(); });
        var bMais = document.getElementById('btn-zoom-mais');
        if (bMais) bMais.addEventListener('click', function() { self.mudarZoom(1); devolverFoco(); });
        var bMenos = document.getElementById('btn-zoom-menos');
        if (bMenos) bMenos.addEventListener('click', function() { self.mudarZoom(-1); devolverFoco(); });
        this._atualizarBotoesZoom();
        var bDif = document.getElementById('btn-dificuldade');
        if (bDif) bDif.addEventListener('click', function() { self.trocarModo('dif'); });
        var bDur = document.getElementById('btn-duracao');
        if (bDur) bDur.addEventListener('click', function() { self.trocarModo('dur'); });
        this.atualizarBotoesModo();
        var ultimaRoda = 0;
        this.canvas.addEventListener('wheel', function(e) {
            var est = self.interface.estado;
            if (est !== 'jogando' && est !== 'pausado') return;
            e.preventDefault();
            var agora = Date.now();
            if (agora - ultimaRoda < 120) return;
            ultimaRoda = agora;
            self.mudarZoom(e.deltaY < 0 ? 1 : -1);
        }, { passive: false });
        window.addEventListener('keydown', function(e) {
            if (self.interface.estado !== 'jogando') return;
            if (e.code === 'Equal' || e.code === 'NumpadAdd' || e.key === '+') self.mudarZoom(1);
            else if (e.code === 'Minus' || e.code === 'NumpadSubtract' || e.key === '-') self.mudarZoom(-1);
        });

        this.rodando = true;
        requestAnimationFrame(function(t) { self.loop(t); });

        // Inicializar interface da loja
        this.interface.inicializarLoja(this.save, Loja);

        this.interface.setEstado('inicio');

        // Focar canvas para entrada de teclado funcionar no menu
        this.canvas.focus();
        // Esconder joystick no menu inicial (só mostra no jogo)
        if (entrada && entrada.mostrarJoystick) {
            entrada.mostrarJoystick(false);
        }
    };

    Jogo.prototype.redimensionar = function() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    };

    // 'foto' (opcional) = partida salva para retomar (veja salvarPartida)
    Jogo.prototype.iniciarJogo = function(foto) {
        if (!foto || typeof foto !== 'object' || !foto.j) {
            foto = null;
            // Começar partida nova com uma partida salva guardada: passa o que ela ainda não tinha rendido (ouro etc.) e a descarta
            var antiga = this.lerPartidaSalva();
            if (antiga) { this._bancarFoto(antiga); this.apagarPartidaSalva(); }
        }
        // Obter dados do herói selecionado (ou o da partida que está sendo retomada)
        var heroiData = Loja.obterHeroi(foto ? foto.heroi : this.save.heroiAtual);
        var armaInicial = heroiData.armaInicial || 'basica';

        // Criar jogador com dados do herói
        this.jogador = new Jogador(LARGURA_MUNDO, ALTURA_MUNDO, heroiData);
        this.interface.jogador = this.jogador;

        // Aplicar melhorias permanentes do save
        Loja.aplicarMelhorias(this.save, this.jogador);

        // Verificar se tem "Segundo Fôlego" comprado (Etapa 12)
        var segundoFolegoNivel = this.save.melhorias['segundoFolego'] || 0;
        this.temRevive = segundoFolegoNivel > 0;
        this.reviveUsado = false;

        // Atualizar HUD do revive (Etapa 12)
        if (this.interface && this.interface.atualizarReviveHUD) {
            this.interface.atualizarReviveHUD(this.temRevive && !this.reviveUsado, 1);
        }

        // Criar mundo
        this.mundo = new Mundo(LARGURA_MUNDO, ALTURA_MUNDO);
        this.mundo.callbacks = this.callbacksUI;
        // Aplicar configuração de tremor de tela (Etapa 10)
        this.mundo.setTremorAtivo(this.save.configuracoes && this.save.configuracoes.tremorTela !== false);

        // Criar gerenciador de inimigos
        this.inimigos = new GerenciadorInimigos(LARGURA_MUNDO, ALTURA_MUNDO);
        this.inimigos.mundo = this.mundo; // Ref para chefes spawnarem partículas
        // Modo da partida (dificuldade e duração); ao retomar uma partida salva vale o modo dela
        var modo = (foto && foto.modo) ? foto.modo : this.lerModo();
        this.modo = modo;
        var extraMald = MALDICAO_DIFICULDADE[modo.dif] || 0;
        this.jogador.maldicao = (this.jogador.maldicao || 0) + extraMald;
        this.jogador.xpMult = (this.jogador.xpMult || 1) + extraMald * 0.08;
        this.tempoLimitePartida = modo.curta ? 6 * 60 : 12 * 60;
        this.inimigos.fracVel = [0.8, 0.88, 0.94][modo.dif] || 0.88; // inimigos comuns nunca passam desta fração da velocidade do herói
        this.inimigos.maldicao = this.jogador.maldicao || 0; // Maldição (loja + dificuldade): inimigos mais fortes e numerosos

        // Arma inicial do herói
        this.armas = [];
        this.adicionarArma(armaInicial);

        // Limpar projéteis
        this.projeteis = [];

        // Resetar ouro da partida
        this.ouroPartida = 0;

        // Resetar camera
        this.camera.w = this.canvas.width / ZOOM_JOGO;
        this.camera.h = this.canvas.height / ZOOM_JOGO;
        this.camera.x = this.jogador.x - this.camera.w / 2;
        this.camera.y = this.jogador.y - this.camera.h / 2;

        // Resetar tempo do loop para evitar dt grande/errado no primeiro frame
        this.ultimoTempo = performance.now();

        // Resetar flags de partida (Etapa 10)
        this.chefeFinalSpawnou = false;
        this.chefeFinalDerrotado = false;
        this.partidaFinalizada = false;
        this._progressoSalvo = false;
        // nova partida: zera os contadores do salvamento incremental
        this._ouroContado = 0; this._mortosContados = 0; this._tempoContado = 0; this._partidaContada = false;
        // Cada partida começa com chefe final aos 12 min; o modo infinito só vale
        // depois de vencer (botão "Continuar no Modo Infinito") ou se ativado nas configurações
        this.modoInfinito = !!(this.save.configuracoes && this.save.configuracoes.modoInfinitoAtivo);

        // Etapa 12: Resetar estado dos novos sistemas
        this.tempoProximoBau = 60; // 1 minuto
        this.bauPeriodicoAtivo = null;
        this.itensChao = [];
        this.rerollUsos = 2;
        this.skipUsos = 0;
        this.banirUsos = 1;
        this.statNiveis = {};
        this.opcoesBanidas = [];
        this.tempoProximoEvento = 75; // primeiro evento com 1min15; depois a cada 60-90 s
        this.eventoAtivo = null;
        this.eventoAvisoTimer = 0;
        this.eventoAvisoTexto = '';
        this.eventoProximoNome = null;
        this._ultimoEvento = null;
        this.luaSangue = 0;
        this.multiplicadorVidaInimigos = 1;
        this.danoAgrupado = {};

        this._fimDePartida = false;
        if (foto) this._aplicarFoto(foto, armaInicial);

        this.pausado = false;
        this.interface.setEstado('jogando');
        som.resume();
        this._esconderDica(); // limpa dica de partida anterior antes de decidir se mostra de novo

        // Focar canvas para entrada de teclado e mostrar joystick no celular
        this.canvas.focus();
        if (entrada && entrada.mostrarJoystick) {
            entrada.mostrarJoystick(true);
        }
        if (!foto) this._mostrarDicaInicial();
        else if (foto.levelup) this.interface.mostrarLevelUp(this.gerarOpcoesUpgrade(), this); // estava escolhendo melhoria
        this._atualizarBotoesZoom();
        this.salvarPartida();
    };

    // ============================================================
    // PARTIDA SALVA: guarda a partida em andamento no aparelho (a cada 5 s, ao pausar e ao sair da aba/app)
    // para o jogador voltar de onde parou. Inimigos, orbes e baús que estavam no chão não são guardados:
    // ao retomar, os inimigos nascem de novo e o herói fica invulnerável por 2,5 s.
    // ============================================================
    var CHAVE_PARTIDA = 'masmorra_partida';
    var CAMPOS_JOGADOR = ['x', 'y', 'vida', 'vidaMax', 'nivel', 'xp', 'xpProximo', 'ouro', 'inimigosMortos', 'tempoSobrevivido',
        'danoMult', 'velAtaqueMult', 'areaMult', 'projeteisExtra', 'penetracao', 'regenVida', 'velocidadeMult', 'sorteMult',
        'raioAtracaoXP', 'raioAtracaoOuro'];
    var CAMPOS_ARMA = ['nivel', 'danoBase', 'velocidadeBase', 'raioBase', 'intervaloBase', 'projeteisBase', 'maxAtingidos'];
    var CAMPOS_JOGO = ['ouroPartida', '_ouroContado', '_mortosContados', '_tempoContado', '_partidaContada', 'tempoProximoBau',
        'tempoProximoEvento', 'rerollUsos', 'skipUsos', 'banirUsos', 'reviveUsado', 'chefeFinalDerrotado',
        'armaEvoluidaPeloMenosUmaVez', 'uniaoFeitaPeloMenosUmaVez'];

    Jogo.prototype._partidaEmAndamento = function() {
        if (!this.jogador || !this.inimigos || this._fimDePartida) return false;
        if (this.chefeFinalDerrotado && !this.modoInfinito) return false; // venceu e não continuou
        return true;
    };

    Jogo.prototype.salvarPartida = function() {
        var est = this.interface.estado;
        if (est !== 'jogando' && est !== 'pausado' && est !== 'levelup') return;
        if (!this._partidaEmAndamento()) return;
        if (this.jogador.tempoSobrevivido < 5) return; // partida recém-começada: não vale guardar
        try {
            var j = this.jogador, f = { v: 1, t: Date.now(), heroi: j.heroiId, j: {}, g: {}, armas: [], passivos: [] };
            CAMPOS_JOGADOR.forEach(function(k) { f.j[k] = j[k]; });
            f.j.direcao = j.direcao;
            j.passivos.forEach(function(p) { f.passivos.push({ id: p.id, nivel: p.nivel }); });
            this.armas.forEach(function(a) {
                var o = { id: a.id };
                CAMPOS_ARMA.forEach(function(k) { o[k] = a[k]; });
                f.armas.push(o);
            });
            var self = this;
            CAMPOS_JOGO.forEach(function(k) { f.g[k] = self[k]; });
            f.g.opcoesBanidas = this.opcoesBanidas || [];
            f.g.statNiveis = this.statNiveis || {};
            f.g.modoInfinito = !!this.modoInfinito;
            // O chefe final em campo não é guardado: se a partida for retomada, ele nasce de novo
            f.g.chefeFinalSpawnou = this.chefeFinalDerrotado ? true : false;
            f.ini = { tempoDecorrido: this.inimigos.tempoDecorrido, chefesSpawnados: this.inimigos.chefesSpawnados };
            f.levelup = (est === 'levelup');
            f.modo = this.modo || { dif: 0, curta: false };
            localStorage.setItem(CHAVE_PARTIDA, JSON.stringify(f));
        } catch (e) { /* sem espaço ou modo privado: o jogo segue normal, só não guarda */ }
    };

    Jogo.prototype.lerPartidaSalva = function() {
        try {
            var bruto = localStorage.getItem(CHAVE_PARTIDA);
            if (!bruto) return null;
            var f = JSON.parse(bruto);
            if (!f || f.v !== 1 || !f.j || !f.g || !Array.isArray(f.armas) || f.armas.length === 0) return null;
            if (!(f.j.vida > 0) || !isFinite(f.j.x) || !isFinite(f.j.y) || !isFinite(f.j.tempoSobrevivido)) return null;
            if (!ARMAS_DISPONIVEIS[f.armas[0].id]) return null;
            return f;
        } catch (e) { return null; }
    };

    Jogo.prototype.apagarPartidaSalva = function() {
        try { localStorage.removeItem(CHAVE_PARTIDA); } catch (e) {}
    };

    // Passa para o salvamento permanente o que a partida guardada ainda não tinha rendido
    Jogo.prototype._bancarFoto = function(f) {
        var g = f.g, est = this.save.estatisticas;
        var ouro = Math.max(0, (g.ouroPartida || 0) - (g._ouroContado || 0));
        var mortos = Math.max(0, (f.j.inimigosMortos || 0) - (g._mortosContados || 0));
        var tempo = Math.max(0, (f.j.tempoSobrevivido || 0) - (g._tempoContado || 0));
        this.save.ouroTotal += ouro;
        if (!g._partidaContada) est.partidasJogadas++;
        est.tempoTotal += tempo;
        est.inimigosDerrotados += mortos;
        est.maiorNivel = Math.max(est.maiorNivel, f.j.nivel || 1);
        est.maiorTempo = Math.max(est.maiorTempo, f.j.tempoSobrevivido || 0);
        Salvamento.salvar(this.save);
    };

    Jogo.prototype._aplicarFoto = function(f, armaInicial) {
        var j = this.jogador, s = f.j, g = f.g;
        CAMPOS_JOGADOR.forEach(function(k) { if (typeof s[k] === 'number' && isFinite(s[k])) j[k] = s[k]; });
        j.direcao = (s.direcao | 0) & 3;
        j.vida = Math.min(j.vida, j.vidaMax);
        j.invencivelAte = 2500; // 2,5 s para se situar
        j.passivos = [];
        (f.passivos || []).forEach(function(p) {
            var def = PASSIVOS_DISPONIVEIS[p.id];
            if (!def || j.passivos.length >= 6) return;
            var ps = new Passivo(j, p.id, def); // os efeitos já estão nos números do herói salvos acima
            ps.nivel = Math.max(1, Math.min(ps.maxNivel, p.nivel | 0));
            j.passivos.push(ps);
        });
        this.armas = [];
        var self = this;
        f.armas.forEach(function(a) {
            var def = ARMAS_DISPONIVEIS[a.id];
            if (!def) return;
            var ar = new Arma(j, a.id, def.config);
            CAMPOS_ARMA.forEach(function(k) { if (typeof a[k] === 'number' && isFinite(a[k])) ar[k] = a[k]; });
            self.armas.push(ar);
        });
        if (this.armas.length === 0) this.adicionarArma(armaInicial);
        CAMPOS_JOGO.forEach(function(k) { if (g[k] !== undefined) self[k] = g[k]; });
        this.opcoesBanidas = Array.isArray(g.opcoesBanidas) ? g.opcoesBanidas : [];
        this.statNiveis = g.statNiveis || {};
        this.modoInfinito = !!g.modoInfinito;
        this.chefeFinalSpawnou = !!g.chefeFinalSpawnou;
        this.chefeFinalDerrotado = !!g.chefeFinalDerrotado;
        if (f.ini) {
            this.inimigos.tempoDecorrido = f.ini.tempoDecorrido || 0;
            this.inimigos.chefesSpawnados = f.ini.chefesSpawnados || 0;
        }
        this.tempoProximoEvento = Math.max(8, this.tempoProximoEvento || 60); // não cai evento no susto logo ao voltar
        this.camera.w = this.canvas.width / ZOOM_JOGO;
        this.camera.h = this.canvas.height / ZOOM_JOGO;
        this.camera.x = j.x - this.camera.w / 2;
        this.camera.y = j.y - this.camera.h / 2;
    };

    // ============================================================
    // MODO DA PARTIDA: dificuldade (Normal / Difícil / Pesadelo) e duração (12 min ou 6 min). Guardado em masmorra_modo.
    // Difícil e Pesadelo somam níveis de Maldição (inimigos mais fortes e numerosos) e dão mais XP.
    // Partida curta: chefe final aos 6 min e a dificuldade sobe no dobro do ritmo.
    // ============================================================
    var NOMES_DIFICULDADE = ['Normal', 'Difícil', 'Pesadelo'];
    var MALDICAO_DIFICULDADE = [1, 3, 5]; // (com 7 níveis o bot morria aos 27 s; Pesadelo + Maldição da loja soma, então ficou mais suave)

    Jogo.prototype.lerModo = function() {
        try {
            var m = JSON.parse(localStorage.getItem('masmorra_modo'));
            if (m && m.dif >= 1 && m.dif <= 2) return { dif: m.dif | 0, curta: false }; // opção de duração removida (sempre 12 min); modo Normal removido (0 vira Difícil)
        } catch (e) {}
        return { dif: 1, curta: false };
    };

    Jogo.prototype.trocarModo = function(campo) {
        var m = this.lerModo();
        if (campo === 'dif') m.dif = (m.dif === 1) ? 2 : 1; else m.curta = !m.curta;
        try { localStorage.setItem('masmorra_modo', JSON.stringify(m)); } catch (e) {}
        this.atualizarBotoesModo();
    };

    Jogo.prototype.atualizarBotoesModo = function() {
        var m = this.lerModo();
        var d = document.getElementById('btn-dificuldade'), t = document.getElementById('btn-duracao');
        if (d) d.textContent = 'Dificuldade: ' + NOMES_DIFICULDADE[m.dif];
        if (t) t.textContent = 'Duração: ' + (m.curta ? '6 min' : '12 min');
    };

    // Texto do botão "Continuar partida" no menu inicial
    Jogo.prototype.atualizarBotaoContinuar = function() {
        this.atualizarBotoesModo();
        var f = this.lerPartidaSalva();
        var bC = document.getElementById('btn-continuar-partida');
        var bN = document.getElementById('btn-iniciar');
        if (bC) {
            if (f) {
                var seg = Math.floor(f.j.tempoSobrevivido), mm = Math.floor(seg / 60), ss = seg % 60;
                bC.textContent = '▶ Continuar partida (Nv. ' + f.j.nivel + ' · ' + (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss + ')';
                bC.classList.remove('hidden');
            } else {
                bC.classList.add('hidden');
            }
        }
        if (bN) bN.textContent = f ? 'Novo Jogo' : 'Iniciar Jogo';
    };

    Jogo.prototype.continuarPartidaSalva = function() {
        var f = this.lerPartidaSalva();
        if (f) this.iniciarJogo(f);
        else this.atualizarBotaoContinuar();
    };

    // ============================================================
    // ZOOM da câmera (botões 🔍, roda do mouse e teclas + / -)
    // ============================================================
    Jogo.prototype.mudarZoom = function(passo) {
        var i = ZOOMS_VALIDOS.indexOf(ZOOM_JOGO);
        if (i < 0) i = 2;
        i = Math.max(0, Math.min(ZOOMS_VALIDOS.length - 1, i + passo));
        ZOOM_JOGO = ZOOMS_VALIDOS[i];
        try { localStorage.setItem('masmorra_zoom', String(ZOOM_JOGO)); } catch (e) {}
        this.camera.w = this.canvas.width / ZOOM_JOGO;
        this.camera.h = this.canvas.height / ZOOM_JOGO;
        if (this.jogador) {
            this.camera.x = Math.max(0, Math.min(LARGURA_MUNDO - this.camera.w, this.jogador.x - this.camera.w / 2));
            this.camera.y = Math.max(0, Math.min(ALTURA_MUNDO - this.camera.h, this.jogador.y - this.camera.h / 2));
        }
        this._atualizarBotoesZoom();
    };

    Jogo.prototype._atualizarBotoesZoom = function() {
        var i = ZOOMS_VALIDOS.indexOf(ZOOM_JOGO);
        var mais = document.getElementById('btn-zoom-mais'), menos = document.getElementById('btn-zoom-menos');
        if (mais) mais.style.opacity = (i >= ZOOMS_VALIDOS.length - 1) ? '0.35' : '';
        if (menos) menos.style.opacity = (i <= 0) ? '0.35' : '';
    };

    // Dica da primeira partida: aparece uma vez só (some sozinha ou ao subir de nível)
    Jogo.prototype._mostrarDicaInicial = function() {
        var el = document.getElementById('dica-inicial');
        if (!el) return;
        var visto = false;
        try { visto = !!localStorage.getItem('masmorra_dica'); } catch (e) {}
        if (visto) { el.classList.add('hidden'); return; }
        var toque = entrada && entrada.isTouchDevice && entrada.isTouchDevice();
        el.innerHTML = (toque
            ? '<b>Toque e arraste</b> em qualquer lugar da tela para andar.'
            : 'Ande com <b>WASD</b> ou as <b>setas</b>.') +
            '<br>As armas atiram sozinhas. Colete os <b>cristais azuis</b> para subir de nível e escolher melhorias.';
        el.classList.remove('hidden');
        var self = this;
        clearTimeout(this._dicaTimer);
        this._dicaTimer = setTimeout(function() { self._esconderDica(); }, 5000);
        // some logo depois do primeiro movimento ou toque do jogador
        var aoMexer = function() {
            document.removeEventListener('keydown', aoMexer); document.removeEventListener('touchstart', aoMexer); document.removeEventListener('mousedown', aoMexer);
            clearTimeout(self._dicaTimer);
            self._dicaTimer = setTimeout(function() { self._esconderDica(); }, 1500);
        };
        document.addEventListener('keydown', aoMexer); document.addEventListener('touchstart', aoMexer); document.addEventListener('mousedown', aoMexer);
    };

    Jogo.prototype._esconderDica = function() {
        var el = document.getElementById('dica-inicial');
        if (el && !el.classList.contains('hidden')) {
            el.classList.add('hidden');
            try { localStorage.setItem('masmorra_dica', '1'); } catch (e) {}
        }
        clearTimeout(this._dicaTimer);
    };

    Jogo.prototype.reiniciarJogo = function() {
        // Reiniciar abandona a partida atual: o ouro dela entra no total e a partida guardada é descartada
        if (this._partidaEmAndamento()) this._salvarProgresso();
        this.apagarPartidaSalva();
        this.iniciarJogo();
    };

    Jogo.prototype.voltarMenu = function() {
        // Salvar progresso ao voltar ao menu
        this._salvarProgresso();
        this.salvarPartida(); // sair da partida pelo menu de pausa não perde a partida: ela vira "Continuar partida"
        this.interface.setEstado('inicio');
        this.interface.atualizarLoja(this.save);
        // Esconder joystick ao voltar ao menu
        if (entrada && entrada.mostrarJoystick) {
            entrada.mostrarJoystick(false);
        }
    };

    Jogo.prototype._salvarProgresso = function() {
        // Sem partida em andamento (ex.: Voltar nas configurações) ou já salvo: não faz nada.
        // Evita contar o ouro em dobro (game over + voltar ao menu).
        if (!this.jogador) return;
        // Salvamento incremental: só conta o que ainda não foi contado (vitória + modo infinito + game over não duplicam)
        var ouroNovo = this.ouroPartida - (this._ouroContado || 0);
        var mortosNovos = this.jogador.inimigosMortos - (this._mortosContados || 0);
        var tempoNovo = this.jogador.tempoSobrevivido - (this._tempoContado || 0);
        if (ouroNovo <= 0 && mortosNovos <= 0 && tempoNovo <= 0.5 && this._partidaContada) return;
        this._ouroContado = this.ouroPartida;
        this._mortosContados = this.jogador.inimigosMortos;
        this._tempoContado = this.jogador.tempoSobrevivido;
        // Adicionar ouro da partida ao total
        this.save.ouroTotal += Math.max(0, ouroNovo);
        // Atualizar estatísticas
        if (!this._partidaContada) { this.save.estatisticas.partidasJogadas++; this._partidaContada = true; }
        this.save.estatisticas.tempoTotal += Math.max(0, tempoNovo);
        this.save.estatisticas.inimigosDerrotados += Math.max(0, mortosNovos);
        this.save.estatisticas.maiorNivel = Math.max(this.save.estatisticas.maiorNivel, this.jogador.nivel);
        this.save.estatisticas.maiorTempo = Math.max(this.save.estatisticas.maiorTempo, this.jogador.tempoSobrevivido);
        Salvamento.salvar(this.save);
    };

    Jogo.prototype.pausar = function() {
        if (this.interface.estado === 'jogando') {
            this.pausado = true;
            this.interface.setEstado('pausado');
            if (entrada && entrada.mostrarJoystick) {
                entrada.mostrarJoystick(false);
            }
            this.salvarPartida();
        }
    };

    Jogo.prototype.continuar = function() {
        if (this.interface.estado === 'pausado') {
            this.pausado = false;
            this.interface.setEstado('jogando');
            this.ultimoTempo = performance.now();
            this.canvas.focus();
            if (entrada && entrada.mostrarJoystick) {
                entrada.mostrarJoystick(true);
            }
        }
    };

    Jogo.prototype.adicionarArma = function(id) {
        var def = ARMAS_DISPONIVEIS[id];
        if (def) {
            var jaTem = this.armas.some(function(a) {
                return a.id === id || (a.evolucao && a.evolucao.novaArma === id);
            });
            if (!jaTem) {
                this.armas.push(new Arma(this.jogador, id, def.config));
            }
        }
    };

    Jogo.prototype.verificarEvolucoes = function() {
        var self = this;
        this.armas.forEach(function(arma) {
            if (arma.podeEvoluir()) {
                var evo = arma.getEvolucao();
                if (evo && !self.armas.some(function(a) { return a.id === evo.novaArma; })) {
                    var idx = self.armas.indexOf(arma);
                    if (idx >= 0) {
                        var novaArma = new Arma(self.jogador, evo.novaArma, ARMAS_DISPONIVEIS[evo.novaArma].config);
                        novaArma.nivel = arma.nivel;
                        self.armas[idx] = novaArma;
                        if (self.mundo) {
                            self.mundo.adicionarParticula(self.jogador.x, self.jogador.y - 30, 'xp', 'EVOLUÇÃO: ' + evo.nome);
                        }
                    }
                }
            }
        });
    };

    Jogo.prototype.gerarOpcoesUpgrade = function() {
        var opcoes = [];

        var stats = [
            { id: 'dano', nome: 'Força Bruta', desc: '+20% Dano', tipo: 'dano', valor: 0.2, peso: 3 },
            { id: 'velAtaque', nome: 'Mãos Rápidas', desc: '+15% Vel. Ataque', tipo: 'velAtaque', valor: 0.15, peso: 3 },
            { id: 'area', nome: 'Alcance Amplo', desc: '+20% Área', tipo: 'area', valor: 0.2, peso: 3 },
            { id: 'projeteis', nome: 'Tiro Múltiplo', desc: '+1 Projétil', tipo: 'projeteis', valor: 1, peso: 2 },
            { id: 'penetracao', nome: 'Perfuração', desc: '+1 Penetração', tipo: 'penetracao', valor: 1, peso: 2 },
            { id: 'vidaMax', nome: 'Vitalidade', desc: '+25 Vida Máx', tipo: 'vidaMax', valor: 25, peso: 3 },
            { id: 'regen', nome: 'Regeneração', desc: '+1.5 Vida/s', tipo: 'regen', valor: 1.5, peso: 2 },
            { id: 'velocidade', nome: 'Pés Ligeiros', desc: '+15% Velocidade', tipo: 'velocidade', valor: 0.15, peso: 2 },
            { id: 'sorte', nome: 'Sorte', desc: '+15% Crítico/Ouro/XP', tipo: 'sorte', valor: 0.15, peso: 1 },
            { id: 'imaXP', nome: 'Ímã de XP', desc: '+30 Raio Atração XP/Ouro', tipo: 'imaXP', valor: 30, peso: 1 },
        ];

        // opcoesBanidas é zerado só no início da partida (não aqui)
        if (!this.opcoesBanidas) this.opcoesBanidas = [];

        var self = this;

        // 1. Melhorias de armas existentes
        this.armas.forEach(function(arma) {
            // Evolução comum (arma no nível de evolução): ⭐ aparece com prioridade
            if (arma.evolucao && arma.nivel >= arma.evolucao.nivel) {
                opcoes.push({
                    id: 'arma_' + arma.id + '_evo',
                    nome: '⭐ Evoluir: ' + arma.evolucao.nome,
                    desc: arma.nome + ' vira ' + arma.evolucao.nome + ' (' + ARMAS_DISPONIVEIS[arma.evolucao.novaArma].desc + ')',
                    tipo: 'arma_evoluir',
                    armaId: arma.id,
                    valor: 0,
                    peso: 6
                });
            }
            if (arma.nivel < arma.maxNivel) {
                var pDano = Math.max(1, Math.ceil(arma.danoBase * 0.3));
                var pVel = Math.max(10, Math.ceil(arma.velocidadeBase * 0.15));
                var pRaio = Math.max(1, Math.ceil(arma.raioBase * 0.25));
                var lv = ' (Nv.' + arma.nivel + '→' + (arma.nivel + 1) + ')';
                var melhorias = [
                    { id: 'arma_' + arma.id + '_dano', nome: arma.nome + ' · Dano', desc: 'Dano da arma +' + pDano + lv, tipo: 'arma_dano', armaId: arma.id, valor: pDano, peso: 2 },
                    { id: 'arma_' + arma.id + '_cd', nome: arma.nome + ' · Cadência', desc: 'Atira 13% mais rápido' + lv, tipo: 'arma_intervalo', armaId: arma.id, valor: 0.13, peso: 2 },
                    { id: 'arma_' + arma.id + '_raio', nome: arma.nome + ' · Tamanho', desc: 'Projétil maior (+' + pRaio + ')' + lv, tipo: 'arma_raio', armaId: arma.id, valor: pRaio, peso: 1 },
                ];
                if (arma.velocidadeBase > 0) {
                    melhorias.push({ id: 'arma_' + arma.id + '_vel', nome: arma.nome + ' · Velocidade', desc: 'Projétil mais rápido (+' + pVel + ')' + lv, tipo: 'arma_velocidade', armaId: arma.id, valor: pVel, peso: 1 });
                }
                // Dica de união: se arma no nível máximo, mostrar qual passivo precisa
                if (arma.nivel >= arma.maxNivel && arma.config.passivoEvolucao) {
                    var passivoDef = PASSIVOS_DISPONIVEIS[arma.config.passivoEvolucao];
                    if (passivoDef) {
                        melhorias.push({
                            id: 'dica_uniao_' + arma.id,
                            nome: '💡 Dica: ' + arma.nome,
                            desc: 'Com ' + passivoDef.nome + ' (Nv.' + self.jogador.getNivelPassivo(arma.config.passivoEvolucao) + '/5) → Evolução de União!',
                            tipo: 'dica_uniao',
                            armaId: arma.id,
                            passivoId: arma.config.passivoEvolucao,
                            valor: 0,
                            peso: 0 // Não entra no pool aleatório, só adicionado se houver espaço
                        });
                    }
                }
                opcoes.push.apply(opcoes, melhorias);
            }
        });

        // 2. Novas armas desbloqueáveis
        var armasDesbloqueaveis = ['fogo', 'raio', 'veneno', 'sagrado', 'sombras', 'trovao', 'vento', 'flecha', 'orbita', 'aura', 'corte', 'basica'];
        armasDesbloqueaveis.forEach(function(id) {
            var def = ARMAS_DISPONIVEIS[id];
            if (def && !self.armas.some(function(a) { return a.id === id || (a.evolucao && a.evolucao.novaArma === id); })) {
                opcoes.push({
                    id: 'nova_' + id,
                    nome: 'Nova: ' + def.nome,
                    desc: def.desc,
                    tipo: 'novaArma',
                    armaId: id,
                    valor: 0,
                    peso: 2
                });
            }
        });

        // 3. Itens passivos (novo - Etapa 8)
        var passivosDisponiveis = Object.keys(PASSIVOS_DISPONIVEIS);
        passivosDisponiveis.forEach(function(passivoId) {
            var def = PASSIVOS_DISPONIVEIS[passivoId];
            var jaTem = self.jogador.passivos.some(function(p) { return p.id === passivoId; });
            var nivelAtual = self.jogador.getNivelPassivo(passivoId);

            if (!jaTem && self.jogador.passivos.length < 6) {
                // Novo passivo
                opcoes.push({
                    id: 'passivo_novo_' + passivoId,
                    nome: '📦 ' + def.nome,
                    desc: def.desc + ' (' + Passivo.prototype.getDescricaoNivel.call({nivel:1, maxNivel:5, valorBase:def.valorBase, valorPorNivel:def.valorPorNivel, tipo:def.tipo}) + ') | Combina com: ' + (ARMAS_DISPONIVEIS[def.armaEvolucao] ? ARMAS_DISPONIVEIS[def.armaEvolucao].nome : '?'),
                    tipo: 'passivo_novo',
                    passivoId: passivoId,
                    valor: 0,
                    peso: 2
                });
            } else if (jaTem && nivelAtual < 5) {
                // Melhorar passivo existente
                opcoes.push({
                    id: 'passivo_up_' + passivoId,
                    nome: '⬆ ' + def.nome + ' ' + (nivelAtual + 1),
                    desc: 'Melhora: ' + Passivo.prototype.getDescricaoNivel.call({nivel:nivelAtual, maxNivel:5, valorBase:def.valorBase, valorPorNivel:def.valorPorNivel, tipo:def.tipo}) + ' | Combina com: ' + (ARMAS_DISPONIVEIS[def.armaEvolucao] ? ARMAS_DISPONIVEIS[def.armaEvolucao].nome : '?'),
                    tipo: 'passivo_melhorar',
                    passivoId: passivoId,
                    valor: 0,
                    peso: 2
                });
            }
        });

        // 4. EVOLUÇÕES DE UNIÃO (Arma Nv.Máx + Passivo) - Opção Dourada Especial
        this.armas.forEach(function(arma) {
            if (arma.nivel >= arma.maxNivel && arma.config.passivoEvolucao) {
                var passivoId = arma.config.passivoEvolucao;
                var temPassivo = self.jogador.temPassivo(passivoId) && self.jogador.getNivelPassivo(passivoId) >= 3; // união só com o passivo no nível 3 ou mais
                var uniaoId = arma.id + 'Uniao'; // ex: basicaUniao -> laminaVazioUniao

                // Verificar se a união existe nas armas disponíveis
                var uniaoDef = null;
                var uniaoChave = null; // a chave do ARMAS_DISPONIVEIS é o id (as definições não têm campo id)
                for (var key in ARMAS_DISPONIVEIS) {
                    if (ARMAS_DISPONIVEIS[key].config && ARMAS_DISPONIVEIS[key].config.uniao &&
                        ARMAS_DISPONIVEIS[key].config.armaBase === arma.id &&
                        ARMAS_DISPONIVEIS[key].config.passivoRequerido === passivoId) {
                        uniaoDef = ARMAS_DISPONIVEIS[key];
                        uniaoChave = key;
                        break;
                    }
                }

                if (temPassivo && uniaoDef && !self.armas.some(function(a) { return a.id === uniaoChave || (a.config && a.config.uniao && a.config.armaBase === arma.id); })) {
                    // OPÇÃO DOURADA ESPECIAL - Evolução de União!
                    opcoes.push({
                        id: 'uniao_' + arma.id,
                        nome: '✨✨ ' + uniaoDef.nome + ' ✨✨',
                        desc: 'EVOLUÇÃO DE UNIÃO! ' + (arma.nome || (ARMAS_DISPONIVEIS[arma.id] && ARMAS_DISPONIVEIS[arma.id].nome) || arma.id) + ' (Nv.' + arma.nivel + ') + ' + PASSIVOS_DISPONIVEIS[passivoId].nome + ' → ' + uniaoDef.desc,
                        tipo: 'uniao_evolucao',
                        armaId: arma.id,
                        passivoId: passivoId,
                        uniaoId: uniaoChave,
                        valor: 0,
                        peso: 5, // Peso alto para aparecer com prioridade
                        dourado: true
                    });
                } else if (!temPassivo && uniaoDef) {
                    // Dica: mostrar que precisa do passivo
                    opcoes.push({
                        id: 'dica_uniao_ativa_' + arma.id,
                        nome: '🔒 ' + uniaoDef.nome,
                        desc: 'Requer: ' + arma.nome + ' (Nv.' + arma.maxNivel + ') + ' + PASSIVOS_DISPONIVEIS[passivoId].nome + ' (Nv.3 ou mais)',
                        tipo: 'dica_uniao_bloqueada',
                        armaId: arma.id,
                        passivoId: passivoId,
                        valor: 0,
                        peso: 0
                    });
                }
            }
        });

        // 5. Melhorias gerais do herói (com limite de acúmulo para não ficar absurdo)
        var limitesStat = { dano: 6, velAtaque: 6, area: 5, projeteis: 3, penetracao: 3, vidaMax: 8, regen: 5, velocidade: 4, sorte: 5, imaXP: 4 };
        if (!this.statNiveis) this.statNiveis = {};
        stats.forEach(function(s) {
            var n = self.statNiveis[s.id] || 0;
            if (n >= (limitesStat[s.id] || 5)) return;
            var copia = Object.assign({}, s);
            copia.id = 'stat_' + s.id;
            copia.nome = '🔹 ' + s.nome;
            copia.desc = s.desc + ' (Nv.' + n + '→' + (n + 1) + ' de ' + (limitesStat[s.id] || 5) + ')';
            opcoes.push(copia);
        });

        // Seleção ponderada de 3 opções únicas
        var selecionadas = [];
        var pool = [];
        opcoes.forEach(function(o) {
            if (o.peso > 0) {
                for (var i = 0; i < o.peso; i++) pool.push(o);
            }
        });

        // Embaralhar pool
        for (var i = pool.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var temp = pool[i];
            pool[i] = pool[j];
            pool[j] = temp;
        }

        var idsUsados = new Set();
        for (var i = 0; i < pool.length && selecionadas.length < 3; i++) {
            if (!idsUsados.has(pool[i].id) && this.opcoesBanidas.indexOf(pool[i].id) === -1) {
                idsUsados.add(pool[i].id);
                var copia = Object.assign({}, pool[i]);
                delete copia.peso;
                selecionadas.push(copia);
            }
        }

        // Evoluções (comum ou de união) sempre aparecem quando disponíveis (a não ser que tenham sido banidas)
        var prioritarias = opcoes.filter(function(o) {
            return (o.tipo === 'arma_evoluir' || o.tipo === 'uniao_evolucao') && self.opcoesBanidas.indexOf(o.id) === -1;
        });
        prioritarias.forEach(function(pri) {
            if (selecionadas.some(function(s) { return s.id === pri.id; })) return;
            var copiaPri = Object.assign({}, pri);
            delete copiaPri.peso;
            // troca a última opção que não seja outra evolução
            for (var k = selecionadas.length - 1; k >= 0; k--) {
                if (selecionadas[k].tipo !== 'arma_evoluir' && selecionadas[k].tipo !== 'uniao_evolucao') {
                    selecionadas[k] = copiaPri;
                    return;
                }
            }
            if (selecionadas.length < 3) selecionadas.push(copiaPri);
        });

        // Preencher com fallbacks se necessário
        while (selecionadas.length < 3) {
            var fallback = stats[Math.floor(Math.random() * stats.length)];
            var copia = Object.assign({}, fallback);
            delete copia.peso;
            selecionadas.push(copia);
        }

        return selecionadas;
    };

    Jogo.prototype.aplicarUpgrade = function(upgrade) {
        // Upgrades de stats do jogador
        if (['dano', 'velAtaque', 'area', 'projeteis', 'penetracao', 'vidaMax', 'regen', 'velocidade', 'sorte', 'imaXP'].indexOf(upgrade.tipo) >= 0) {
            this.jogador.aplicarUpgrade(upgrade);
            if (!this.statNiveis) this.statNiveis = {};
            this.statNiveis[upgrade.tipo] = (this.statNiveis[upgrade.tipo] || 0) + 1;
            if (this.mundo) this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', upgrade.nome.replace('🔹 ', '') + '!');
        }
        // Melhorias de arma
        else if (upgrade.tipo.indexOf('arma_') === 0) {
            var arma = this.armas.find(function(a) { return a.id === upgrade.armaId; });
            if (arma) {
                var tipoMelhoria = upgrade.tipo.replace('arma_', '');
                if (tipoMelhoria === 'evoluir' && arma.evolucao && arma.nivel >= arma.evolucao.nivel) {
                    var evo = arma.evolucao;
                    var idx = this.armas.indexOf(arma);
                    var novaArma = new Arma(this.jogador, evo.novaArma, ARMAS_DISPONIVEIS[evo.novaArma].config);
                    novaArma.nivel = arma.nivel;
                    this.armas[idx] = novaArma;
                    this.armaEvoluidaPeloMenosUmaVez = true; // Conquista
                    if (this.mundo) {
                        this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', 'EVOLUÍDO: ' + evo.nome);
                    }
                    this.mundo.screenShake(8, 0.3);
                    if (this.som) this.som.evolucao();
                } else {
                    arma.melhorar(tipoMelhoria, upgrade.valor);
                    if (this.mundo) {
                        this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', arma.nome + ' melhorada!');
                    }
                }
            }
        }
        // Nova arma
        else if (upgrade.tipo === 'novaArma') {
            this.adicionarArma(upgrade.armaId);
            if (this.mundo) {
                this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', 'NOVA ARMA: ' + ARMAS_DISPONIVEIS[upgrade.armaId].nome);
            }
            this.mundo.screenShake(10, 0.4);
        }
        // NOVO: Passivos (Etapa 8)
        else if (upgrade.tipo === 'passivo_novo') {
            var def = PASSIVOS_DISPONIVEIS[upgrade.passivoId];
            if (def && this.jogador.passivos.length < 6) {
                var passivo = new Passivo(this.jogador, upgrade.passivoId, def);
                this.jogador.adicionarPassivo(passivo);
                if (this.mundo) {
                    this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', 'NOVO PASSIVO: ' + def.nome);
                }
                this.mundo.screenShake(6, 0.25);
            }
        }
        else if (upgrade.tipo === 'passivo_melhorar') {
            if (this.jogador.melhorarPassivo(upgrade.passivoId)) {
                var def = PASSIVOS_DISPONIVEIS[upgrade.passivoId];
                var passivo = this.jogador.passivos.find(function(p) { return p.id === upgrade.passivoId; });
                if (this.mundo) {
                    this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', def.nome + ' melhorado para Nv.' + passivo.nivel + '!');
                }
                this.mundo.screenShake(4, 0.2);
            }
        }
        // EVOLUÇÃO DE UNIÃO (Dourada!)
        else if (upgrade.tipo === 'uniao_evolucao') {
            this._aplicarUniaoEvolucao(upgrade);
        }
        // Dicas não fazem nada (são informativas)
        else if (upgrade.tipo.indexOf('dica_') === 0) {
            // Não faz nada, apenas informativo
        }
    };

    Jogo.prototype._aplicarUniaoEvolucao = function(upgrade) {
        var arma = this.armas.find(function(a) { return a.id === upgrade.armaId; });
        if (!arma) return;

        var uniaoDef = ARMAS_DISPONIVEIS[upgrade.uniaoId];
        if (!uniaoDef) return;

        // Substituir a arma pela versão de união
        var idx = this.armas.indexOf(arma);
        var novaArma = new Arma(this.jogador, upgrade.uniaoId, uniaoDef.config);
        novaArma.nivel = 1; // União começa no nível 1 (já é poder máximo)
        this.armas[idx] = novaArma;

        // Registrar conquista e save
        this.uniaoFeitaPeloMenosUmaVez = true;
        if (this.save.evolucoesDesbloqueadas.indexOf(upgrade.uniaoId) === -1) {
            this.save.evolucoesDesbloqueadas.push(upgrade.uniaoId);
            Salvamento.salvar(this.save);
        }

        // Efeitos visuais e sonoros MARRANTES
        if (this.mundo) {
            // Flash de tela dourado
            this.mundo.flashDourado(0.5);
            // Screen shake forte
            this.mundo.screenShake(15, 0.6);
            // Partícula especial
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 40, 'xp', '✨ EVOLUÇÃO DE UNIÃO: ' + uniaoDef.nome + ' ✨');
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 60, 'critico', '🌟 ARMA + PASSIVO = PODER SUPREMO 🌟');
        }
        if (this.som) {
            this.som.evolucao();
        }
    };

    Jogo.prototype.aoMatarInimigo = function(inimigo, som) {
        this.jogador.inimigosMortos++;
        var subiu = false;
        // Estouro da morte: faíscas em todas as direções + anel branco curto
        if (this.mundo && this.mundo.faiscar) {
            this.mundo.faiscar(inimigo.x, inimigo.y, undefined, inimigo.ehChefe ? 24 : 9, '#ffffff', inimigo.ehChefe ? 260 : 170, 3);
            if (!inimigo.ehChefe && this.mundo.adicionarEfeito) this.mundo.adicionarEfeito({ tipo: 'anel', x: inimigo.x, y: inimigo.y, r: inimigo.raio * 1.4, cor: '#ffffff' });
        }
        // Economia (a loja inteira custa ~65 mil): chefes valem 15% da tabela; inimigos comuns 40%, com
        // arredondamento sorteado (um morcego dá 0 ou 1; um orc dá ~2), assim inimigos mais fortes pagam mais.
        var fatorOuro = inimigo.ehChefe ? 0.12 : 0.22; // (era 0.15/0.28; reduzido junto com a alta de preços da loja)
        var bonusDificuldade = [1, 1.15, 1.4][(this.modo && this.modo.dif) || 0]; // Difícil +15%, Pesadelo +40% de ouro
        var ouroBruto = inimigo.ouro * fatorOuro * bonusDificuldade;
        var ouroDrop = Math.floor(ouroBruto) + (Math.random() < ouroBruto - Math.floor(ouroBruto) ? 1 : 0);
        this.jogador.ganharOuro(ouroDrop);
        this.ouroPartida += ouroDrop; // Acumular ouro da partida

        if (inimigo.ehChefe) {
            this.save.estatisticas.chefesDerrotados++;
            // Verifica conquista "derrotou chefe sem dano"
            if (this.derrotouChefeSemDano && this.chefeAtual === inimigo) {
                // Conquista será verificada no _verificarConquistas
            }
            this.chefeAtual = null;
            this.vidaChefeInicio = 0;
            if (som && som.ativo) som.musica('jogo'); // volta ao tema normal
        }

        if (som) {
            som.inimigoMorte();
            if (ouroDrop > 0) som.ouro();
        }

        if (this.mundo) {
            this.mundo.spawnarXP(inimigo.x, inimigo.y, inimigo.xp * (this.luaSangue > 0 ? 2 : 1)); // Lua de Sangue: XP em dobro
            if (ouroDrop > 0) {
                this.mundo.spawnarOuro(inimigo.x, inimigo.y, ouroDrop);
                this.mundo.adicionarParticula(inimigo.x, inimigo.y - 15, 'ouro', '+' + ouroDrop);
            }
            this.mundo.adicionarParticula(inimigo.x, inimigo.y, 'xp', '+' + inimigo.xp);
            if (inimigo.ehChefe) {
                this.mundo.screenShake(15, 0.5);
            } else if (inimigo.tipo === 'elite' || inimigo.tipo === 'tanque' || (inimigo.tipo && inimigo.tipo.indexOf('elite_') === 0)) {
                this.mundo.screenShake(5, 0.15);
            }
        }

        // Etapa 12: Dropar baú de elites e chefes
        var ehElite = inimigo.tipo && (inimigo.tipo === 'elite' || inimigo.tipo.indexOf('elite_') === 0);
        if (inimigo.ehChefe || (ehElite && Math.random() < 0.35)) { // chefe sempre; elite 35%
            var bau = new Bau(inimigo.x, inimigo.y, 'normal');
            this.mundo.baus.push(bau);
            if (this.mundo) {
                this.mundo.adicionarParticula(inimigo.x, inimigo.y - 30, 'xp', '📦 Baú!');
            }
        }

        // Etapa 12: Chance de dropar item no chão (raro - 5% base, maior para elites/chefes)
        var chanceItem = 0.05; // 5% base
        if (ehElite) chanceItem = 0.25; // 25% para elites
        if (inimigo.ehChefe) chanceItem = 0.5; // 50% para chefes
        // Pão garantido: com a vida abaixo de 60% e 90 s sem pão, cada morte tem 8% de soltar um (cura sem facilitar)
        var jog = this.jogador;
        if (jog && jog.vida < jog.vidaMax * 0.5 && (jog.tempoSobrevivido - (this._ultimoPao || 0)) >= 90 && Math.random() < 0.05) {
            this._spawnarItemChao(inimigo.x, inimigo.y, 'pao');
        } else if (Math.random() < chanceItem) {
            this._spawnarItemChao(inimigo.x, inimigo.y);
        }

        // Etapa 12: Elite death orb explosion
        if (ehElite) {
            this._explodirOrbsElite(inimigo);
        }

        if (subiu) {
            var opcoes = this.gerarOpcoesUpgrade();
            this.interface.mostrarLevelUp(opcoes, this);
        }
    };

    Jogo.prototype.aoDanificarInimigo = function(inimigo, dano, critico) {
        // Etapa 12: Adicionar ao sistema de dano agrupado (0.2s por inimigo)
        this._adicionarDanoAgrupado(inimigo, dano, critico);

        // Faíscas de acerto saindo na direção do recuo (mais e douradas no crítico)
        if (this.mundo && this.mundo.faiscar) {
            var fang = (inimigo._kx || inimigo._ky) ? Math.atan2(inimigo._ky, inimigo._kx) : undefined;
            this.mundo.faiscar(inimigo.x, inimigo.y - inimigo.raio * 0.3, fang, critico ? 7 : 3, critico ? '#ffd84a' : '#ffffff', critico ? 190 : 140, critico ? 4 : 3);
        }

        if (this.mundo && critico) {
            this.mundo.screenShake(3, 0.1);
        }
    };

    Jogo.prototype.aoColidirJogador = function(inimigo) {
        var morto = this.jogador.receberDano(inimigo.dano, this.mundo);
        if (som) som.dano();

        // Se tomou dano de um chefe, marca que não conseguiu a conquista "sem dano"
        if (inimigo && inimigo.ehChefe && this.chefeAtual === inimigo) {
            this.derrotouChefeSemDano = false;
        }

        if (this.mundo) {
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 10, 'dano', '-' + inimigo.dano);
            this.mundo.screenShake(6, 0.2);
        }

        if (morto) {
            this.gameOver();
        }
    };

    Jogo.prototype.aoChefeSpawnou = function(chefe) {
        this.chefeAtual = chefe;
        this.vidaChefeInicio = chefe.vida;
        this.derrotouChefeSemDano = true; // Assume que não tomou dano até provar o contrário
        if (som && som.ativo) som.musica('chefe'); // tema do chefe
    };

    Jogo.prototype._verificarConquistas = function() {
        var novas = Conquistas.verificarTodas(this.save, this.save.estatisticas, this);
        if (novas.length > 0) {
            Salvamento.salvar(this.save);
            // Feedback visual para novas conquistas
            for (var i = 0; i < novas.length; i++) {
                if (this.mundo) {
                    this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 50, 'xp', '🏆 ' + novas[i].nome + '!');
                }
                if (this.som) this.som.nivelUp(); // Reutiliza som de level up
                // Toast de conquista (Etapa 11)
                if (this.interface && this.interface.mostrarToastConquista) {
                    this.interface.mostrarToastConquista(novas[i]);
                }
            }
            // Se menu de conquistas estiver aberto, atualiza
            if (this.interface.estado === 'conquistas') {
                this.interface.renderizarConquistas();
            }
        }
    };

    Jogo.prototype.gameOver = function() {
        // Segundo Fôlego: se tiver revive, não é o fim (vale para qualquer causa de morte)
        if (this._usarRevive()) return;
        this._fimDePartida = true;
        this.apagarPartidaSalva(); // morreu: não há o que continuar
        this.pausado = true;
        if (this.mundo) {
            this.mundo.screenShake(20, 1.0);
        }
        // Verificar conquistas antes de salvar
        this._verificarConquistas();
        // Salvar progresso (ouro da partida, estatísticas)
        this._salvarProgresso();
        this.interface.mostrarGameOver(this.ouroPartida);
        this.interface.atualizarLoja(this.save);
        // Esconder joystick no game over
        if (entrada && entrada.mostrarJoystick) {
            entrada.mostrarJoystick(false);
        }
    };

    Jogo.prototype.loop = function(tempoAtual) {
        if (!this.rodando) return;

        var dt = Math.min((tempoAtual - this.ultimoTempo) / 1000, 0.1);
        this.ultimoTempo = tempoAtual;

        if (!this.pausado && this.interface.estado === 'jogando') {
            this.atualizar(dt);
        }

        this.desenhar();

        // Verificar conquistas e guardar a partida periodicamente (a cada 5 segundos)
        if (this.interface.estado === 'jogando') {
            this._tempoConquistas = (this._tempoConquistas || 0) + dt;
            if (this._tempoConquistas >= 5) {
                this._tempoConquistas = 0;
                this._verificarConquistas();
                this.salvarPartida();
            }
        }

        var self = this;
        requestAnimationFrame(function(t) { self.loop(t); });
    };

    Jogo.prototype.atualizar = function(dt) {
        // Proteção: não atualizar se jogo não começou
        if (!this.jogador || !this.inimigos || !this.mundo) return;

        // Proteção contra dt inválido (NaN, Infinity, negativo, muito grande)
        if (!isFinite(dt) || dt <= 0 || dt > 0.1) {
            dt = 1/60; // fallback ~16.67ms
        }

        // Processar entrada para pausa (Esc ou P) - Etapa 11
        if (this.interface.estado === 'jogando') {
            // A tecla P (e Esc) já é tratada em interface.js (pausar/continuar).
            // Tratar P aqui também fazia o jogo pausar de novo ao retomar.
            if (entrada.consumirPausar()) {
                this.pausar();
            }
            entrada.consumirPausarP(); // só limpa o flag
        }

        // Processar tecla M para mutar - Etapa 11
        if (entrada.consumirMudo()) {
            if (this.som) {
                var mudo = this.som.toggleMudo();
                if (this.interface.el.btnMudo) {
                    this.interface.el.btnMudo.classList.toggle('mudo', mudo);
                    this.interface.el.btnMudo.textContent = mudo ? '🔇' : '🔊';
                }
            }
        }

        // Processar teclas numéricas para seleção de upgrade - Etapa 11
        if (this.interface.estado === 'levelup') {
            var idxUpgrade = entrada.consumirNumeroUpgrade();
            if (idxUpgrade >= 0 && idxUpgrade < this.interface.opcoesUpgrade.length) {
                this.interface.selecionarUpgrade(idxUpgrade);
            }
        }

        this.jogador.tempoSobrevivido += dt;
        this.jogador.atualizar(dt, entrada, LARGURA_MUNDO, ALTURA_MUNDO);

        // Proteção: posição do jogador não pode ser NaN
        if (!isFinite(this.jogador.x) || !isFinite(this.jogador.y)) {
            this.jogador.x = LARGURA_MUNDO / 2;
            this.jogador.y = ALTURA_MUNDO / 2;
        }

        // Etapa 10: Ritmo de 12 minutos - verificar spawn do chefe final
        if (!this.modoInfinito && !this.chefeFinalSpawnou && this.jogador.tempoSobrevivido >= this.tempoLimitePartida) {
            this._spawnarChefeFinal();
        }

        var shakeX = this.mundo.shakeX || 0;
        var shakeY = this.mundo.shakeY || 0;
        this.camera.w = this.canvas.width / ZOOM_JOGO;   // área do mundo que aparece na tela
        this.camera.h = this.canvas.height / ZOOM_JOGO;
        this.camera.x = this.jogador.x - this.camera.w / 2 + shakeX;
        this.camera.y = this.jogador.y - this.camera.h / 2 + shakeY;
        this.camera.x = Math.max(0, Math.min(LARGURA_MUNDO - this.camera.w, this.camera.x));
        this.camera.y = Math.max(0, Math.min(ALTURA_MUNDO - this.camera.h, this.camera.y));

        // Proteção: camera não pode ser NaN
        if (!isFinite(this.camera.x)) this.camera.x = 0;
        if (!isFinite(this.camera.y)) this.camera.y = 0;

        var nivelAntes = this.jogador.nivel;
        this.mundo.atualizar(dt, this.jogador);
        // XP coletado por orbs pode subir de nivel: abrir a escolha de upgrade
        if (this.jogador.nivel > nivelAntes && this.interface.estado === 'jogando') {
            this.interface.mostrarLevelUp(this.gerarOpcoesUpgrade(), this);
            return;
        }

        // Atualizar inimigos (inclui chefes com ataques)
        this.mundo.escuridao = false; // o Devorador de Sombras religa a cada quadro enquanto estiver vivo
        this.mundo.jogadorRef = this.jogador;
        this.inimigos.atualizar(dt, this.jogador, som, this.callbacksUI);
        if (typeof CENARIO !== 'undefined') CENARIO.atualizar(dt, this);
        if (this.modo && this.modo.curta) this.inimigos.tempoDecorrido += dt; // partida curta: dificuldade e chefes no dobro do ritmo

        // Verificar projéteis dos chefes contra o jogador
        this.inimigos.verificarProjeteisChefeJogador(this.jogador, som, this.callbacksUI);

        // Atualizar armas
        for (var i = 0; i < this.armas.length; i++) {
            this.armas[i].atualizar(dt, this.inimigos, som, this.callbacksUI);
        }

        // (a evolução comum agora é uma escolha ⭐ garantida no level-up ou no baú; evoluir sozinho
        //  tornava a evolução de união impossível, porque a arma virava outra antes de você escolher)

        // Atualizar projéteis do jogador
        for (var i = this.projeteis.length - 1; i >= 0; i--) {
            var p = this.projeteis[i];
            if (p.perseguir && p.velocidade > 0) this._guiarProjetil(p, dt);
            p.atualizar(dt);
            if (p.morto) {
                this.projeteis.splice(i, 1);
            } else {
                this.inimigos.verificarColisaoProjetil(p, som, this.callbacksUI);
                if (p.critico && this.mundo && Math.random() < 0.3) {
                    this.mundo.adicionarParticula(p.x, p.y, 'critico', 'CRIT!');
                }
            }
        }

        // Etapa 10: Verificar se chefe final foi derrotado para ativar modo infinito
        if (this.chefeFinalSpawnou && !this.chefeFinalDerrotado) {
            var chefeFinalVivo = false;
            for (var j = 0; j < this.inimigos.inimigos.length; j++) {
                var inimigo = this.inimigos.inimigos[j];
                if (inimigo.ativo && inimigo.ehChefe && inimigo.tipo === 'chefeFinal') {
                    chefeFinalVivo = true;
                    break;
                }
            }
            if (!chefeFinalVivo) {
                this._chefeFinalDerrotado();
            }
        }

        this.interface.atualizarHUD();

        // Etapa 12: Baú periódico (uma vez por minuto)
        this.tempoProximoBau -= dt;
        if (this.tempoProximoBau <= 0) {
            this._spawnarBauPeriodico();
            this.tempoProximoBau = 60; // Reset para próximo minuto
        }

        // Etapa 12: Verificar eventos (a cada 2 minutos)
        this._verificarEventos(dt);

        // Etapa 12: Atualizar multiplicador de vida dos inimigos com o tempo
        this._atualizarMultiplicadorVidaInimigos();

        // Música: fica mais intensa com o tempo de partida e com a quantidade de inimigos
        this._tempoMusica = (this._tempoMusica || 0) + dt;
        if (this._tempoMusica >= 1) {
            this._tempoMusica = 0;
            var qtdIni = this.inimigos ? this.inimigos.inimigos.length : 0;
            som.musicaIntensidade(0.2 + Math.min(1, this.jogador.tempoSobrevivido / 720) * 0.55 + Math.min(1, qtdIni / 150) * 0.25);
        }

        // Etapa 12: Processar dano agrupado (0.2s por inimigo)
        this._processarDanoAgrupado(dt);

        // Etapa 12: Descongelar inimigos (Relógio)
        if (this.inimigos) {
            for (var i = 0; i < this.inimigos.inimigos.length; i++) {
                var inimigo = this.inimigos.inimigos[i];
                if (inimigo.ativo && inimigo.congelado) {
                    inimigo.tempoCongelado -= dt;
                    if (inimigo.tempoCongelado <= 0) {
                        inimigo.congelado = false;
                        inimigo.velocidade = inimigo.velocidadeOriginal || inimigo.velocidade;
                    }
                }
            }
        }
    };

    Jogo.prototype.desenhar = function() {
        var ctx = this.ctx;
        ctx.save();
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Só desenha mundo/jogo se a partida começou
        if (this.mundo && this.jogador && this.inimigos) {
            // Proteção: camera não pode ser NaN
            var camX = isFinite(this.camera.x) ? this.camera.x : 0;
            var camY = isFinite(this.camera.y) ? this.camera.y : 0;

            ctx.scale(ZOOM_JOGO, ZOOM_JOGO);
            ctx.translate(-camX, -camY);
            this.mundo.desenhar(ctx, this.camera);

            var vista = { x0: camX - 80, x1: camX + (this.camera.w || this.canvas.width) + 80,
                          y0: camY - 80, y1: camY + (this.camera.h || this.canvas.height) + 80 };
            this.inimigos.desenhar(ctx, vista);

            for (var i = 0; i < this.projeteis.length; i++) {
                this.projeteis[i].desenhar(ctx);
            }

            for (var ia = 0; ia < this.armas.length; ia++) {
                if (this.armas[ia].desenharEfeito) this.armas[ia].desenharEfeito(ctx); // lâminas giratórias e aura
            }
            this.mundo._desenharEfeitos(ctx); // anéis de explosão e raios, por cima dos inimigos

            this.jogador.desenhar(ctx);
        }

        // Etapa 10: Desenhar barra de vida do chefe ativo
        this._desenharBarraChefe();

        ctx.restore();
    };

    Jogo.prototype._desenharBarraChefe = function() {
        var bossBar = document.getElementById('boss-health-bar');
        var bossName = document.getElementById('boss-health-name');
        var bossFill = document.getElementById('boss-health-fill');

        if (!bossBar || !bossName || !bossFill) return;

        // Encontrar chefe ativo (prioridade: chefeFinal > chefes normais)
        var chefeAtivo = null;
        if (this.inimigos && this.inimigos.inimigos) {
            // Primeiro procura chefe final
            for (var i = 0; i < this.inimigos.inimigos.length; i++) {
                var inimigo = this.inimigos.inimigos[i];
                if (inimigo.ativo && inimigo.ehChefe && inimigo.tipo === 'chefeFinal') {
                    chefeAtivo = inimigo;
                    break;
                }
            }
            // Se não tem chefe final, procura outros chefes
            if (!chefeAtivo) {
                for (var j = 0; j < this.inimigos.inimigos.length; j++) {
                    var inimigo2 = this.inimigos.inimigos[j];
                    if (inimigo2.ativo && inimigo2.ehChefe) {
                        chefeAtivo = inimigo2;
                        break;
                    }
                }
            }
        }

        if (chefeAtivo) {
            bossBar.classList.remove('hidden');
            bossName.textContent = chefeAtivo.nomeChefe || 'Chefe';
            var pct = Math.max(0, chefeAtivo.vida / chefeAtivo.vidaMax);
            bossFill.style.width = (pct * 100) + '%';
            // Mudar cor baseada na vida
            if (pct > 0.5) {
                bossFill.style.background = 'linear-gradient(90deg, #ff4444, #ff8800)';
            } else if (pct > 0.2) {
                bossFill.style.background = 'linear-gradient(90deg, #ff8800, #ffdd00)';
            } else {
                bossFill.style.background = 'linear-gradient(90deg, #ffdd00, #ff4444)';
                // Pulsar quando vida baixa
                bossFill.style.animation = 'pulsarVidaBaixa 0.5s ease-in-out infinite';
            }
        } else {
            bossBar.classList.add('hidden');
            bossFill.style.animation = '';
        }
    };

    // Métodos para a interface da loja

    // Projéteis que perseguem: viram devagar na direção do inimigo mais próximo (p.perseguir = rad/s)
    Jogo.prototype._guiarProjetil = function(p, dt) {
        p._busca = (p._busca || 0) - dt;
        if (!p._alvo || !p._alvo.ativo || p._busca <= 0) {
            p._busca = 0.15;
            p._alvo = null;
            var cand = this.inimigos.spatialHash.obterProximos(p.x, p.y, 350);
            var menor = Infinity;
            for (var i = 0; i < cand.length; i++) {
                var e = cand[i];
                if (!e.ativo) continue;
                var d = (e.x - p.x) * (e.x - p.x) + (e.y - p.y) * (e.y - p.y);
                if (d < menor) { menor = d; p._alvo = e; }
            }
        }
        if (!p._alvo) return;
        var desejado = Math.atan2(p._alvo.y - p.y, p._alvo.x - p.x);
        var dif = desejado - p.angulo;
        while (dif > Math.PI) dif -= Math.PI * 2;
        while (dif < -Math.PI) dif += Math.PI * 2;
        var maxGiro = p.perseguir * dt;
        p.angulo += Math.max(-maxGiro, Math.min(maxGiro, dif));
    };

    // Etapa 10: Spawn do chefe final aos 12 minutos
    Jogo.prototype._spawnarChefeFinal = function() {
        this.chefeFinalSpawnou = true;
        var x = this.jogador.x + (Math.random() - 0.5) * 400;
        var y = this.jogador.y - 300;
        x = Math.max(100, Math.min(LARGURA_MUNDO - 100, x));
        y = Math.max(100, Math.min(ALTURA_MUNDO - 100, y));

        var chefe = new Inimigo(x, y, 'chefeFinal');
        // Chefe final super forte
        chefe.vida = 5000;
        chefe.vidaMax = 5000;
        chefe.dano = 50;
        chefe.velocidade = 60;
        chefe.raio = 60;
        chefe.xp = 5000;
        chefe.ouro = 2000;
        chefe.ehChefe = true;
        chefe.nomeChefe = 'Senhor da Masmorra';
        chefe.tipo = 'chefeFinal';

        this.inimigos.inimigos.push(chefe);

        if (this.som) {
            this.som.chefeSpawnDragao(); // Reutiliza som dramático
        }
        if (this.mundo && this.mundo.adicionarParticula) {
            this.mundo.adicionarParticula(chefe.x, chefe.y - 80, 'xp', '⚠ SENHOR DA MASMORRA ⚠');
        }
        this.mundo.screenShake(30, 1.0);
    };

    // Etapa 10: Chefe final derrotado - desbloquear modo infinito
    Jogo.prototype._chefeFinalDerrotado = function() {
        this.chefeFinalDerrotado = true;
        this.modoInfinito = true;
        this.save.modoInfinito = true;
        Salvamento.salvar(this.save);

        // Bônus de vitória
        this.ouroPartida += 1500;
        this.jogador.ouro += 1500;
        this._salvarProgresso(); // a vitória já fica salva (não perde o ouro se for direto para "Jogar Novamente")
        this.apagarPartidaSalva(); // venceu: a partida guardada (anterior à vitória) não vale mais; o modo infinito volta a guardar sozinho

        if (this.mundo && this.mundo.adicionarParticula) {
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 50, 'ouro', 'MODO INFINITO DESBLOQUEADO!');
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 20, 'ouro', '+1500 Ouro');
        }
        this.mundo.screenShake(20, 0.8);

        if (som && som.ativo) som.vitoria();
        // Notificar interface
        if (this.interface && this.interface.mostrarVitoria) {
            this.interface.mostrarVitoria();
        }
    };

    // ============================================================
    // ETAPA 12: NOVOS SISTEMAS
    // ============================================================

    // --- BAÚ ---
    Jogo.prototype._spawnarBauPeriodico = function() {
        if (this.bauPeriodicoAtivo) return; // Já tem um ativo

        // Posição aleatória perto do herói (80-200px de distância)
        var angulo = Math.random() * Math.PI * 2;
        var dist = 80 + Math.random() * 120;
        var x = this.jogador.x + Math.cos(angulo) * dist;
        var y = this.jogador.y + Math.sin(angulo) * dist;

        // Clampar nos limites do mundo
        x = Math.max(50, Math.min(LARGURA_MUNDO - 50, x));
        y = Math.max(50, Math.min(ALTURA_MUNDO - 50, y));

        var bau = new Bau(x, y, 'periodico');
        this.mundo.baus.push(bau);
        this.bauPeriodicoAtivo = bau;

        // Indicador na borda da tela
        this._mostrarIndicadorBau(bau);
    };

    Jogo.prototype._mostrarIndicadorBau = function(bau) {
        if (!this.interface.mostrarIndicadorBorda) return;
        this.interface.mostrarIndicadorBorda(bau);
    };

    Jogo.prototype._esconderIndicadorBau = function() {
        if (this.interface.esconderIndicadorBorda) {
            this.interface.esconderIndicadorBorda();
        }
    };

    Jogo.prototype._processarRecompensasBau = function(bau, jogador, mundo) {
        var recompensas = [];
        var sorteioQtd = Math.random();
        var numRecompensas = sorteioQtd < 0.7 ? 1 : (sorteioQtd < 0.95 ? 2 : 3); // 1 (70%), 2 (25%) ou 3 (5%) recompensas

        for (var i = 0; i < numRecompensas; i++) {
            var recompensa = this._gerarRecompensaBau(jogador);
            if (recompensa) recompensas.push(recompensa);
        }

        // Conquista: abrir baú
        if (this.save.estatisticas.bausAbertos === undefined) this.save.estatisticas.bausAbertos = 0;
        this.save.estatisticas.bausAbertos++;
        if (this.save.estatisticas.bausAbertos === 1) {
            // Primeira vez abrindo baú
        }
        if (this.save.estatisticas.bausAbertos >= 50) {
            // Conquista será verificada no _verificarConquistas
        }

        if (this.som) this.som.bau();
        // Atualizar indicador
        this._esconderIndicadorBau();
        this.bauPeriodicoAtivo = null;

        return recompensas;
    };

    Jogo.prototype._gerarRecompensaBau = function(jogador) {
        var opcoes = [];

        // 1. Subir nível de arma existente
        jogador.armas = this.armas; // Referência para facilitar
        this.armas.forEach(function(arma) {
            if (arma.nivel < arma.maxNivel) {
                opcoes.push({ tipo: 'arma_nivel', arma: arma });
            }
        });

        // 2. Subir nível de passivo existente
        jogador.passivos.forEach(function(passivo) {
            if (passivo.nivel < passivo.maxNivel) {
                opcoes.push({ tipo: 'passivo_nivel', passivo: passivo });
            }
        });

        // 3. Evolução automática se arma no max + passivo par
        this.armas.forEach(function(arma) {
            if (arma.nivel >= arma.maxNivel && arma.config && arma.config.passivoEvolucao) {
                var temPassivo = jogador.temPassivo(arma.config.passivoEvolucao) && jogador.getNivelPassivo(arma.config.passivoEvolucao) >= 3;
                if (temPassivo) {
                    // Verificar se união existe e não foi feita
                    var uniaoId = arma.id + 'Uniao';
                    var jaTem = this.armas.some(function(a) { return a.id === uniaoId || (a.config && a.config.uniao && a.config.armaBase === arma.id); });
                    if (!jaTem) {
                        opcoes.push({ tipo: 'uniao_auto', arma: arma, passivoId: arma.config.passivoEvolucao });
                    }
                }
            }
        }, this);

        // 3b. Evolução comum automática pelo baú (arma no nível de evolução)
        this.armas.forEach(function(arma) {
            if (arma.evolucao && arma.nivel >= arma.evolucao.nivel && !(arma.config && arma.config.passivoEvolucao && jogador.temPassivo(arma.config.passivoEvolucao))) {
                opcoes.push({ tipo: 'evolucao_comum', arma: arma });
            }
        });

        // 4. Ouro ou XP se não houver opções de upgrade
        if (opcoes.length === 0) {
            opcoes.push({ tipo: 'ouro', valor: 50 + Math.floor(Math.random() * 100) });
            opcoes.push({ tipo: 'xp', valor: 30 + Math.floor(Math.random() * 70) });
        }

        var escolhida = opcoes[Math.floor(Math.random() * opcoes.length)];

        switch (escolhida.tipo) {
            case 'arma_nivel':
                escolhida.arma.nivel++;
                var tipoMelhoria = ['dano', 'velocidade', 'raio', 'intervalo'][Math.floor(Math.random() * 4)];
                var valorMelhoria = tipoMelhoria === 'intervalo' ? 0.15 : Math.ceil(escolhida.arma[tipoMelhoria === 'dano' ? 'danoBase' : (tipoMelhoria === 'velocidade' ? 'velocidadeBase' : 'raioBase')] * 0.15);
                escolhida.arma.melhorar(tipoMelhoria, valorMelhoria);
                if (this.mundo) this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', escolhida.arma.nome + ' Nv.' + escolhida.arma.nivel + '!');
                return { texto: escolhida.arma.nome + ' Nv.' + escolhida.arma.nivel, cor: '#00d9ff' };

            case 'passivo_nivel':
                escolhida.passivo.melhorar();
                if (this.mundo) this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', escolhida.passivo.nome + ' Nv.' + escolhida.passivo.nivel + '!');
                return { texto: escolhida.passivo.nome + ' Nv.' + escolhida.passivo.nivel, cor: '#ffdd00' };

            case 'uniao_auto':
                return this._aplicarUniaoDoBau(escolhida.arma, escolhida.passivoId);

            case 'evolucao_comum':
                var evoB = escolhida.arma.evolucao;
                var idxB = this.armas.indexOf(escolhida.arma);
                var novaB = new Arma(this.jogador, evoB.novaArma, ARMAS_DISPONIVEIS[evoB.novaArma].config);
                novaB.nivel = escolhida.arma.nivel;
                this.armas[idxB] = novaB;
                this.armaEvoluidaPeloMenosUmaVez = true;
                if (this.mundo) {
                    this.mundo.flashDourado(0.4);
                    this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', 'EVOLUÍDO: ' + evoB.nome);
                }
                if (this.som) this.som.evolucao();
                return { texto: '⭐ ' + evoB.nome, cor: '#ffdd00' };

            case 'ouro':
                this.jogador.ganharOuro(escolhida.valor);
                this.ouroPartida += escolhida.valor;
                if (this.mundo) this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'ouro', '+' + escolhida.valor + ' Ouro');
                return { texto: '+' + escolhida.valor + ' Ouro', cor: '#ffdd00' };

            case 'xp':
                var subiu = this.jogador.ganharXp(escolhida.valor);
                if (this.mundo) this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', '+' + escolhida.valor + ' XP');
                if (subiu && this.interface.estado === 'jogando') {
                    this.interface.mostrarLevelUp(this.gerarOpcoesUpgrade(), this);
                }
                return { texto: '+' + escolhida.valor + ' XP', cor: '#6bcb77' };
        }

        return null;
    };

    Jogo.prototype._aplicarUniaoDoBau = function(arma, passivoId) {
        // Encontrar a definição da união
        var uniaoDef = null;
        var uniaoId = null; // a chave do ARMAS_DISPONIVEIS é o id (as definições não têm campo id)
        for (var key in ARMAS_DISPONIVEIS) {
            if (ARMAS_DISPONIVEIS[key].config && ARMAS_DISPONIVEIS[key].config.uniao &&
                ARMAS_DISPONIVEIS[key].config.armaBase === arma.id &&
                ARMAS_DISPONIVEIS[key].config.passivoRequerido === passivoId) {
                uniaoDef = ARMAS_DISPONIVEIS[key];
                uniaoId = key;
                break;
            }
        }

        if (!uniaoDef) return { texto: 'Erro: União não encontrada', cor: '#ff4444' };

        // Substituir a arma pela versão de união
        var idx = this.armas.indexOf(arma);
        var novaArma = new Arma(this.jogador, uniaoId, uniaoDef.config);
        novaArma.nivel = 1;
        this.armas[idx] = novaArma;

        // Registrar no save
        this.uniaoFeitaPeloMenosUmaVez = true;
        if (this.save.evolucoesDesbloqueadas.indexOf(uniaoId) === -1) {
            this.save.evolucoesDesbloqueadas.push(uniaoId);
            Salvamento.salvar(this.save);
            // Marcar como "nova" para mostrar badge na coleção
            this._novaUniaoDescoberta = uniaoId;
        }

        // Efeitos visuais
        if (this.mundo) {
            this.mundo.flashDourado(0.5);
            this.mundo.screenShake(15, 0.6);
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 40, 'xp', '✨ EVOLUÇÃO DE UNIÃO: ' + uniaoDef.nome + ' ✨');
        }
        if (this.som) {
            this.som.evolucao();
        }

        return { texto: '✨ ' + uniaoDef.nome + ' ✨', cor: '#ffdd00' };
    };

    // --- ITENS NO CHÃO ---
    Jogo.prototype._spawnarItemChao = function(x, y, forcarTipo) {
        var tipos = ['pao', 'ima', 'bomba', 'relogio'];
        var tipo = forcarTipo || tipos[Math.floor(Math.random() * tipos.length)];

        // Raridade: Pão 40%, Ímã 28%, Bomba 10%, Relógio 22%
        if (!forcarTipo) {
            var r = Math.random();
            if (r < 0.4) tipo = 'pao';
            else if (r < 0.68) tipo = 'ima';
            else if (r < 0.78) tipo = 'bomba';
            else tipo = 'relogio';
        }

        if (tipo === 'pao' && this.jogador) this._ultimoPao = this.jogador.tempoSobrevivido;
        var item = new ItemChao(x, y, tipo);
        this.mundo.itensChao.push(item);
        this.itensChao.push(item);
        return item;
    };

    // --- BOMBA DE CRISTAL ---
    Jogo.prototype._explodirBombaCristal = function(x, y, jogador) {
        var raio = 300; // área limitada (antes 500 = tela inteira); comuns morrem, elites perdem 40% da vida e chefes 5% (como o Rosário do Vampire Survivors)
        var danoBase = (150 + this.jogador.tempoSobrevivido * 0.25) * this.jogador.danoMult;

        if (this.mundo) {
            this.mundo.screenShake(12, 0.4);
            this.mundo.adicionarParticula(x, y, 'critico', '💣 BOMBA!');
            this.mundo.adicionarEfeito({ tipo: 'anel', x: x, y: y, r: raio, cor: '#ff8844' });
            this.mundo.adicionarEfeito({ tipo: 'anel', x: x, y: y, r: raio * 0.6, cor: '#ffd34d' });
        }

        // Dano nos inimigos dentro do raio (chefes levam metade)
        if (this.inimigos) {
            for (var i = 0; i < this.inimigos.inimigos.length; i++) {
                var inimigo = this.inimigos.inimigos[i];
                if (!inimigo.ativo) continue;

                var dx = inimigo.x - x;
                var dy = inimigo.y - y;
                var dist = Math.hypot(dx, dy);

                if (dist < raio + inimigo.raio) {
                    var ehEl = inimigo.tipo && (inimigo.tipo === 'elite' || inimigo.tipo.indexOf('elite_') === 0);
                    var danoNeste = inimigo.ehChefe ? inimigo.vidaMax * 0.05 : (ehEl ? inimigo.vidaMax * 0.4 : inimigo.vida + 1);
                    var morto = inimigo.receberDano(danoNeste);
                    if (this.mundo) {
                        this.mundo.adicionarParticula(inimigo.x, inimigo.y - inimigo.raio - 5, 'critico', Math.round(danoNeste));
                    }
                    if (morto && this.callbacksUI && this.callbacksUI.aoMatarInimigo) {
                        this.callbacksUI.aoMatarInimigo(inimigo, this.som);
                    }
                }
            }
        }

    };

    // --- RELÓGIO (CONGELAR INIMIGOS) ---
    Jogo.prototype._congelarInimigos = function(duracao) {
        if (this.inimigos) {
            for (var i = 0; i < this.inimigos.inimigos.length; i++) {
                var inimigo = this.inimigos.inimigos[i];
                if (inimigo.ativo && !inimigo.ehChefe) {
                    inimigo.congelado = true;
                    inimigo.tempoCongelado = duracao;
                    inimigo.velocidadeOriginal = inimigo.velocidade;
                    inimigo.velocidade = 0;
                }
            }
        }
        if (this.mundo) {
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 40, 'xp', '⏰ TEMPO PARADO: ' + duracao + 's!');
        }
    };

    // --- LEVEL-UP: REROLL, SKIP, BANIR ---
    Jogo.prototype._rerollUpgrade = function() {
        if (this.rerollUsos <= 0) return false;
        this.rerollUsos--;
        var novasOpcoes = this.gerarOpcoesUpgrade();
        this.interface.mostrarLevelUp(novasOpcoes, this);
        if (this.mundo) this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', '🎲 Reroll! (' + this.rerollUsos + ' restantes)');
        if (this.som) this.som.rolar();
        return true;
    };

    Jogo.prototype._skipUpgrade = function() {
        var ouroGanho = 10 + Math.floor(this.jogador.nivel * 2);
        this.jogador.ganharOuro(ouroGanho);
        this.ouroPartida += ouroGanho;
        this.interface.setEstado('jogando');
        if (this.mundo) this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'ouro', 'Pulou! +' + ouroGanho + ' 💰');
        if (this.som) this.som.ouro();
    };

    Jogo.prototype._banirUpgrade = function(idx) {
        if (this.banirUsos <= 0) return false;
        var lista = this.interface.opcoesUpgrade || [];
        if (idx < 0 || idx >= lista.length) return false;

        var opcaoBanida = lista[idx];
        this.opcoesBanidas.push(opcaoBanida.id);
        this.banirUsos--;

        // Gerar novas opções (sem a banida)
        var novasOpcoes = this.gerarOpcoesUpgrade();
        this.interface.mostrarLevelUp(novasOpcoes, this);

        if (this.mundo) this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', '🚫 ' + opcaoBanida.nome + ' banido! (' + this.banirUsos + ' restantes)');
        if (this.som) this.som.banir();
        return true;
    };

    // --- REVIVE (SEGUNDO FÔLEGO) ---
    Jogo.prototype._usarRevive = function() {
        if (!this.temRevive || this.reviveUsado) return false;

        this.reviveUsado = true;
        this.jogador.vida = Math.floor(this.jogador.vidaMax * 0.5);
        this.jogador.invencivelAte = 3000; // 3 segundos de invencibilidade (em ms)

        // Explosão que empurra inimigos
        if (this.inimigos) {
            for (var i = 0; i < this.inimigos.inimigos.length; i++) {
                var inimigo = this.inimigos.inimigos[i];
                if (!inimigo.ativo) continue;

                var dx = inimigo.x - this.jogador.x;
                var dy = inimigo.y - this.jogador.y;
                var dist = Math.hypot(dx, dy);
                if (dist > 0 && dist < 200) {
                    var forca = inimigo.ehChefe ? 100 : 200;
                    inimigo.x += (dx / dist) * forca;
                    inimigo.y += (dy / dist) * forca;
                }
            }
        }

        if (this.mundo) {
            this.mundo.screenShake(25, 0.8);
            this.mundo.flashDourado(0.5);
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y, 'critico', '💨 SEGUNDO FÔLEGO!');
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 30, 'xp', 'Vida: ' + this.jogador.vida + '/' + this.jogador.vidaMax);
        }
        if (this.som) this.som.revive();

        // Atualizar HUD do revive
        if (this.interface.atualizarReviveHUD) this.interface.atualizarReviveHUD(false);

        return true;
    };

    // --- EVENTOS (A cada 2 minutos) ---
    // Lista de eventos da partida. Os três primeiros são ameaças; "Chuva de Tesouros" é um respiro com recompensa;
    // "Muralha de Esqueletos" e "Lua de Sangue" são ameaças novas (inspiradas nos eventos do Vampire Survivors).
    Jogo.prototype._listaEventos = function() {
        return [
            { tipo: 'enxame', nome: 'Enxame de Morcegos', fn: this._eventoEnxame.bind(this) },
            { tipo: 'cerco', nome: 'Cerco', fn: this._eventoCerco.bind(this) },
            { tipo: 'hordaElites', nome: 'Horda de Elites', fn: this._eventoHordaElites.bind(this) },
            { tipo: 'tesouros', nome: 'Chuva de Tesouros', fn: this._eventoTesouros.bind(this), positivo: true },
            { tipo: 'muralha', nome: 'Muralha de Esqueletos', fn: this._eventoMuralha.bind(this) },
            { tipo: 'luaSangue', nome: 'Lua de Sangue', fn: this._eventoLuaSangue.bind(this) }
        ];
    };

    // Eventos furam o limite de 200 inimigos, mas não podem empilhar sem fim (trava o jogo)
    Jogo.prototype._vagasEvento = function(qtd) {
        return Math.max(0, Math.min(qtd, 260 - this.inimigos.inimigos.length));
    };

    Jogo.prototype._eventoTesouros = function() {
        // Respiro com recompensa: cristais e moedas caem em volta do herói (é preciso ir buscar)
        var valorXp = Math.max(3, Math.round(this.jogador.xpProximo * 0.011));
        for (var i = 0; i < 28; i++) {
            var a = Math.random() * Math.PI * 2, d = 110 + Math.random() * 230;
            this.mundo.orbsXP.push(new OrbXP(this.jogador.x + Math.cos(a) * d, this.jogador.y + Math.sin(a) * d, valorXp));
        }
        for (var j = 0; j < 12; j++) {
            var b = Math.random() * Math.PI * 2, e = 110 + Math.random() * 230;
            this.mundo.orbsOuro.push(new OrbOuro(this.jogador.x + Math.cos(b) * e, this.jogador.y + Math.sin(b) * e, 3));
        }
        if (this.som) this.som.nivelUp();
        this.eventoAtivo = null;
    };

    Jogo.prototype._eventoMuralha = function() {
        // Uma parede reta de esqueletos vem de um lado só: é preciso fugir pela lateral ou abrir caminho
        var ang = Math.random() * Math.PI * 2;
        var centro = pontoForaDaTela(this.jogador, 90, ang);
        var px = -Math.sin(ang), py = Math.cos(ang); // direção da parede (perpendicular a quem vem)
        var n = this._vagasEvento(26);
        for (var i = 0; i < n; i++) {
            var off = (i - (n - 1) / 2) * 40;
            var ini = new Inimigo(centro.x + px * off, centro.y + py * off, 'esqueleto');
            this.inimigos._aplicarEscalonamentoDificuldade(ini, this.multiplicadorVidaInimigos);
            this.inimigos.inimigos.push(ini);
        }
        this.eventoAtivo = null;
    };

    Jogo.prototype._eventoLuaSangue = function() {
        // 25 s de lua vermelha: chegam inimigos mais rápido, mas cada um dá o dobro de XP
        this.luaSangue = 25;
        this.inimigos.fatorIntervalo = 0.65;
        if (this.mundo) this.mundo.tinta = { cor: '#b00000', alfa: 0.13 };
        this.eventoAtivo = null;
    };

    Jogo.prototype._atualizarLuaSangue = function(dt) {
        if (!(this.luaSangue > 0)) return;
        this.luaSangue -= dt;
        if (this.luaSangue <= 0) {
            this.luaSangue = 0;
            if (this.inimigos) this.inimigos.fatorIntervalo = 1;
            if (this.mundo) this.mundo.tinta = null;
            if (this.interface && this.interface.mostrarEventoAviso) {
                this.interface.mostrarEventoAviso('🌙 A Lua de Sangue passou');
                var self = this;
                setTimeout(function() { if (self.interface.esconderEventoAviso) self.interface.esconderEventoAviso(); }, 2000);
            }
        }
    };

    Jogo.prototype._verificarEventos = function(dt) {
        this._atualizarLuaSangue(dt);
        if (this.eventoAtivo) {
            // Evento em andamento - apenas decrementar timer se necessário
            return;
        }

        this.tempoProximoEvento -= dt;

        // Aviso de 3 segundos antes do evento
        if (this.tempoProximoEvento <= 3 && this.tempoProximoEvento > 0 && !this.eventoAvisoTimer) {
            this.eventoAvisoTimer = this.tempoProximoEvento;
            this._anunciarEventoProximo();
        }

        if (this.tempoProximoEvento <= 0) {
            this._iniciarEvento();
        }
    };

    Jogo.prototype._anunciarEventoProximo = function() {
        var lista = this._listaEventos();
        var ultimo = this._ultimoEvento;
        var candidatos = lista.filter(function(ev) { return ev.nome !== ultimo; }); // não repete o evento anterior
        var evento = candidatos[Math.floor(Math.random() * candidatos.length)];
        var positivo = !!evento.positivo;
        evento = evento.nome;
        this.eventoProximoNome = evento; // o evento iniciado será o mesmo que foi anunciado
        this.eventoAvisoTexto = (positivo ? '✨ ' : '⚠ ') + evento + ' em ' + Math.ceil(this.tempoProximoEvento) + 's ' + (positivo ? '✨' : '⚠');

        // Mostrar aviso na interface (Etapa 12)
        if (this.interface && this.interface.mostrarEventoAviso) {
            this.interface.mostrarEventoAviso(this.eventoAvisoTexto);
        }

        if (this.mundo) {
            this.mundo.screenShake(10, 0.3);
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 100, 'critico', this.eventoAvisoTexto);
        }
        if (this.som) this.som.alerta();
    };

    Jogo.prototype._iniciarEvento = function() {
        var eventos = this._listaEventos();

        var evento = eventos[Math.floor(Math.random() * eventos.length)];
        for (var ei = 0; ei < eventos.length; ei++) {
            if (eventos[ei].nome === this.eventoProximoNome) evento = eventos[ei];
        }
        this.eventoProximoNome = null;
        this._ultimoEvento = evento.nome;
        this.eventoAtivo = evento;
        this.eventoAvisoTimer = 0;
        this.eventoAvisoTexto = (evento.positivo ? '✨ ' : '🔥 ') + evento.nome + (evento.positivo ? ' ✨' : ' INICIADO! 🔥');

        // Mostrar aviso de evento iniciado
        if (this.interface && this.interface.mostrarEventoAviso) {
            this.interface.mostrarEventoAviso(this.eventoAvisoTexto);
            // Esconder após 3 segundos
            var self = this;
            setTimeout(function() {
                if (self.interface && self.interface.esconderEventoAviso) {
                    self.interface.esconderEventoAviso();
                }
            }, 3000);
        }

        if (this.mundo) {
            this.mundo.screenShake(15, 0.5);
            this.mundo.adicionarParticula(this.jogador.x, this.jogador.y - 100, 'critico', this.eventoAvisoTexto);
        }
        if (this.som) this.som.chefeSpawnDragao();

        // Executar o evento
        evento.fn();

        // Conquista: participar de evento
        if (this.save.estatisticas.eventosCompletados === undefined) this.save.estatisticas.eventosCompletados = 0;
        this.save.estatisticas.eventosCompletados++;

        // Agendar próximo evento (entre 60 e 90 s: bem mais eventos por partida que os 120 s de antes)
        this.tempoProximoEvento = 60 + Math.random() * 30;
    };

    Jogo.prototype._eventoEnxame = function() {
        // Muitos inimigos rápidos vindos de um lado
        var ponto = pontoForaDaTela(this.jogador, 80);
        var x = ponto.x, y = ponto.y;

        for (var i = 0; i < 30; i++) {
            var offsetX = x + (Math.random() - 0.5) * 200;
            var offsetY = y + (Math.random() - 0.5) * 200;
            var inimigo = new Inimigo(offsetX, offsetY, 'morcego');
            inimigo.velocidade = Math.floor(inimigo.velocidade * 1.5); // Mais rápidos
            inimigo.vida = Math.floor(inimigo.vida * 0.8); // Menos vida
            inimigo.vidaMax = inimigo.vida;
            this.inimigos._aplicarEscalonamentoDificuldade(inimigo, this.multiplicadorVidaInimigos);
            this.inimigos.inimigos.push(inimigo);
        }

        this.eventoAtivo = null;
    };

    Jogo.prototype._eventoCerco = function() {
        // Anel de inimigos se fechando ao redor do herói com uma abertura
        var raio = 300;
        var qtd = 24;
        var abertura = Math.floor(Math.random() * qtd); // Uma abertura aleatória

        for (var i = 0; i < qtd; i++) {
            if (i === abertura) continue; // Pular a abertura

            var angulo = (i / qtd) * Math.PI * 2;
            var x = this.jogador.x + Math.cos(angulo) * raio;
            var y = this.jogador.y + Math.sin(angulo) * raio;

            // Clampar nos limites
            x = Math.max(50, Math.min(LARGURA_MUNDO - 50, x));
            y = Math.max(50, Math.min(ALTURA_MUNDO - 50, y));

            var tipos = ['esqueleto', 'slime', 'orc', 'caveiraCapuz'];
            var tipo = tipos[Math.floor(Math.random() * tipos.length)];
            var inimigo = new Inimigo(x, y, tipo);
            this.inimigos._aplicarEscalonamentoDificuldade(inimigo, this.multiplicadorVidaInimigos);
            this.inimigos.inimigos.push(inimigo);
        }

        this.eventoAtivo = null;
    };

    Jogo.prototype._eventoHordaElites = function() {
        // Vários elites spawnados ao redor
        for (var i = 0; i < 8; i++) {
            var angulo = Math.random() * Math.PI * 2;
            var dist = 200 + Math.random() * 300;
            var x = this.jogador.x + Math.cos(angulo) * dist;
            var y = this.jogador.y + Math.sin(angulo) * dist;

            x = Math.max(50, Math.min(LARGURA_MUNDO - 50, x));
            y = Math.max(50, Math.min(ALTURA_MUNDO - 50, y));

            var tiposElite = ['caveiraCapuz', 'orc', 'fantasma'];
            var tipo = tiposElite[Math.floor(Math.random() * tiposElite.length)];
            var inimigo = new Inimigo(x, y, tipo);
            inimigo.vida = Math.floor(inimigo.vida * 2); // Elites têm 2x vida
            inimigo.vidaMax = inimigo.vida;
            inimigo.dano = Math.floor(inimigo.dano * 1.5);
            inimigo.xp = Math.floor(inimigo.xp * 3);
            inimigo.ouro = Math.floor(inimigo.ouro * 3);
            inimigo.tipo = 'elite_' + tipo; // Marcar como elite
            this.inimigos._aplicarEscalonamentoDificuldade(inimigo, this.multiplicadorVidaInimigos);
            this.inimigos.inimigos.push(inimigo);
        }

        this.eventoAtivo = null;
    };

    // --- ESCALONAMENTO DE VIDA DOS INIMIGOS COM O TEMPO ---
    Jogo.prototype._atualizarMultiplicadorVidaInimigos = function() {
        // Multiplicador suave: 1x no início, ~2x aos 15 min, ~3x aos 30 min
        var tempoMin = this.jogador.tempoSobrevivido / 60 * ((this.modo && this.modo.curta) ? 2 : 1);
        this.multiplicadorVidaInimigos = 1 + tempoMin * 0.17; // ~3x aos 12 min
        this.multiplicadorVidaInimigos = Math.min(this.multiplicadorVidaInimigos, 5); // Cap em 5x
    };

    // --- DANO AGRUPADO (0.2s por inimigo) ---
    Jogo.prototype._processarDanoAgrupado = function(dt) {
        // Processar números de dano acumulados
        var agora = Date.now() / 1000;
        var chaves = Object.keys(this.danoAgrupado);

        for (var i = 0; i < chaves.length; i++) {
            var key = chaves[i];
            var dado = this.danoAgrupado[key];

            if (agora - dado.tempo >= 0.2) {
                // Tempo de agrupamento expirou - mostrar número
                if (this.mundo && dado.dano > 0) {
                    this.mundo.adicionarParticula(dado.x, dado.y, dado.critico ? 'critico' : 'dano', Math.max(1, Math.round(dado.dano)));
                }
                delete this.danoAgrupado[key];
            }
        }
    };

    Jogo.prototype._adicionarDanoAgrupado = function(inimigo, dano, critico) {
        var id = inimigo.id || inimigo._idUnico || Math.random().toString(36).substr(2, 9);
        inimigo._idUnico = id;

        if (!this.danoAgrupado[id]) {
            this.danoAgrupado[id] = { dano: 0, tempo: Date.now() / 1000, x: inimigo.x, y: inimigo.y - inimigo.raio - 5, critico: false };
        }
        this.danoAgrupado[id].dano += dano;
        this.danoAgrupado[id].critico = this.danoAgrupado[id].critico || critico;
        this.danoAgrupado[id].x = inimigo.x;
        this.danoAgrupado[id].y = inimigo.y - inimigo.raio - 5;
    };

    // --- ELITE DEATH ORB EXPLOSION ---
    Jogo.prototype._explodirOrbsElite = function(inimigo) {
        if (!inimigo.tipo || inimigo.tipo.indexOf('elite') !== 0 && inimigo.tipo !== 'elite') return;

        // Explodir orbs de XP e ouro ao redor
        for (var i = 0; i < 8; i++) {
            var angulo = (i / 8) * Math.PI * 2;
            var x = inimigo.x + Math.cos(angulo) * 40;
            var y = inimigo.y + Math.sin(angulo) * 40;

            // Orb de XP
            this.mundo.orbsXP.push(new OrbXP(x, y, Math.max(1, Math.floor(inimigo.xp / 4))));

            // Orb de Ouro
            this.mundo.orbsOuro.push(new OrbOuro(x, y, Math.max(1, Math.floor(inimigo.ouro / 4))));
        }

        if (this.mundo) {
            this.mundo.adicionarParticula(inimigo.x, inimigo.y, 'xp', '💥 ELITE!');
            this.mundo.screenShake(8, 0.3);
        }
    };

    // Métodos para a interface da loja
    Jogo.prototype.comprarHeroi = function(heroiId) {
        if (Loja.comprarHeroi(this.save, heroiId)) {
            Salvamento.salvar(this.save);
            this.interface.atualizarLoja(this.save);
            som.botao();
            return true;
        }
        return false;
    };

    Jogo.prototype.comprarMelhoria = function(melhoriaId) {
        if (Loja.comprarMelhoria(this.save, melhoriaId)) {
            Salvamento.salvar(this.save);
            this.interface.atualizarLoja(this.save);
            som.botao();
            return true;
        }
        return false;
    };

    Jogo.prototype.selecionarHeroi = function(heroiId) {
        if (this.save.heroisDesbloqueados.indexOf(heroiId) >= 0) {
            this.save.heroiAtual = heroiId;
            Salvamento.salvar(this.save);
            this.interface.atualizarLoja(this.save);
            som.botao();
        }
    };

    Jogo.prototype.apagarSave = function() {
        if (confirm('Tem certeza que deseja apagar TODO o progresso? Isso não pode ser desfeito.')) {
            Salvamento.apagar();
            this.save = Salvamento.carregar();
            this.interface.atualizarLoja(this.save);
            som.botao();
        }
    };

    return Jogo;
})();

// Iniciar jogo quando DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    var jogo = new Jogo();
    jogo.init();
    window.jogo = jogo;
});