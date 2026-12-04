// Interface: HUD, menus, level up, game over, loja, heróis
var Interface = (function() {
    function Interface(jogador, som, callbacks) {
        this.jogador = jogador;
        this.som = som;
        this.callbacks = callbacks;
        this.estado = 'inicio';
        this.opcoesUpgrade = [];
        this.opcaoSelecionada = 0;
        this.jogo = null; // Referência ao jogo principal

        this.cacheElementos();
        this.bindEventos();
    }

    Interface.prototype.cacheElementos = function() {
        this.el = {
            vidaValor: document.getElementById('vida-valor'),
            vidaMax: document.getElementById('vida-max'),
            xpValor: document.getElementById('xp-valor'),
            xpProx: document.getElementById('xp-prox'),
            nivel: document.getElementById('nivel'),
            ouroValor: document.getElementById('ouro-valor'),
            tempoValor: document.getElementById('tempo-valor'),
            opcoesUpgrade: document.getElementById('opcoes-upgrade'),
            tempoFinal: document.getElementById('tempo-final'),
            nivelFinal: document.getElementById('nivel-final'),
            inimigosFinal: document.getElementById('inimigos-final'),
            ouroFinal: document.getElementById('ouro-final'),
            // Loja
            ouroTotal: document.getElementById('ouro-total'),
            listaHerois: document.getElementById('lista-herois'),
            listaMelhorias: document.getElementById('lista-melhorias'),
            btnApagarSave: document.getElementById('btn-apagar-save'),
            // Conquistas
            listaConquistas: document.getElementById('lista-conquistas'),
            btnMudo: document.getElementById('btn-mudo'),
            // Coleção (Etapa 8)
            listaColecao: document.getElementById('lista-colecao'),
            btnVoltarColecao: document.getElementById('btn-voltar-colecao'),
            // Passivos HUD (Etapa 8)
            passivosHud: document.getElementById('passivos-hud'),
            // Etapa 12: Level-up botões
            btnReroll: document.getElementById('btn-reroll'),
            btnSkip: document.getElementById('btn-skip'),
            btnBanir: document.getElementById('btn-banir'),
            rerollUsos: document.getElementById('reroll-usos'),
            banirUsos: document.getElementById('banir-usos'),
            // Etapa 12: Revive HUD
            reviveIcon: document.getElementById('revive-icon'),
            reviveUsos: document.getElementById('revive-usos'),
            // Etapa 12: Evento aviso
            eventoAviso: document.getElementById('evento-aviso')
        };

        // Container para toasts de conquista (Etapa 11)
        this._criarToastContainer();
    };

    Interface.prototype._criarToastContainer = function() {
        var container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 1000; pointer-events: none;';
            document.body.appendChild(container);
        }
        this.toastContainer = container;
        this.toasts = []; // Array de {elemento, tempoRestante, conquista}
    };

    Interface.prototype.bindEventos = function() {
        var self = this;

        // Botão mudo
        if (this.el.btnMudo) {
            this.el.btnMudo.addEventListener('click', function() {
                if (self.som) {
                    var mudo = self.som.toggleMudo();
                    self.el.btnMudo.classList.toggle('mudo', mudo);
                    self.el.btnMudo.textContent = mudo ? '🔇' : '🔊';
                }
            });
        }

        // Abas da loja (Heróis / Melhorias)
        var botoesAbas = document.querySelectorAll('.loja-abas button');
        Array.prototype.forEach.call(botoesAbas, function(btnAba) {
            btnAba.addEventListener('click', function() {
                Array.prototype.forEach.call(botoesAbas, function(b) { b.classList.remove('aba-ativa'); });
                btnAba.classList.add('aba-ativa');
                var conteudos = document.querySelectorAll('.aba-conteudo');
                Array.prototype.forEach.call(conteudos, function(c) { c.classList.remove('ativo'); });
                var alvo = document.getElementById('aba-' + btnAba.getAttribute('data-aba'));
                if (alvo) alvo.classList.add('ativo');
            });
        });

        // Botões do level-up (Etapa 12)
        if (this.el.btnReroll) {
            this.el.btnReroll.addEventListener('click', function() {
                if (self.callbacks.rerollUpgrade) self.callbacks.rerollUpgrade();
            });
        }
        if (this.el.btnSkip) {
            this.el.btnSkip.addEventListener('click', function() {
                if (self.callbacks.skipUpgrade) self.callbacks.skipUpgrade();
            });
        }
        if (this.el.btnBanir) {
            this.el.btnBanir.addEventListener('click', function() {
                if (self.callbacks.banirUpgrade) self.callbacks.banirUpgrade(self.opcaoSelecionada || 0);
            });
        }

        // O tratamento de teclas agora é feito no loop do jogo via entrada.js
        // Este listener fica apenas para teclas de menu que não são tratadas no jogo
        document.addEventListener('keydown', function(e) {
            // Tecla M para mutar (funciona em qualquer estado)
            if (e.key === 'm' || e.key === 'M') {
                if (self.som) {
                    var mudo = self.som.toggleMudo();
                    if (self.el.btnMudo) {
                        self.el.btnMudo.classList.toggle('mudo', mudo);
                        self.el.btnMudo.textContent = mudo ? '🔇' : '🔊';
                    }
                }
                return;
            }

            // Teclas R, X, B para level-up (Etapa 12)
            if (self.estado === 'levelup') {
                if (e.key === 'r' || e.key === 'R') {
                    e.preventDefault();
                    if (self.callbacks.rerollUpgrade) self.callbacks.rerollUpgrade();
                    return;
                }
                if (e.key === 'x' || e.key === 'X') {
                    e.preventDefault();
                    if (self.callbacks.skipUpgrade) self.callbacks.skipUpgrade();
                    return;
                }
                if (e.key === 'b' || e.key === 'B') {
                    e.preventDefault();
                    if (self.callbacks.banirUpgrade) self.callbacks.banirUpgrade(self.opcaoSelecionada || 0);
                    return;
                }

                if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                    e.preventDefault();
                    self.opcaoSelecionada = Math.max(0, self.opcaoSelecionada - 1);
                    self.renderizarOpcoesUpgrade();
                } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
                    e.preventDefault();
                    self.opcaoSelecionada = Math.min(self.opcoesUpgrade.length - 1, self.opcaoSelecionada + 1);
                    self.renderizarOpcoesUpgrade();
                } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    self.selecionarUpgrade(self.opcaoSelecionada);
                } else if (e.key === '1' || e.key === '2' || e.key === '3') {
                    e.preventDefault();
                    var idx = parseInt(e.key, 10) - 1;
                    if (idx >= 0 && idx < self.opcoesUpgrade.length) {
                        self.selecionarUpgrade(idx);
                    }
                }
            } else if (self.estado === 'gameover') {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    self.callbacks.reiniciarJogo();
                } else if (e.key === 'Escape') {
                    e.preventDefault();
                    self.callbacks.voltarMenu();
                }
            } else if (self.estado === 'inicio') {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    self.callbacks.iniciarJogo();
                }
            } else if (self.estado === 'jogando') {
                if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
                    e.preventDefault();
                    self.callbacks.pausar();
                }
            } else if (self.estado === 'pausado') {
                if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
                    e.preventDefault();
                    self.callbacks.continuar();
                }
            } else if (self.estado === 'loja') {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    self.callbacks.voltarMenu();
                }
                // Navegação por abas com teclado
                if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    var abas = document.querySelectorAll('.loja-abas button');
                    var idx = Array.from(abas).findIndex(function(b) { return b.classList.contains('aba-ativa'); });
                    if (e.key === 'ArrowLeft') idx = Math.max(0, idx - 1);
                    else idx = Math.min(abas.length - 1, idx + 1);
                    abas[idx].click();
                    abas[idx].focus();
                }
            } else if (self.estado === 'conquistas') {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    self.callbacks.voltarMenu();
                }
            } else if (self.estado === 'colecao') {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    self.callbacks.voltarMenu();
                }
            } else if (self.estado === 'config') {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    self.callbacks.voltarMenu();
                }
            }
        });

        // Botão conquistas no menu inicial
        var btnConquistas = document.getElementById('btn-conquistas');
        if (btnConquistas) {
            btnConquistas.addEventListener('click', function() {
                self.abrirConquistas();
            });
        }

        // Botão coleção no menu inicial
        var btnColecao = document.getElementById('btn-colecao');
        if (btnColecao) {
            btnColecao.addEventListener('click', function() {
                self.abrirColecao();
            });
        }

        // Botão voltar conquistas
        var btnVoltarConquistas = document.getElementById('btn-voltar-conquistas');
        if (btnVoltarConquistas) {
            btnVoltarConquistas.addEventListener('click', function() {
                self.callbacks.voltarMenu();
            });
        }

        // Botão voltar coleção
        var btnVoltarColecao = document.getElementById('btn-voltar-colecao');
        if (btnVoltarColecao) {
            btnVoltarColecao.addEventListener('click', function() {
                self.callbacks.voltarMenu();
            });
        }

        // Botão controles
        var btnControles = document.getElementById('btn-controles');
        if (btnControles) {
            btnControles.addEventListener('click', function() {
                self.setEstado('controles');
            });
        }

        // Botão configurações (Etapa 10)
        var btnConfig = document.getElementById('btn-config');
        if (btnConfig) {
            btnConfig.addEventListener('click', function() {
                self.setEstado('config');
            });
        }

        // Checkbox tremor de tela
        var configTremor = document.getElementById('config-tremor');
        if (configTremor) {
            // Carregar valor salvo
            if (self.jogo && self.jogo.save && self.jogo.save.configuracoes) {
                configTremor.checked = self.jogo.save.configuracoes.tremorTela !== false;
            }
            configTremor.addEventListener('change', function() {
                if (self.jogo && self.jogo.mundo) {
                    self.jogo.mundo.setTremorAtivo(this.checked);
                }
                if (self.jogo && self.jogo.save) {
                    self.jogo.save.configuracoes.tremorTela = this.checked;
                    Salvamento.salvar(self.jogo.save);
                }
            });
        }

        // Checkbox mutar som
        var configMudo = document.getElementById('config-mudo');
        if (configMudo) {
            configMudo.checked = self.som && self.som.mudo;
            configMudo.addEventListener('change', function() {
                if (self.som) {
                    self.som.toggleMudo();
                }
                if (self.el.btnMudo) {
                    self.el.btnMudo.classList.toggle('mudo', self.som.mudo);
                    self.el.btnMudo.textContent = self.som.mudo ? '🔇' : '🔊';
                }
            });
        }

        // Checkbox música
        var configMusica = document.getElementById('config-musica');
        if (configMusica) {
            configMusica.checked = !self.som || self.som.musicaAtiva;
            configMusica.addEventListener('change', function() {
                if (self.som) self.som.musicaAtiva = this.checked;
                if (self.som && self.som._salvarPrefs) self.som._salvarPrefs();
            });
        }

        // Checkbox modo infinito (Etapa 11) - só visível se desbloqueado
        var configModoInfinitoItem = document.getElementById('config-modo-infinito-item');
        var configModoInfinito = document.getElementById('config-modo-infinito');
        if (configModoInfinitoItem && configModoInfinito && self.jogo && self.jogo.save) {
            var modoDesbloqueado = !!self.jogo.save.modoInfinito;
            configModoInfinitoItem.style.display = modoDesbloqueado ? 'block' : 'none';
            if (modoDesbloqueado) {
                configModoInfinito.checked = !!(self.jogo.save.configuracoes && self.jogo.save.configuracoes.modoInfinitoAtivo);
                configModoInfinito.addEventListener('change', function() {
                    if (self.jogo && self.jogo.save && self.jogo.save.configuracoes) {
                        self.jogo.save.configuracoes.modoInfinitoAtivo = this.checked;
                        Salvamento.salvar(self.jogo.save);
                    }
                });
            }
        }

        // Botão voltar config
        var btnVoltarConfig = document.getElementById('btn-voltar-config');
        if (btnVoltarConfig) {
            btnVoltarConfig.addEventListener('click', function() {
                self.callbacks.voltarMenu();
            });
        }

        // Botão voltar controles
        var btnVoltarControles = document.getElementById('btn-voltar');
        if (btnVoltarControles) {
            btnVoltarControles.addEventListener('click', function() {
                self.callbacks.voltarMenu();
            });
        }

        // Botão Iniciar Jogo (menu inicial)
        var btnIniciar = document.getElementById('btn-iniciar');
        if (btnIniciar) {
            btnIniciar.addEventListener('click', function() {
                self.callbacks.iniciarJogo();
            });
        }

        // Continuar a partida guardada (aparece no menu inicial quando existe uma)
        var btnContinuarPartida = document.getElementById('btn-continuar-partida');
        if (btnContinuarPartida) {
            btnContinuarPartida.addEventListener('click', function() {
                self.callbacks.continuarPartidaSalva();
            });
        }

        // Botões do menu pausa
        var btnContinuar = document.getElementById('btn-continuar');
        if (btnContinuar) {
            btnContinuar.addEventListener('click', function() {
                self.callbacks.continuar();
            });
        }
        var btnReiniciar = document.getElementById('btn-reiniciar');
        if (btnReiniciar) {
            btnReiniciar.addEventListener('click', function() {
                self.callbacks.reiniciarJogo();
            });
        }
        var btnSair = document.getElementById('btn-sair');
        if (btnSair) {
            btnSair.addEventListener('click', function() {
                self.callbacks.voltarMenu();
            });
        }

        // Botões do menu game over
        var btnJogarNovamente = document.getElementById('btn-jogar-novamente');
        if (btnJogarNovamente) {
            btnJogarNovamente.addEventListener('click', function() {
                self.callbacks.reiniciarJogo();
            });
        }
        var btnMenu = document.getElementById('btn-menu');
        if (btnMenu) {
            btnMenu.addEventListener('click', function() {
                self.callbacks.voltarMenu();
            });
        }
    };

    // Mostrar toast de conquista desbloqueada (Etapa 11)
    Interface.prototype.mostrarToastConquista = function(conquista) {
        var self = this;
        var toast = document.createElement('div');
        toast.className = 'toast-conquista';
        toast.style.cssText = 'background: linear-gradient(135deg, #1a1a2e, #16213e); border: 2px solid #ffd93d; border-radius: 8px; padding: 12px 16px; margin-bottom: 8px; display: flex; align-items: center; gap: 12px; min-width: 280px; max-width: 360px; box-shadow: 0 4px 20px rgba(0,0,0,0.5), 0 0 15px rgba(255,217,61,0.3); animation: toastEntrada 0.4s cubic-bezier(0.34, 1.56, 0.64, 1); color: #fff; font-family: inherit;';
        toast.innerHTML =
            '<span class="toast-icone" style="font-size: 28px; filter: drop-shadow(0 0 8px #ffd93d);">' + ICO(conquista.icone) + '</span>' +
            '<div class="toast-texto" style="flex: 1;">' +
            '  <div class="toast-titulo" style="font-weight: bold; color: #ffd93d; font-size: 14px;">Conquista Desbloqueada!</div>' +
            '  <div class="toast-nome" style="font-size: 16px; font-weight: 600;">' + conquista.nome + '</div>' +
            '  <div class="toast-desc" style="font-size: 12px; opacity: 0.8; margin-top: 2px;">' + conquista.desc + '</div>' +
            '</div>';

        this.toastContainer.appendChild(toast);
        this.toasts.push({ elemento: toast, tempoRestante: 3.0, conquista: conquista });

        // Adicionar CSS da animação se não existir
        if (!document.getElementById('toast-styles')) {
            var style = document.createElement('style');
            style.id = 'toast-styles';
            style.textContent =
                '@keyframes toastEntrada { from { opacity: 0; transform: translateX(100px) scale(0.8); } to { opacity: 1; transform: translateX(0) scale(1); } }' +
                '@keyframes toastSaida { from { opacity: 1; transform: translateX(0); } to { opacity: 0; transform: translateX(100px) scale(0.8); } }';
            document.head.appendChild(style);
        }

        // Remover após 3 segundos com animação
        setTimeout(function() {
            toast.style.animation = 'toastSaida 0.3s ease-in forwards';
            setTimeout(function() {
                if (toast.parentNode) toast.parentNode.removeChild(toast);
                var idx = self.toasts.findIndex(function(t) { return t.elemento === toast; });
                if (idx >= 0) self.toasts.splice(idx, 1);
            }, 300);
        }, 3000);
    };

    Interface.prototype.setEstado = function(estado) {
        var anterior = this.estado;
        this.estado = estado;
        // HUD da partida (vida, XP, ouro, tempo) só aparece durante a partida
        var estadosMenu = ['inicio', 'loja', 'config', 'conquistas', 'colecao', 'controles'];
        document.body.classList.toggle('em-menu', estadosMenu.indexOf(estado) >= 0);
        // botões de pausa e zoom só aparecem durante a partida
        document.body.classList.toggle('jogando', estado === 'jogando');
        this.atualizarVisibilidadeTelas();
        if (estado === 'inicio' && this.jogo && this.jogo.atualizarBotaoContinuar) this.jogo.atualizarBotaoContinuar();
        // Música conforme a tela: tema do menu, tema da partida (ou do chefe) e volume baixo em pausas e escolhas
        var s = (typeof som !== 'undefined') ? som : null;
        if (s && s.ativo) {
            var emPartida = (estado === 'jogando' || estado === 'pausado' || estado === 'levelup');
            if (estado === 'gameover') {
                // o som de derrota já para a música
            } else if (emPartida) {
                var chefeAtivo = this.jogo && this.jogo.chefeAtual;
                s.musica(chefeAtivo ? 'chefe' : 'jogo');
                s.musicaPausa(estado !== 'jogando');
            } else if (estado === 'inicio' || estado === 'loja' || estado === 'config' || estado === 'conquistas' || estado === 'colecao' || estado === 'controles') {
                s.musica('menu');
                s.musicaPausa(false);
            }
        }
        // Atualizar tela de configurações ao abrir (Etapa 11)
        if (estado === 'config') {
            this.atualizarConfigTela();
        }
    };

    Interface.prototype.atualizarConfigTela = function() {
        if (!this.jogo || !this.jogo.save) return;
        var configModoInfinitoItem = document.getElementById('config-modo-infinito-item');
        var configModoInfinito = document.getElementById('config-modo-infinito');
        if (configModoInfinitoItem && configModoInfinito) {
            var modoDesbloqueado = !!this.jogo.save.modoInfinito;
            configModoInfinitoItem.style.display = modoDesbloqueado ? 'block' : 'none';
            if (modoDesbloqueado) {
                configModoInfinito.checked = !!(this.jogo.save.configuracoes && this.jogo.save.configuracoes.modoInfinitoAtivo);
            }
        }
        var configTremor = document.getElementById('config-tremor');
        if (configTremor && this.jogo.save.configuracoes) {
            configTremor.checked = this.jogo.save.configuracoes.tremorTela !== false;
        }
        var configMudo = document.getElementById('config-mudo');
        if (configMudo && this.som) {
            configMudo.checked = this.som.mudo;
        }
        var configMusica = document.getElementById('config-musica');
        if (configMusica && this.som) {
            configMusica.checked = this.som.musicaAtiva;
        }
    };

    Interface.prototype.atualizarVisibilidadeTelas = function() {
        var menus = document.querySelectorAll('#menus .menu');
        for (var i = 0; i < menus.length; i++) {
            menus[i].classList.remove('ativo');
        }

        var menuMap = {
            'inicio': 'menu-inicial',
            'jogando': null,
            'pausado': 'menu-pausa',
            'levelup': 'menu-levelup',
            'gameover': 'menu-gameover',
            'loja': 'menu-loja',
            'conquistas': 'menu-conquistas',
            'controles': 'menu-controles',
            'colecao': 'menu-colecao',
            'config': 'menu-config'
        };

        var menuId = menuMap[this.estado];
        if (menuId) {
            document.getElementById(menuId).classList.add('ativo');
        }
    };

    Interface.prototype.atualizarHUD = function() {
        if (!this.jogador) return;

        if (this.el.vidaValor) this.el.vidaValor.textContent = Math.max(0, Math.floor(this.jogador.vida));
        if (this.el.vidaMax) this.el.vidaMax.textContent = this.jogador.vidaMax;
        if (this.el.xpValor) this.el.xpValor.textContent = this.jogador.xp;
        if (this.el.xpProx) this.el.xpProx.textContent = this.jogador.xpProximo;
        if (this.el.nivel) this.el.nivel.textContent = this.jogador.nivel;
        // barras de vida e XP
        var fv = document.getElementById('vida-fill'), fx = document.getElementById('xp-fill');
        if (fv) {
            var pv = Math.max(0, Math.min(1, this.jogador.vida / this.jogador.vidaMax));
            fv.style.width = (pv * 100) + '%';
            fv.classList.toggle('baixa', pv < 0.3);
        }
        if (fx) fx.style.width = Math.max(0, Math.min(100, this.jogador.xp / this.jogador.xpProximo * 100)) + '%';
        if (this.el.ouroValor) this.el.ouroValor.textContent = this.jogador.ouro;

        var mins = Math.floor(this.jogador.tempoSobrevivido / 60);
        var secs = Math.floor(this.jogador.tempoSobrevivido % 60);
        if (this.el.tempoValor) this.el.tempoValor.textContent = mins.toString().padStart(2, '0') + ':' + secs.toString().padStart(2, '0');

        // Atualizar ícones de passivos no HUD (Etapa 8)
        if (this.el.passivosHud && this.jogador.passivos) {
            var html = '';
            this.jogador.passivos.forEach(function(p) {
                html += '<span class="passivo-icone" title="' + p.nome + ' (Nv.' + p.nivel + '/' + p.maxNivel + ')">' + ICO(p.icone) + '</span>';
            });
            this.el.passivosHud.innerHTML = html;
        }
    };

    // ==================== LOJA E HERÓIS ====================
    Interface.prototype.inicializarLoja = function(save, Loja) {
        var self = this;

        // Botões do menu inicial para ir à loja
        var btnLoja = document.getElementById('btn-loja');
        if (btnLoja) {
            btnLoja.addEventListener('click', function() {
                self._lojaDePausa = false;
                self.abrirLoja(save);
            });
        }

        var btnLojaPause = document.getElementById('btn-loja-pause');
        if (btnLojaPause) {
            btnLojaPause.addEventListener('click', function() {
                self._lojaDePausa = true; // Voltar devolve ao menu de pausa em vez de largar a partida
                self.abrirLoja(save);
            });
        }

        var btnLojaGameOver = document.getElementById('btn-loja-gameover');
        if (btnLojaGameOver) {
            btnLojaGameOver.addEventListener('click', function() {
                self._lojaDePausa = false;
                self.abrirLoja(save);
            });
        }

        // Botão voltar da loja
        var btnVoltarLoja = document.getElementById('btn-voltar-loja');
        if (btnVoltarLoja) {
            btnVoltarLoja.addEventListener('click', function() {
                if (self._lojaDePausa) { self._lojaDePausa = false; self.setEstado('pausado'); return; }
                self.callbacks.voltarMenu();
            });
        }

        // Botão apagar save
        if (this.el.btnApagarSave) {
            this.el.btnApagarSave.addEventListener('click', function() {
                if (self.jogo && self.jogo.apagarSave) {
                    self.jogo.apagarSave();
                }
            });
        }
    };

    Interface.prototype.abrirLoja = function(save) {
        this.atualizarLoja(save);
        this.setEstado('loja');
    };

    Interface.prototype.atualizarLoja = function(save) {
        if (!save) return;

        // Atualizar ouro total
        if (this.el.ouroTotal) {
            this.el.ouroTotal.textContent = save.ouroTotal;
        }

        // Renderizar heróis
        this._renderizarHerois(save);

        // Renderizar melhorias
        this._renderizarMelhorias(save);
    };

    Interface.prototype._renderizarHerois = function(save) {
        var container = this.el.listaHerois;
        if (!container) return;
        container.innerHTML = '';

        var herois = Loja.obterTodosHerois();
        var self = this;

        herois.forEach(function(heroi) {
            var desbloqueado = save.heroisDesbloqueados.indexOf(heroi.id) >= 0;
            var selecionado = save.heroiAtual === heroi.id;
            var podeComprar = !desbloqueado && save.ouroTotal >= heroi.custo;

            var div = document.createElement('div');
            div.className = 'item-loja heroi' + (desbloqueado ? ' desbloqueado' : '') + (selecionado ? ' selecionado' : '') + (podeComprar ? ' pode-comprar' : '');
            div.style.borderLeftColor = heroi.cor;

            // Para heróis bloqueados: mostrar silhueta escura + preço
            var spriteHtml = '';
            if (desbloqueado) {
                spriteHtml = '<div class="heroi-retrato-moldura">' +
                    '<canvas class="heroi-sprite-grande" data-heroi="' + heroi.id + '" width="96" height="96"></canvas>' +
                    '</div>';
            } else {
                spriteHtml = '<div class="heroi-retrato-moldura bloqueado">' +
                    '<canvas class="heroi-sprite-silhueta" data-heroi="' + heroi.id + '" width="96" height="96"></canvas>' +
                    '</div>';
            }

            var botoesHtml = '';
            if (!desbloqueado) {
                if (podeComprar) {
                    botoesHtml = '<button class="btn-comprar" data-id="' + heroi.id + '">Comprar por ' + heroi.custo + ' ' + ICO('moeda') + '</button>';
                } else {
                    botoesHtml = '<span class="custo-indisponivel">' + heroi.custo + ' ' + ICO('moeda') + '</span>';
                }
            } else if (!selecionado) {
                botoesHtml = '<button class="btn-selecionar" data-id="' + heroi.id + '">Selecionar</button>';
            } else {
                botoesHtml = '<span class="selecionado-tag">✓ SELECIONADO</span>';
            }

            var classeHtml = heroi.classe ? '<p class="heroi-classe">' + heroi.classe + '</p>' : '';

            div.innerHTML =
                '<div class="heroi-visual">' + spriteHtml + '</div>' +
                '<div class="heroi-info">' +
                '  <h3 style="color:' + heroi.cor + '">' + heroi.nome + '</h3>' +
                classeHtml +
                '  <p class="heroi-desc">' + heroi.desc + '</p>' +
                '  <div class="heroi-stats">' +
                '    <span>' + ICO('coracao') + ' ' + heroi.stats.vida + '</span>' +
                '    <span>' + ICO('bota') + ' ' + (heroi.stats.velocidade * 100).toFixed(0) + '%</span>' +
                '    <span>' + ICO('espada') + ' ' + (heroi.stats.dano * 100).toFixed(0) + '%</span>' +
                '    <span>' + ICO('alvo') + ' ' + (heroi.stats.area * 100).toFixed(0) + '%</span>' +
                '  </div>' +
                '</div>' +
                '<div class="heroi-acao">' + botoesHtml + '</div>';

            // Eventos nos botões
            var btnComprar = div.querySelector('.btn-comprar');
            if (btnComprar) {
                btnComprar.addEventListener('click', function(e) {
                    e.stopPropagation();
                    if (self.jogo && self.jogo.comprarHeroi) {
                        self.jogo.comprarHeroi(heroi.id);
                    }
                });
            }
            var btnSelecionar = div.querySelector('.btn-selecionar');
            if (btnSelecionar) {
                btnSelecionar.addEventListener('click', function(e) {
                    e.stopPropagation();
                    if (self.jogo && self.jogo.selecionarHeroi) {
                        self.jogo.selecionarHeroi(heroi.id);
                    }
                });
            }

            container.appendChild(div);
        });

        // Desenhar sprites nos canvas após adicionar ao DOM
        setTimeout(function() {
            self._desenharSpritesHerois(save);
        }, 0);
    };

    Interface.prototype._desenharSpritesHerois = function(save) {
        var self = this;
        // Sprites normais (desbloqueados) - 6x escala para retrato 96x96 (16*6=96)
        var spritesNormais = document.querySelectorAll('.heroi-sprite-grande');
        spritesNormais.forEach(function(canvas) {
            var heroiId = canvas.getAttribute('data-heroi');
            var heroi = Loja.obterHeroi(heroiId);
            if (heroi && window.SpriteFactory) {
                var ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                var sprites = SpriteFactory.heroi(heroi.cor);
                // Desenhar frame parado (frame 0), de frente (direção 0 = baixo), na maior escala inteira que cabe no quadro
                var sprite = sprites[0][0];
                if (sprite) {
                    var escala = Math.max(1, Math.floor(Math.min(canvas.width, canvas.height) / sprite.largura));
                    var offsetX = (canvas.width - sprite.largura * escala) / 2;
                    var offsetY = (canvas.height - sprite.altura * escala) / 2;
                    sprite.desenhar(ctx, offsetX, offsetY, escala);
                }
            }
        });

        // Silhuetas (bloqueados)
        var spritesSilhueta = document.querySelectorAll('.heroi-sprite-silhueta');
        spritesSilhueta.forEach(function(canvas) {
            var heroiId = canvas.getAttribute('data-heroi');
            var heroi = Loja.obterHeroi(heroiId);
            if (heroi && window.SpriteFactory) {
                var ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                var sprites = SpriteFactory.heroi(heroi.cor); // desenho do herói, pintado de escuro abaixo
                var sprite = sprites[0][0]; // de frente (direção 0 = baixo), frame 0
                if (sprite) {
                    var escala = Math.max(1, Math.floor(Math.min(canvas.width, canvas.height) / sprite.largura));
                    var offsetX = (canvas.width - sprite.largura * escala) / 2;
                    var offsetY = (canvas.height - sprite.altura * escala) / 2;
                    sprite.desenhar(ctx, offsetX, offsetY, escala);
                    // silhueta: só onde há pixels do sprite
                    ctx.globalCompositeOperation = 'source-atop';
                    ctx.fillStyle = '#1c1c34';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.globalCompositeOperation = 'source-over';
                }
            }
        });
    };

    Interface.prototype._renderizarMelhorias = function(save) {
        var container = this.el.listaMelhorias;
        if (!container) return;
        container.innerHTML = '';

        var melhorias = Loja.obterTodasMelhorias();
        var self = this;

        melhorias.forEach(function(melhoria) {
            var nivelAtual = save.melhorias[melhoria.id] || 0;
            var maxNivel = melhoria.maxNivel;
            var custo = nivelAtual < maxNivel ? Loja.calcularCusto(melhoria, nivelAtual) : 0;
            var podeComprar = nivelAtual < maxNivel && save.ouroTotal >= custo;

            var div = document.createElement('div');
            div.className = 'item-loja melhoria' + (nivelAtual >= maxNivel ? ' max-nivel' : '') + (podeComprar ? ' pode-comprar' : '');

            var progressoHtml = '';
            for (var i = 0; i < maxNivel; i++) {
                progressoHtml += '<span class="nivel-pip' + (i < nivelAtual ? ' ativo' : '') + '"></span>';
            }

            var botoesHtml = '';
            if (nivelAtual >= maxNivel) {
                botoesHtml = '<span class="max-tag">MÁX</span>';
            } else if (podeComprar) {
                botoesHtml = '<button class="btn-comprar" data-id="' + melhoria.id + '">Comprar por ' + custo + ' ' + ICO('moeda') + '</button>';
            } else {
                botoesHtml = '<span class="custo-indisponivel">Próx: ' + custo + ' ' + ICO('moeda') + '</span>';
            }

            div.innerHTML =
                '<div class="melhoria-info">' +
                '  <h3>' + melhoria.nome + '</h3>' +
                '  <p class="melhoria-desc">' + melhoria.desc + '</p>' +
                '  <div class="melhoria-niveis">' + progressoHtml + '</div>' +
                '  <span class="melhoria-nivel">Nível ' + nivelAtual + '/' + maxNivel + '</span>' +
                '</div>' +
                '<div class="melhoria-acao">' + botoesHtml + '</div>';

            var btnComprar = div.querySelector('.btn-comprar');
            if (btnComprar) {
                btnComprar.addEventListener('click', function(e) {
                    e.stopPropagation();
                    if (self.jogo && self.jogo.comprarMelhoria) {
                        self.jogo.comprarMelhoria(melhoria.id);
                    }
                });
            }

            container.appendChild(div);
        });
    };
    // ==================== FIM LOJA ====================

    Interface.prototype.mostrarLevelUp = function(opcoes, jogo) {
        this.opcoesUpgrade = opcoes;
        this.opcaoSelecionada = 0;
        if (this.estado !== 'levelup' && this.som) this.som.nivelUp();
        if (jogo && jogo._esconderDica) jogo._esconderDica();
        if (this.estado !== 'levelup' && navigator.vibrate) { try { navigator.vibrate([30, 40, 30]); } catch (e) {} }
        this.setEstado('levelup');
        this.renderizarOpcoesUpgrade();
        // Atualizar botões de level-up (Etapa 12)
        if (jogo && this.atualizarBotoesLevelUp) {
            this.atualizarBotoesLevelUp(jogo.rerollUsos, true, jogo.banirUsos);
        }
    };

    Interface.prototype.renderizarOpcoesUpgrade = function() {
        var container = this.el.opcoesUpgrade;
        if (!container) return;
        container.innerHTML = '';

        var self = this;
        this.opcoesUpgrade.forEach(function(opcao, idx) {
            var div = document.createElement('div');
            var classes = 'opcao-upgrade';
            if (idx === self.opcaoSelecionada) classes += ' selecionado';
            if (opcao.dourado) classes += ' dourado'; // Evolução de união - dourada!
            if (opcao.tipo && opcao.tipo.indexOf('dica_') === 0) classes += ' dica'; // Dicas - cinza
            div.className = classes;
            div.tabIndex = 0;
            div.innerHTML = '<h3>' + opcao.nome + '</h3><p>' + opcao.desc + '</p>';
            div.addEventListener('click', function() { self.selecionarUpgrade(idx); });
            div.addEventListener('mouseenter', function() {
                // só troca o destaque: recriar os cartões aqui faria o clique seguinte se perder
                self.opcaoSelecionada = idx;
                var irmaos = container.children;
                for (var c = 0; c < irmaos.length; c++) {
                    if (c === idx) irmaos[c].classList.add('selecionado');
                    else irmaos[c].classList.remove('selecionado');
                }
            });
            container.appendChild(div);
        });
    };

    Interface.prototype.selecionarUpgrade = function(idx) {
        if (idx < 0 || idx >= this.opcoesUpgrade.length) return;
        if (this.som) this.som.selecionar();
        this.callbacks.selecionarUpgrade(this.opcoesUpgrade[idx]);
        this.setEstado('jogando');
        // Mostrar joystick no celular ao voltar ao jogo
        if (typeof entrada !== 'undefined' && entrada.mostrarJoystick) {
            entrada.mostrarJoystick(true);
        }
    };

    // ==================== ETAPA 12: LEVEL-UP BOTÕES ====================
    Interface.prototype.atualizarBotoesLevelUp = function(rerollUsos, skipDisponivel, banirUsos) {
        if (this.el.rerollUsos) this.el.rerollUsos.textContent = rerollUsos;
        if (this.el.banirUsos) this.el.banirUsos.textContent = banirUsos;
        if (this.el.btnReroll) this.el.btnReroll.disabled = rerollUsos <= 0;
        if (this.el.btnBanir) this.el.btnBanir.disabled = banirUsos <= 0;
        // Skip sempre disponível (ganha ouro)
    };

    // ==================== ETAPA 12: REVIVE HUD ====================
    Interface.prototype.atualizarReviveHUD = function(temRevive, usos) {
        var hud = document.getElementById('revive-hud');
        if (hud) {
            if (temRevive && usos > 0) {
                hud.classList.remove('hidden');
                if (this.el.reviveUsos) this.el.reviveUsos.textContent = usos;
            } else {
                hud.classList.add('hidden');
            }
        }
    };

    // ==================== ETAPA 12: EVENTO AVISO ====================
    Interface.prototype.mostrarEventoAviso = function(texto) {
        if (this.el.eventoAviso) {
            this.el.eventoAviso.textContent = texto;
            this.el.eventoAviso.classList.remove('hidden');
        }
    };

    Interface.prototype.esconderEventoAviso = function() {
        if (this.el.eventoAviso) {
            this.el.eventoAviso.classList.add('hidden');
        }
    };

    // ==================== ETAPA 12: INDICADOR DE BAÚ NA BORDA ====================
    Interface.prototype.mostrarBauIndicador = function(x, y) {
        var indicador = document.getElementById('bau-indicador');
        if (indicador) {
            indicador.style.left = x + 'px';
            indicador.style.top = y + 'px';
            indicador.classList.remove('hidden');
        }
    };

    Interface.prototype.esconderBauIndicador = function() {
        var indicador = document.getElementById('bau-indicador');
        if (indicador) {
            indicador.classList.add('hidden');
        }
    };

    Interface.prototype.mostrarGameOver = function(ouroPartida) {
        if (!this.jogador) return;
        // Título volta ao normal (depois de uma vitória ele ficava "VITÓRIA!" também nas derrotas seguintes);
        // mostrarVitoria troca de novo logo depois de chamar esta função
        var menuFim = document.getElementById('menu-gameover');
        var tituloFim = menuFim ? menuFim.querySelector('h2') : null;
        if (tituloFim) tituloFim.textContent = 'Game Over';
        var btnInf = document.getElementById('btn-continuar-infinito');
        if (btnInf) btnInf.style.display = 'none';

        var mins = Math.floor(this.jogador.tempoSobrevivido / 60);
        var secs = Math.floor(this.jogador.tempoSobrevivido % 60);
        if (this.el.tempoFinal) this.el.tempoFinal.textContent = mins.toString().padStart(2, '0') + ':' + secs.toString().padStart(2, '0');
        if (this.el.nivelFinal) this.el.nivelFinal.textContent = this.jogador.nivel;
        if (this.el.inimigosFinal) this.el.inimigosFinal.textContent = this.jogador.inimigosMortos;
        if (this.el.ouroFinal) this.el.ouroFinal.textContent = ouroPartida || this.jogador.ouro;
        this.setEstado('gameover');
        if (this.som) this.som.gameOver();
    };

    // Tela de vitória (chefe final derrotado): reaproveita o menu de fim de partida
    Interface.prototype.mostrarVitoria = function() {
        if (!this.jogador) return;
        var menu = document.getElementById('menu-gameover');
        var titulo = menu ? menu.querySelector('h2') : null;
        if (titulo) titulo.textContent = '🏆 VITÓRIA! Chefe final derrotado!';

        var self = this;
        var btn = document.getElementById('btn-continuar-infinito');
        if (!btn && menu) {
            btn = document.createElement('button');
            btn.id = 'btn-continuar-infinito';
            btn.textContent = 'Continuar no Modo Infinito';
            btn.addEventListener('click', function() {
                if (titulo) titulo.textContent = 'Game Over';
                btn.style.display = 'none';
                self.setEstado('jogando');
                if (typeof jogo !== 'undefined') jogo.pausado = false;
                if (entrada && entrada.mostrarJoystick) entrada.mostrarJoystick(true);
            });
            menu.insertBefore(btn, menu.querySelector('button'));
        }
        if (btn) btn.style.display = '';
        this.mostrarGameOver(this.jogo && this.jogo.ouroPartida ? this.jogo.ouroPartida : this.jogador.ouro);
        if (titulo) titulo.textContent = '🏆 VITÓRIA! Chefe final derrotado!';
        if (btn) btn.style.display = ''; // (mostrarGameOver esconde o botão por padrão)
    };

    // ==================== CONQUISTAS ====================
    Interface.prototype.abrirConquistas = function() {
        this.renderizarConquistas();
        this.setEstado('conquistas');
    };

    Interface.prototype.renderizarConquistas = function() {
        var container = this.el.listaConquistas;
        if (!container) return;
        container.innerHTML = '';

        var save = this.jogo ? this.jogo.save : Salvamento.carregar();
        var stats = save.estatisticas || {};
        var jogo = this.jogo;

        var self = this;
        Conquistas.obterTodas().forEach(function(c) {
            var desbloqueada = Conquistas.estaDesbloqueada(save, c.id);

            var div = document.createElement('div');
            div.className = 'item-conquista' + (desbloqueada ? ' desbloqueada' : '');
            div.innerHTML =
                '<span class="conquista-icone">' + ICO(c.icone) + '</span>' +
                '<div class="conquista-info">' +
                '  <h3>' + c.nome + '</h3>' +
                '  <p class="conquista-desc">' + c.desc + '</p>' +
                '</div>' +
                '<span class="conquista-tag">' + (desbloqueada ? 'DESBLOQUEADA' : 'BLOQUEADA') + '</span>';

            container.appendChild(div);
        });
    };
    // ==================== FIM CONQUISTAS ====================

    // ==================== COLEÇÃO (Etapa 8) ====================
    Interface.prototype.abrirColecao = function() {
        this.renderizarColecao();
        this.setEstado('colecao');
    };

    Interface.prototype.renderizarColecao = function() {
        var container = this.el.listaColecao;
        if (!container) return;
        container.innerHTML = '';

        var save = this.jogo ? this.jogo.save : Salvamento.carregar();
        var evolucoesDesbloqueadas = save.evolucoesDesbloqueadas || [];
        var evolucoesVistas = save.evolucoesVistas || []; // Etapa 12: rastrear quais já foram vistas

        // Todas as 8 evoluções de união possíveis
        var todasUnioes = [
            { id: 'corteUniao', nome: 'Ceifa Carmesim', desc: 'Corte Largo + Coração de Ferro', icone: 'espada', arma: 'Corte Largo', passivo: 'Coração de Ferro' },
            { id: 'laminaVazioUniao', nome: 'Lâmina do Vazio ∞', desc: 'Lâmina Arcana + Coração de Ferro', icone: 'espada', arma: 'Lâmina Arcana', passivo: 'Coração de Ferro' },
            { id: 'supernovaUniao', nome: 'Supernova ∞', desc: 'Orbe de Fogo + Lente de Cristal', icone: 'estrela', arma: 'Orbe de Fogo', passivo: 'Lente de Cristal' },
            { id: 'tempestadeUniao', nome: 'Tempestade ∞', desc: 'Raio Congelante + Tomo Antigo', icone: 'raio', arma: 'Raio Congelante', passivo: 'Tomo Antigo' },
            { id: 'apocalipseVerdeUniao', nome: 'Apocalipse Verde ∞', desc: 'Nuvem Venenosa + Amuleto Vital', icone: 'caveira', arma: 'Nuvem Venenosa', passivo: 'Amuleto Vital' },
            { id: 'ascensaoUniao', nome: 'Ascensão ∞', desc: 'Luz Sagrada + Trevo Dourado', icone: 'trevo', arma: 'Luz Sagrada', passivo: 'Trevo Dourado' },
            { id: 'abismoUniao', nome: 'Abismo ∞', desc: 'Lâminas Sombrias + Ímã de Alma', icone: 'caveira', arma: 'Lâminas Sombrias', passivo: 'Ímã de Alma' },
            { id: 'cataclismoUniao', nome: 'Cataclismo ∞', desc: 'Martelo de Trovão + Anel de Poder', icone: 'alvo', arma: 'Martelo de Trovão', passivo: 'Anel de Poder' },
            { id: 'tornadoUniao', nome: 'Tornado ∞', desc: 'Cortes de Vento + Botas Leves', icone: 'bota', arma: 'Cortes de Vento', passivo: 'Botas Leves' }
        ];

        var self = this;
        var novasDescobertas = [];
        todasUnioes.forEach(function(u) {
            var desbloqueada = evolucoesDesbloqueadas.indexOf(u.id) >= 0;
            var vista = evolucoesVistas.indexOf(u.id) >= 0;
            var ehNova = desbloqueada && !vista;

            if (ehNova) {
                novasDescobertas.push(u.id);
            }

            var div = document.createElement('div');
            var classes = 'item-colecao' + (desbloqueada ? ' desbloqueada' : '') + (ehNova ? ' nova' : '');
            div.className = classes;
            div.innerHTML =
                '<span class="colecao-icone">' + ICO(u.icone) + '</span>' +
                '<div class="colecao-info">' +
                '  <h3>' + u.nome + '</h3>' +
                '  <p class="colecao-desc">' + u.desc + '</p>' +
                '  <p class="colecao-receita">Receita: ' + u.arma + ' (Nv.Máx) + ' + u.passivo + '</p>' +
                '</div>' +
                '<span class="colecao-tag">' + (desbloqueada ? (ehNova ? 'NOVO!' : 'DESBLOQUEADA') : '???') + '</span>';

            container.appendChild(div);
        });

        // Marcar novas descobertas como vistas ao abrir a coleção
        if (novasDescobertas.length > 0 && this.jogo && this.jogo.save) {
            if (!this.jogo.save.evolucoesVistas) this.jogo.save.evolucoesVistas = [];
            novasDescobertas.forEach(function(id) {
                if (self.jogo.save.evolucoesVistas.indexOf(id) < 0) {
                    self.jogo.save.evolucoesVistas.push(id);
                }
            });
            Salvamento.salvar(this.jogo.save);
        }

        // Resumo
        var total = todasUnioes.length;
        var obtidas = evolucoesDesbloqueadas.length;
        var resumo = document.createElement('div');
        resumo.className = 'colecao-resumo';
        resumo.innerHTML = '<strong>Progresso: ' + obtidas + ' / ' + total + ' evoluções de união descobertas</strong>';
        container.insertBefore(resumo, container.firstChild);
    };
    // ==================== FIM COLEÇÃO ====================

    // Atualizar menu de conquistas para mostrar estado do botão mudo
    Interface.prototype.atualizarBotaoMudo = function() {
        if (this.el.btnMudo && this.som) {
            this.el.btnMudo.classList.toggle('mudo', this.som.mudo);
            this.el.btnMudo.textContent = this.som.mudo ? '🔇' : '🔊';
        }
    };

    return Interface;
})();