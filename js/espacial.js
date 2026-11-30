// Grade espacial (spatial hash) para otimização de colisões e separação de inimigos
// Arquivo carregado antes de inimigos.js e armas.js

var SpatialHash = (function() {
    function SpatialHash(tamanhoCelula) {
        this.tamanhoCelula = tamanhoCelula || 100;
        this.celulas = new Map();
        this._reserva = []; // listas de células reaproveitadas (evita lixo de memória a cada quadro)
    }

    // Chave numérica (mais rápida que texto "x,y"); o mapa tem no máximo ~2000 células de lado
    function _k(gx, gy) { return (gx + 5000) * 20011 + (gy + 5000); }

    SpatialHash.prototype.limpar = function() {
        var reserva = this._reserva;
        this.celulas.forEach(function(arr) { arr.length = 0; reserva.push(arr); });
        this.celulas.clear();
    };

    SpatialHash.prototype.inserir = function(entidade) {
        if (!entidade || !entidade.ativo) return;
        // Só na própria célula: as buscas (obterProximos e separação) já olham as células vizinhas.
        var cx = Math.floor(entidade.x / this.tamanhoCelula);
        var cy = Math.floor(entidade.y / this.tamanhoCelula);
        var chave = _k(cx, cy);
        var arr = this.celulas.get(chave);
        if (!arr) {
            arr = this._reserva.pop() || [];
            this.celulas.set(chave, arr);
        }
        arr.push(entidade);
    };

    // Retorna inimigos próximos (para colisão projétil-inimigo e inimigo mais próximo)
    SpatialHash.prototype.obterProximos = function(x, y, raioBusca) {
        var cx = Math.floor(x / this.tamanhoCelula);
        var cy = Math.floor(y / this.tamanhoCelula);
        var alcanceCelulas = Math.ceil(raioBusca / this.tamanhoCelula);
        var resultados = [];

        for (var gx = cx - alcanceCelulas; gx <= cx + alcanceCelulas; gx++) {
            for (var gy = cy - alcanceCelulas; gy <= cy + alcanceCelulas; gy++) {
                var arr = this.celulas.get(_k(gx, gy));
                if (arr) {
                    for (var i = 0; i < arr.length; i++) {
                        var ent = arr[i];
                        if (ent.ativo) resultados.push(ent);
                    }
                }
            }
        }
        return resultados;
    };

    // Separação entre inimigos (evita acúmulo) - empurra inimigos que estão sobrepostos
    SpatialHash.prototype.separarInimigos = function(inimigos, empurraoForca) {
        empurraoForca = empurraoForca || 0.5; // Força de empurrão (0.5 = suave)

        // Inserir todos inimigos ativos na grade
        this.limpar();
        for (var i = 0; i < inimigos.length; i++) {
            var inimigo = inimigos[i];
            if (inimigo.ativo) { // chefes entram na grade (para os projéteis os acertarem), mas não são empurrados abaixo
                inimigo._ord = i; // ordem neste quadro: cada par é resolvido uma única vez
                this.inserir(inimigo);
            }
        }

        // Para cada inimigo, verificar vizinhos próximos e empurrar
        for (var i = 0; i < inimigos.length; i++) {
            var a = inimigos[i];
            if (!a.ativo || a.ehChefe) continue;

            var cx = Math.floor(a.x / this.tamanhoCelula);
            var cy = Math.floor(a.y / this.tamanhoCelula);

            for (var gx = cx - 1; gx <= cx + 1; gx++) {
                for (var gy = cy - 1; gy <= cy + 1; gy++) {
                    var arr = this.celulas.get(_k(gx, gy));
                    if (!arr) continue;

                    for (var j = 0; j < arr.length; j++) {
                        var b = arr[j];
                        if (b === a || !b.ativo || b.ehChefe || b._ord <= a._ord) continue;

                        var dx = b.x - a.x;
                        var dy = b.y - a.y;
                        var minDist = a.raio + b.raio;
                        var d2 = dx * dx + dy * dy;
                        if (d2 >= minDist * minDist || d2 === 0) continue; // longe demais: sem raiz quadrada
                        var dist = Math.sqrt(d2);

                        if (dist < minDist && dist > 0) {
                            var empurre = (minDist - dist) * empurraoForca;
                            var fator = empurre / dist;
                            a.x -= dx * fator;
                            a.y -= dy * fator;
                            b.x += dx * fator;
                            b.y += dy * fator;
                        }
                    }
                }
            }
        }
    };

    return SpatialHash;
})();