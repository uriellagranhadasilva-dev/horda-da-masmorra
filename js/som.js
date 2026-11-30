// Sistema de som e música sintetizados (Web Audio API), sem arquivos de áudio
var Som = (function() {
    function nota(m) { return 440 * Math.pow(2, (m - 69) / 12); }

    function Som() {
        this.ctx = null;
        this.mudo = false;
        this.musicaAtiva = true;
        this.ativo = false;
        this.master = null;
        this.sfxBus = null;
        this.musicBus = null;
        this.ruidoBuf = null;
        this._ultimo = {};
        this._combo = 0;
        this._comboTempo = 0;
        // estado da música
        this._modo = null;
        this._intens = 0.2;
        this._passo = 0;
        this._prox = 0;
        this._timer = null;
        this._pausado = false;
        this._carregarPrefs();
    }

    Som.prototype.VOL_MUSICA = 0.32; // volume normal da música (baixa para os efeitos aparecerem)
    Som.prototype.VOL_MUSICA_PAUSA = 0.1;

    Som.prototype._carregarPrefs = function() {
        try {
            var p = JSON.parse(localStorage.getItem('masmorra_som') || '{}');
            if (typeof p.mudo === 'boolean') this.mudo = p.mudo;
            if (typeof p.musica === 'boolean') this.musicaAtiva = p.musica;
        } catch (e) { /* sem armazenamento: usa padrão */ }
    };

    Som.prototype._salvarPrefs = function() {
        try { localStorage.setItem('masmorra_som', JSON.stringify({ mudo: this.mudo, musica: this.musicaAtiva })); } catch (e) {}
    };

    // ctxExterno: permite testar com OfflineAudioContext sem tocar nada
    Som.prototype.init = function(ctxExterno) {
        if (this.ctx) return;
        var AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = ctxExterno || new AC();
        var c = this.ctx;
        this.master = c.createGain();
        this.master.gain.value = this.mudo ? 0 : 0.9;
        var comp = c.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
        this.master.connect(comp);
        comp.connect(c.destination);
        this.sfxBus = c.createGain(); this.sfxBus.gain.value = 3; this.sfxBus.connect(this.master);
        this.musicBus = c.createGain(); this.musicBus.gain.value = this.VOL_MUSICA; this.musicBus.connect(this.master);
        var n = Math.floor(c.sampleRate * 1);
        this.ruidoBuf = c.createBuffer(1, n, c.sampleRate);
        var d = this.ruidoBuf.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this.ativo = true;
    };

    Som.prototype.resume = function() {
        if (this.ctx && this.ctx.state === 'suspended' && this.ctx.resume) this.ctx.resume();
    };

    Som.prototype.toggleMudo = function() {
        this.mudo = !this.mudo;
        if (this.master) this.master.gain.value = this.mudo ? 0 : 0.9;
        this._salvarPrefs();
        return this.mudo;
    };

    Som.prototype.toggleMusica = function() {
        this.musicaAtiva = !this.musicaAtiva;
        this._salvarPrefs();
        return this.musicaAtiva;
    };

    // Limita a frequência de um efeito (ms entre disparos)
    Som.prototype._ok = function(chave, ms) {
        var t = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        if (this._ultimo[chave] && t - this._ultimo[chave] < ms) return false;
        this._ultimo[chave] = t;
        return true;
    };

    // Nota com envelope. slide: frequência final (opcional). destino: barramento (padrão efeitos)
    Som.prototype.tocar = function(freq, duracao, tipo, volume, inicio, slide, destino) {
        if (!this.ativo || this.mudo || !this.ctx) return;
        var c = this.ctx;
        var t0 = c.currentTime + (inicio || 0);
        var dur = duracao || 0.1;
        var vol = volume || 0.1;
        var osc = c.createOscillator();
        var g = c.createGain();
        osc.type = tipo || 'square';
        osc.frequency.setValueAtTime(freq, t0);
        if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.008, dur * 0.3));
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g);
        g.connect(destino || this.sfxBus);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
    };

    Som.prototype.ruido = function(duracao, volume, inicio, freqFiltro, tipoFiltro, destino) {
        if (!this.ativo || this.mudo || !this.ctx || !this.ruidoBuf) return;
        var c = this.ctx;
        var t0 = c.currentTime + (inicio || 0);
        var dur = duracao || 0.1;
        var src = c.createBufferSource();
        src.buffer = this.ruidoBuf;
        var f = c.createBiquadFilter();
        f.type = tipoFiltro || 'lowpass';
        f.frequency.value = freqFiltro || 1500;
        var g = c.createGain();
        g.gain.setValueAtTime(volume || 0.1, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        src.connect(f); f.connect(g); g.connect(destino || this.sfxBus);
        src.start(t0, Math.random() * 0.5);
        src.stop(t0 + dur + 0.02);
    };

    // ===================== EFEITOS =====================
    Som.prototype.tiro = function() {
        if (!this._ok('tiro', 70)) return;
        this.tocar(900, 0.07, 'triangle', 0.08, 0, 500);
    };

    Som.prototype.dano = function() { // herói leva dano
        if (!this._ok('dano', 120)) return;
        this.tocar(220, 0.18, 'sawtooth', 0.12, 0, 90);
        this.ruido(0.12, 0.1, 0, 900);
    };

    Som.prototype.inimigoMorte = function() {
        if (!this._ok('morte', 45)) return;
        var v = 1 + (Math.random() - 0.5) * 0.25;
        this.tocar(420 * v, 0.09, 'square', 0.07, 0, 180 * v);
        this.ruido(0.06, 0.06, 0, 2500, 'highpass');
    };

    Som.prototype.ouro = function() {
        if (!this._ok('ouro', 55)) return;
        var t = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        this._combo = (t - this._comboTempo < 700) ? Math.min(this._combo + 1, 7) : 0;
        this._comboTempo = t;
        var f = 880 * Math.pow(2, this._combo / 12);
        this.tocar(f, 0.07, 'triangle', 0.09);
        this.tocar(f * 1.5, 0.09, 'triangle', 0.06, 0.045);
    };

    Som.prototype.nivelUp = function() {
        if (!this._ok('nivel', 120)) return;
        var ns = [60, 64, 67, 72];
        for (var i = 0; i < ns.length; i++) this.tocar(nota(ns[i]), 0.22, 'triangle', 0.1, i * 0.08);
        this.tocar(nota(79), 0.5, 'sine', 0.08, 0.34);
    };

    Som.prototype.evolucao = function() {
        var ns = [57, 61, 64, 69, 73, 76, 81];
        for (var i = 0; i < ns.length; i++) this.tocar(nota(ns[i]), 0.3, 'sawtooth', 0.05, i * 0.07);
        for (var j = 0; j < ns.length; j++) this.tocar(nota(ns[j] + 12), 0.45, 'triangle', 0.06, 0.1 + j * 0.07);
        this.ruido(0.5, 0.05, 0.3, 6000, 'highpass');
    };

    Som.prototype.bau = function() {
        this.tocar(nota(67), 0.12, 'triangle', 0.08, 0);
        this.tocar(nota(72), 0.12, 'triangle', 0.08, 0.1);
        this.tocar(nota(76), 0.12, 'triangle', 0.08, 0.2);
        this.tocar(nota(84), 0.5, 'sine', 0.07, 0.3);
        this.ruido(0.3, 0.04, 0.05, 7000, 'highpass');
    };

    Som.prototype.cura = function() {
        this.tocar(nota(72), 0.18, 'sine', 0.1);
        this.tocar(nota(79), 0.3, 'sine', 0.09, 0.1);
    };

    Som.prototype.ima = function() {
        this.tocar(300, 0.4, 'sine', 0.1, 0, 1400);
        this.tocar(450, 0.4, 'triangle', 0.05, 0.05, 2000);
    };

    Som.prototype.explosao = function() {
        this.ruido(0.7, 0.3, 0, 900);
        this.tocar(140, 0.6, 'sawtooth', 0.2, 0, 35);
        this.tocar(70, 0.7, 'square', 0.12, 0, 30);
    };

    Som.prototype.relogio = function() {
        for (var i = 0; i < 6; i++) this.tocar(i % 2 ? 1300 : 1000, 0.05, 'square', 0.04, i * 0.12);
        this.tocar(nota(48), 0.8, 'sine', 0.1, 0.1, 40);
    };

    Som.prototype.alerta = function() { // aviso de evento
        for (var i = 0; i < 3; i++) {
            this.tocar(520, 0.14, 'square', 0.07, i * 0.22);
            this.tocar(390, 0.14, 'square', 0.07, i * 0.22 + 0.11);
        }
    };

    Som.prototype.revive = function() {
        this.tocar(nota(40), 0.5, 'sawtooth', 0.15, 0, nota(52));
        var ns = [64, 67, 72, 76, 79];
        for (var i = 0; i < ns.length; i++) this.tocar(nota(ns[i]), 0.3, 'triangle', 0.08, 0.15 + i * 0.07);
        this.ruido(0.5, 0.15, 0, 700);
    };

    Som.prototype.rolar = function() {
        this.tocar(500, 0.06, 'square', 0.05);
        this.tocar(700, 0.06, 'square', 0.05, 0.06);
        this.tocar(900, 0.08, 'square', 0.05, 0.12);
    };

    Som.prototype.banir = function() {
        this.tocar(300, 0.2, 'sawtooth', 0.08, 0, 100);
        this.ruido(0.15, 0.06, 0, 1200);
    };

    Som.prototype.botao = function() {
        if (!this._ok('botao', 40)) return;
        this.tocar(760, 0.05, 'sine', 0.06);
    };

    Som.prototype.selecionar = function() {
        this.tocar(nota(72), 0.08, 'triangle', 0.07);
        this.tocar(nota(79), 0.12, 'triangle', 0.07, 0.06);
    };

    Som.prototype.gameOver = function() {
        this.musicaParar();
        var ns = [57, 55, 52, 45];
        for (var i = 0; i < ns.length; i++) this.tocar(nota(ns[i]), 0.5, 'sawtooth', 0.1, i * 0.28, nota(ns[i]) * 0.97);
        this.ruido(0.8, 0.06, 0.5, 400);
    };

    Som.prototype.vitoria = function() {
        this.musicaParar();
        var ns = [60, 64, 67, 72, 67, 72, 76, 79, 84];
        for (var i = 0; i < ns.length; i++) {
            this.tocar(nota(ns[i]), 0.3, 'square', 0.06, i * 0.14);
            this.tocar(nota(ns[i] - 12), 0.3, 'triangle', 0.08, i * 0.14);
        }
        this.tocar(nota(84), 1.2, 'triangle', 0.09, 1.3);
        this.tocar(nota(72), 1.2, 'triangle', 0.07, 1.3);
        this.tocar(nota(67), 1.2, 'triangle', 0.07, 1.3);
    };

    Som.prototype.chefeSpawn = function() {
        this.tocar(110, 0.7, 'sawtooth', 0.18, 0, 55);
        this.tocar(82, 0.8, 'sawtooth', 0.14, 0.1, 41);
        this.ruido(0.5, 0.1, 0, 500);
    };

    Som.prototype.chefeSpawnGolem = function() {
        this.tocar(60, 0.8, 'sawtooth', 0.22, 0, 40);
        this.tocar(50, 0.9, 'square', 0.16, 0.1, 35);
        this.ruido(0.9, 0.2, 0, 300);
        this.tocar(120, 0.3, 'triangle', 0.1, 0.25);
    };

    Som.prototype.chefeSpawnLich = function() {
        this.tocar(400, 0.6, 'sine', 0.12, 0, 380);
        this.tocar(600, 0.5, 'sine', 0.09, 0.1, 640);
        this.tocar(800, 0.7, 'triangle', 0.1, 0.2, 760);
        this.tocar(nota(45), 1, 'sawtooth', 0.08, 0.1);
    };

    Som.prototype.chefeSpawnDragao = function() {
        this.tocar(80, 0.9, 'sawtooth', 0.25, 0, 45);
        this.tocar(200, 0.6, 'square', 0.14, 0.1, 90);
        this.ruido(1.1, 0.2, 0, 1400);
        this.tocar(60, 0.9, 'sawtooth', 0.2, 0.35, 38);
    };

    // ===================== MÚSICA =====================
    // Progressões (raiz do baixo e tríade) em Lá menor
    var PROG_JOGO = [
        { b: 45, a: [57, 60, 64] },  // Am
        { b: 41, a: [53, 57, 60] },  // F
        { b: 48, a: [60, 64, 67] },  // C
        { b: 43, a: [55, 59, 62] }   // G
    ];
    var PROG_CHEFE = [
        { b: 45, a: [57, 60, 64] },  // Am
        { b: 41, a: [53, 57, 60] },  // F
        { b: 40, a: [52, 56, 59] },  // E
        { b: 40, a: [52, 56, 59] }   // E
    ];
    var PROG_MENU = [
        { b: 45, a: [57, 60, 64] },
        { b: 43, a: [55, 59, 62] },
        { b: 41, a: [53, 57, 60] },
        { b: 43, a: [55, 59, 62] }
    ];
    var MELODIA = [  // 4 compassos x 16 passos (0 = pausa), pentatônica menor de Lá
        [76, 0, 0, 0, 72, 0, 74, 0, 0, 0, 72, 0, 69, 0, 0, 0],
        [77, 0, 0, 0, 74, 0, 72, 0, 0, 0, 69, 0, 72, 0, 0, 0],
        [79, 0, 0, 0, 76, 0, 72, 0, 0, 0, 76, 0, 79, 0, 81, 0],
        [79, 0, 76, 0, 74, 0, 0, 0, 72, 0, 0, 0, 69, 0, 0, 0]
    ];

    Som.prototype.musica = function(modo) {
        if (!this.ativo) return;
        if (this._modo === modo && this._timer) return;
        this._modo = modo;
        if (!this._timer) {
            this._passo = 0;
            this._prox = this.ctx.currentTime + 0.1;
            var self = this;
            this._timer = setInterval(function() { self._agendar(0.25); }, 60);
        }
        // fade-in rápido ao trocar de modo
        if (this.musicBus && this.ctx.currentTime !== undefined) {
            var t = this.ctx.currentTime;
            try {
                this.musicBus.gain.cancelScheduledValues(t);
                this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, t);
                this.musicBus.gain.linearRampToValueAtTime(this._pausado ? this.VOL_MUSICA_PAUSA : this.VOL_MUSICA, t + 0.8);
            } catch (e) {}
        }
    };

    Som.prototype.musicaParar = function() {
        if (this._timer) { clearInterval(this._timer); this._timer = null; }
        this._modo = null;
    };

    Som.prototype.musicaIntensidade = function(x) {
        this._intens = Math.max(0, Math.min(1, x));
    };

    Som.prototype.musicaPausa = function(sim) { // abaixa o volume na pausa/menus
        this._pausado = !!sim;
        if (!this.musicBus || !this.ctx) return;
        var t = this.ctx.currentTime;
        try {
            this.musicBus.gain.cancelScheduledValues(t);
            this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, t);
            this.musicBus.gain.linearRampToValueAtTime(sim ? this.VOL_MUSICA_PAUSA : this.VOL_MUSICA, t + 0.3);
        } catch (e) {}
    };

    // agenda notas até "adiante" segundos no futuro (também usado nos testes offline)
    Som.prototype._agendar = function(adiante) {
        if (!this.ctx || !this._modo) return;
        var c = this.ctx;
        if (this._prox < c.currentTime - 0.5) this._prox = c.currentTime + 0.05; // aba ficou em segundo plano
        var bpm = this._bpm();
        var passoDur = 60 / bpm / 4; // semicolcheia
        while (this._prox < c.currentTime + adiante) {
            if (!this.mudo && this.musicaAtiva) this._tocarPasso(this._prox, this._passo, passoDur);
            this._prox += passoDur;
            this._passo++;
        }
    };

    Som.prototype._bpm = function() {
        if (this._modo === 'menu') return 78;
        if (this._modo === 'chefe') return 146;
        return 108 + 26 * this._intens;
    };

    Som.prototype._tocarPasso = function(t, passo, d) {
        var modo = this._modo, I = this._intens, B = this.musicBus;
        var prog = modo === 'chefe' ? PROG_CHEFE : (modo === 'menu' ? PROG_MENU : PROG_JOGO);
        var comp = Math.floor(passo / 16) % 4;
        var p = passo % 16;
        var acorde = prog[comp];
        var tipoBaixo = modo === 'chefe' ? 'sawtooth' : 'triangle';

        // baixo (colcheias; no chefe, semicolcheias)
        var tocaBaixo = modo === 'chefe' ? (p % 2 === 0) : (p % 4 === 0 || p === 6 || p === 14);
        if (tocaBaixo) {
            var oitava = (p === 6 || p === 14) ? 12 : 0;
            this._nota(nota(acorde.b + oitava), d * 3.2, tipoBaixo, modo === 'chefe' ? 0.16 : 0.2, t, B);
        }
        // pad (acorde sustentado, uma vez por compasso)
        if (p === 0) {
            for (var i = 0; i < acorde.a.length; i++) this._nota(nota(acorde.a[i]), d * 15, 'sine', modo === 'menu' ? 0.07 : 0.045, t, B, 0.15);
        }
        // arpejo (a partir de intensidade baixa; no menu sempre suave)
        if (modo === 'menu' ? (p % 2 === 0) : (I > 0.25 && p % 2 === 0)) {
            var n = acorde.a[(p / 2) % acorde.a.length | 0];
            this._nota(nota(n + 12), d * 1.8, modo === 'chefe' ? 'square' : 'triangle', modo === 'menu' ? 0.05 : 0.04, t, B);
        }
        if (modo === 'menu') return;

        // percussão
        if ((I > 0.15 || modo === 'chefe') && (p === 0 || p === 8)) this._bumbo(t, B);
        if (I > 0.45 || modo === 'chefe') {
            if (p % 4 === 2) this._chimbal(t, B, 0.05);
        }
        if ((I > 0.6 || modo === 'chefe') && (p === 4 || p === 12)) this._caixa(t, B);
        if (modo === 'chefe' && (p === 14)) this._bumbo(t, B);
        // melodia
        if (modo === 'jogo' && I > 0.55) {
            var m = MELODIA[comp][p];
            if (m) this._nota(nota(m), d * 3.5, 'square', 0.035, t, B);
        }
        if (modo === 'chefe') {
            var m2 = MELODIA[comp][p];
            if (m2) this._nota(nota(m2), d * 3, 'sawtooth', 0.03, t, B);
        }
    };

    // nota agendada em tempo absoluto
    Som.prototype._nota = function(freq, dur, tipo, vol, t0, destino, ataque) {
        var c = this.ctx;
        var osc = c.createOscillator();
        var g = c.createGain();
        osc.type = tipo;
        osc.frequency.value = freq;
        var a = ataque || 0.01;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + a);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, a + 0.02));
        osc.connect(g); g.connect(destino);
        osc.start(t0);
        osc.stop(t0 + Math.max(dur, a + 0.02) + 0.02);
    };

    Som.prototype._bumbo = function(t0, destino) {
        var c = this.ctx;
        var osc = c.createOscillator(), g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, t0);
        osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.12);
        g.gain.setValueAtTime(0.55, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
        osc.connect(g); g.connect(destino);
        osc.start(t0); osc.stop(t0 + 0.18);
    };

    Som.prototype._chimbal = function(t0, destino, vol) {
        var c = this.ctx;
        var src = c.createBufferSource(); src.buffer = this.ruidoBuf;
        var f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
        var g = c.createGain();
        g.gain.setValueAtTime(vol, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
        src.connect(f); f.connect(g); g.connect(destino);
        src.start(t0, Math.random() * 0.5); src.stop(t0 + 0.06);
    };

    Som.prototype._caixa = function(t0, destino) {
        var c = this.ctx;
        var src = c.createBufferSource(); src.buffer = this.ruidoBuf;
        var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900;
        var g = c.createGain();
        g.gain.setValueAtTime(0.16, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
        src.connect(f); f.connect(g); g.connect(destino);
        src.start(t0, Math.random() * 0.5); src.stop(t0 + 0.14);
        this._nota(190, 0.08, 'triangle', 0.1, t0, destino);
    };

    return Som;
})();

var som = new Som();
