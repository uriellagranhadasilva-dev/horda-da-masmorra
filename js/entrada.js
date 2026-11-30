// Sistema de entrada (teclado + joystick virtual) - Versão unificada
var Entrada = (function() {
    function Entrada() {
        this.teclas = {
            ArrowUp: false,
            ArrowDown: false,
            ArrowLeft: false,
            ArrowRight: false,
            KeyW: false,
            KeyS: false,
            KeyA: false,
            KeyD: false,
            Space: false,
            Escape: false,
            KeyP: false,
            KeyM: false,
            Digit1: false,
            Digit2: false,
            Digit3: false
        };
        this.direcao = { x: 0, y: 0 };
        this.pausarPressionado = false;
        this.pKeyPressionado = false; // Para tecla P
        this.joystickAtivo = false;
        this.joystickPos = { x: 0, y: 0 };
        this.joystickCentro = { x: 60, y: 60 };
        this.touchId = null;

        this._configurarTeclado();
        this._configurarJoystick();
    }

    Entrada.prototype._configurarTeclado = function() {
        var self = this;
        window.addEventListener('keydown', function(e) {
            if (e.code in self.teclas) {
                self.teclas[e.code] = true;
                e.preventDefault();
            }
            if (e.code === 'Space') {
                self.pausarPressionado = true;
            }
            if (e.code === 'KeyP') {
                self.pKeyPressionado = true;
            }
            self._atualizarDirecaoTeclado();
        });

        window.addEventListener('keyup', function(e) {
            if (e.code in self.teclas) {
                self.teclas[e.code] = false;
            }
            if (e.code === 'Space') {
                self.pausarPressionado = false;
            }
            if (e.code === 'KeyP') {
                self.pKeyPressionado = false;
            }
            self._atualizarDirecaoTeclado();
        });
    };

    Entrada.prototype._atualizarDirecaoTeclado = function() {
        var x = 0, y = 0;
        if (this.teclas.ArrowUp || this.teclas.KeyW) y -= 1;
        if (this.teclas.ArrowDown || this.teclas.KeyS) y += 1;
        if (this.teclas.ArrowLeft || this.teclas.KeyA) x -= 1;
        if (this.teclas.ArrowRight || this.teclas.KeyD) x += 1;

        var mag = Math.hypot(x, y);
        if (mag > 0) {
            this.direcao.x = x / mag;
            this.direcao.y = y / mag;
        } else {
            this.direcao.x = 0;
            this.direcao.y = 0;
        }
    };

    Entrada.prototype._configurarJoystick = function() {
        var self = this;
        var base = document.getElementById('joystick-base');
        var stick = document.getElementById('joystick-stick');
        if (!base || !stick) return;

        var joystick = document.getElementById('joystick');

        var iniciar = function(e) {
            var touch = e.touches ? e.touches[0] : e;
            var rect = base.getBoundingClientRect();
            self.joystickCentro = {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2
            };
            self.joystickAtivo = true;
            self.touchId = e.touches ? e.touches[0].identifier : 'mouse';
            joystick.classList.remove('hidden');
            e.preventDefault();
        };

        var mover = function(e) {
            if (!self.joystickAtivo) return;
            var touch = e.touches
                ? Array.from(e.touches).find(function(t) { return t.identifier === self.touchId; })
                : e;
            if (!touch) return;

            var dx = touch.clientX - self.joystickCentro.x;
            var dy = touch.clientY - self.joystickCentro.y;
            var dist = Math.hypot(dx, dy);
            var maxDist = 50;

            if (dist > maxDist) {
                self.joystickPos.x = (dx / dist) * maxDist;
                self.joystickPos.y = (dy / dist) * maxDist;
            } else {
                self.joystickPos.x = dx;
                self.joystickPos.y = dy;
            }

            stick.style.transform = 'translate(' + self.joystickPos.x + 'px, ' + self.joystickPos.y + 'px)';

            var mag = Math.hypot(self.joystickPos.x, self.joystickPos.y);
            if (mag > 5) {
                self.direcao.x = self.joystickPos.x / mag;
                self.direcao.y = self.joystickPos.y / mag;
            } else {
                self.direcao.x = 0;
                self.direcao.y = 0;
            }

            e.preventDefault();
        };

        var finalizar = function(e) {
            if (e.touches) {
                var stillActive = Array.from(e.touches).some(function(t) { return t.identifier === self.touchId; });
                if (stillActive) return;
            }
            self.joystickAtivo = false;
            self.touchId = null;
            self.direcao.x = 0;
            self.direcao.y = 0;
            self.joystickPos = { x: 0, y: 0 };
            stick.style.transform = 'translate(0, 0)';
            // Volta para o canto (dica visual fraca) até o próximo toque
            joystick.classList.remove('flutuando');
            joystick.style.left = '';
            joystick.style.top = '';
            joystick.style.bottom = '';
        };

        // Joystick flutuante: tocar em qualquer lugar da tela faz o joystick aparecer ali
        var tocarLivre = function(e) {
            if (!self.joystickPermitido || self.joystickAtivo || !e.touches || !e.changedTouches.length) return;
            var alvo = e.target;
            if (alvo && alvo.closest && alvo.closest('button, .menu, #menus, #btn-mudo, input, label')) return;
            var t = e.changedTouches[0];
            var w = joystick.offsetWidth || 100;
            var h = joystick.offsetHeight || 100;
            joystick.style.left = (t.clientX - w / 2) + 'px';
            joystick.style.top = (t.clientY - h / 2) + 'px';
            joystick.style.bottom = 'auto';
            joystick.classList.add('flutuando');
            self.joystickCentro = { x: t.clientX, y: t.clientY };
            self.joystickAtivo = true;
            self.touchId = t.identifier;
            e.preventDefault();
        };
        document.addEventListener('touchstart', tocarLivre, { passive: false });

        base.addEventListener('touchstart', iniciar, { passive: false });
        base.addEventListener('mousedown', iniciar);
        window.addEventListener('touchmove', mover, { passive: false });
        window.addEventListener('mousemove', mover);
        window.addEventListener('touchend', finalizar);
        window.addEventListener('mouseup', finalizar);
    };

    Entrada.prototype.obterDirecao = function() {
        return { x: this.direcao.x, y: this.direcao.y };
    };

    Entrada.prototype.consumirPausar = function() {
        if (this.pausarPressionado) {
            this.pausarPressionado = false;
            return true;
        }
        return false;
    };

    // Verificar se tecla P foi pressionada (para pausa alternativa)
    Entrada.prototype.consumirPausarP = function() {
        if (this.pKeyPressionado) {
            this.pKeyPressionado = false;
            return true;
        }
        return false;
    };

    // Verificar e consumir teclas numéricas 1, 2, 3 (para seleção de upgrade)
    Entrada.prototype.consumirNumeroUpgrade = function() {
        if (this.teclas.Digit1) {
            this.teclas.Digit1 = false;
            return 0; // Opção 1
        }
        if (this.teclas.Digit2) {
            this.teclas.Digit2 = false;
            return 1; // Opção 2
        }
        if (this.teclas.Digit3) {
            this.teclas.Digit3 = false;
            return 2; // Opção 3
        }
        return -1;
    };

    // Verificar e consumir tecla M (mutar)
    Entrada.prototype.consumirMudo = function() {
        if (this.teclas.KeyM) {
            this.teclas.KeyM = false;
            return true;
        }
        return false;
    };

    Entrada.prototype.isTouchDevice = function() {
        return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    };

    Entrada.prototype.mostrarJoystick = function(mostrar) {
        var joystick = document.getElementById('joystick');
        this.joystickPermitido = !!(mostrar && this.isTouchDevice());
        if (joystick) {
            if (mostrar && this.isTouchDevice()) {
                joystick.classList.remove('hidden');
            } else {
                joystick.classList.add('hidden');
            }
        }
    };

    Entrada.prototype.init = function(canvas, callbackPausar) {
        this.canvas = canvas;
        this.callbackPausar = callbackPausar;
    };

    return Entrada;
})();

var entrada = new Entrada();