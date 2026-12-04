// Avisos discretos do menu inicial: "Instalar o jogo" e "Apoie com Pix". Uma faixa pequena por vez, nunca durante a partida.
(function() {
    var LKEY = 'masmorra_lembretes', DIA = 864e5;
    var PIX = '79b7e28e-539f-4683-99c1-9b99981e1c4a', NOME = 'HENRIQUE URIEL', CIDADE = 'IMBE';
    var SITE = 'horda-da-masmorra.pages.dev';
    function $(id) { return document.getElementById(id); }

    function ler() {
        var L = null;
        try { L = JSON.parse(localStorage.getItem(LKEY)); } catch (e) {}
        if (!L || !L.inicio) L = { inicio: Date.now(), aberturas: 0, partidas: 0, instVezes: 0, instProx: 0, apoioProx: 0 };
        return L;
    }
    function gravar(L) { try { localStorage.setItem(LKEY, JSON.stringify(L)); } catch (e) {} }
    var L = ler();
    L.aberturas = (L.aberturas || 0) + 1; gravar(L);

    // ---------- contexto ----------
    function instalado() {
        return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches)) || navigator.standalone === true;
    }
    function noItch() { return /itch\.(io|zone)/.test(location.hostname) || (window.top !== window && /itch\.io/.test(document.referrer || '')); }
    function ios() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
    var depois = null; // evento beforeinstallprompt (Android/Chrome)
    window.addEventListener('beforeinstallprompt', function(e) { e.preventDefault(); depois = e; mostrarFaixa(); });
    window.addEventListener('appinstalled', function() { L = ler(); L.instalou = true; gravar(L); esconderFaixa(); });

    // ---------- Pix copia e cola (mesmo formato do Bolso) ----------
    function emv(id, v) { return id + (v.length < 10 ? '0' : '') + v.length + v; }
    function crc16(t) {
        var c = 0xFFFF;
        for (var i = 0; i < t.length; i++) { c ^= t.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) c = (c & 0x8000) ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; }
        return ('0000' + c.toString(16).toUpperCase()).slice(-4);
    }
    function pixCopiaCola(valor) {
        var p = emv('00', '01') + emv('26', emv('00', 'br.gov.bcb.pix') + emv('01', PIX)) + emv('52', '0000') + emv('53', '986') +
            (valor ? emv('54', valor.toFixed(2)) : '') + emv('58', 'BR') + emv('59', NOME) + emv('60', CIDADE) + emv('62', emv('05', '***')) + '6304';
        return p + crc16(p);
    }
    function copiar(txt, aoFim) {
        var campo = $('apoio-campo');
        function manual() { if (campo) { campo.classList.remove('hidden'); campo.value = txt; campo.focus(); campo.select(); } aoFim(false); }
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(function() { aoFim(true); }, manual);
        else manual();
    }

    // ---------- popup (apoio e instruções) ----------
    function popup(html) {
        var p = $('apoio-popup'); if (!p) return null;
        p.querySelector('.popup-miolo').innerHTML = html;
        p.classList.remove('hidden');
        return p;
    }
    function fechar() { var p = $('apoio-popup'); if (p) p.classList.add('hidden'); }

    function abrirApoio() {
        L = ler();
        var p = popup('<h3>Apoie o jogo</h3><p>A Horda da Masmorra é grátis e sem anúncios. Se está curtindo, um Pix de qualquer valor ajuda a continuar.</p>' +
            '<div class="popup-bts"><button data-v="3">Pix R$ 3</button><button data-v="10">Pix R$ 10</button><button data-v="0">Outro valor</button></div>' +
            '<p class="popup-msg" id="apoio-msg"></p><input id="apoio-campo" class="hidden" readonly>' +
            '<div class="popup-bts"><button id="apoio-ja" class="' + (L.pixClicou ? '' : 'hidden') + '">Já apoiei</button><button id="apoio-fechar">Fechar</button></div>');
        if (!p) return;
        Array.prototype.forEach.call(p.querySelectorAll('[data-v]'), function(b) {
            b.onclick = function() {
                var v = +b.getAttribute('data-v');
                copiar(pixCopiaCola(v), function(ok) {
                    L = ler(); L.pixClicou = true; gravar(L); $('apoio-ja').classList.remove('hidden');
                    $('apoio-msg').textContent = ok ? 'Pix copiado. Cole no app do seu banco. Obrigado!' : 'Copie o código abaixo e cole no app do seu banco. Obrigado!';
                });
            };
        });
        $('apoio-ja').onclick = function() { L = ler(); L.apoiou = true; gravar(L); $('apoio-msg').textContent = 'Muito obrigado por apoiar!'; esconderFaixa(); setTimeout(fechar, 1200); };
        $('apoio-fechar').onclick = fechar;
    }

    function abrirInstalar() {
        if (instalado()) { popup('<h3>Já instalado</h3><p>Você já está usando o jogo instalado.</p><div class="popup-bts"><button id="apoio-fechar">Ok</button></div>'); $('apoio-fechar').onclick = fechar; return; }
        if (depois) { depois.prompt(); return; }
        var txt = noItch() ? 'Para instalar, abra <b>' + SITE + '</b> no navegador do celular.' :
            (ios() ? 'No iPhone: toque em <b>Compartilhar</b> (quadrado com seta) e depois em <b>Adicionar à Tela de Início</b>.' :
                'No Chrome: toque nos três pontinhos e depois em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).');
        popup('<h3>Instalar o jogo</h3><p>' + txt + '</p><div class="popup-bts"><button id="apoio-fechar">Entendi</button></div>');
        $('apoio-fechar').onclick = fechar;
    }

    // ---------- faixa pequena no menu ----------
    var mostrouTipo = {}, tipoAtual = null;
    function qual() {
        L = ler(); var agora = Date.now();
        if (!instalado() && !L.instalou && L.aberturas >= 2 && (L.instVezes || 0) < 3 && agora >= (L.instProx || 0) && (noItch() || ios() || depois)) return 'instalar';
        if (!L.apoiou && (L.partidas || 0) >= 3 && (L.apoioVezes || 0) < 3 && agora >= L.inicio + 4 * DIA && agora >= (L.apoioProx || 0)) return 'apoio';
        return null;
    }
    function esconderFaixa() { var f = $('faixa-aviso'); if (f) { f.classList.add('hidden'); f.innerHTML = ''; } tipoAtual = null; }
    function mostrarFaixa() {
        var f = $('faixa-aviso'), menu = $('menu-inicial');
        if (!f || !menu || !menu.classList.contains('ativo') || document.body.classList.contains('jogando')) return;
        if (tipoAtual) return;
        var t = qual(); if (!t) return;
        L = ler();
        if (t === 'instalar') {
            if (!mostrouTipo.instalar) { L.instVezes = (L.instVezes || 0) + 1; gravar(L); }
            var android = !!depois && !noItch() && !ios();
            f.innerHTML = '<span>' + (android ? 'Instale o jogo no celular: abre em tela cheia e funciona sem internet.' :
                (noItch() ? 'Quer instalar? Abra <b>' + SITE + '</b> no navegador do celular.' : 'Para instalar: toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.')) + '</span>' +
                '<div class="faixa-bts">' + (android ? '<button id="faixa-sim">Instalar</button>' : '') + '<button id="faixa-nao">' + (android ? 'Agora não' : 'Entendi') + '</button></div>';
            f.classList.remove('hidden'); tipoAtual = t; mostrouTipo[t] = true;
            var sim = $('faixa-sim'); if (sim) sim.onclick = function() { if (depois) depois.prompt(); esconderFaixa(); };
            $('faixa-nao').onclick = function() { var X = ler(); X.instProx = Date.now() + 15 * DIA; gravar(X); esconderFaixa(); };
        } else {
            if (!mostrouTipo.apoio) { L.apoioVezes = (L.apoioVezes || 0) + 1; gravar(L); }
            f.innerHTML = '<span>O jogo é grátis e sem anúncios. Se está curtindo, um Pix de qualquer valor ajuda a continuar.</span>' +
                '<div class="faixa-bts"><button id="faixa-sim">Apoiar</button><button id="faixa-nao">Agora não</button></div>';
            f.classList.remove('hidden'); tipoAtual = t; mostrouTipo[t] = true;
            $('faixa-sim').onclick = function() { var X = ler(); X.apoioProx = Date.now() + 30 * DIA; gravar(X); esconderFaixa(); abrirApoio(); };
            $('faixa-nao').onclick = function() { var X = ler(); X.apoioProx = Date.now() + 15 * DIA; gravar(X); esconderFaixa(); };
        }
    }

    function iniciar() {
        var menu = $('menu-inicial');
        if (menu && window.MutationObserver) new MutationObserver(function() { if (menu.classList.contains('ativo')) mostrarFaixa(); else esconderFaixa(); }).observe(menu, { attributes: true, attributeFilter: ['class'] });
        // conta partidas iniciadas
        ['btn-iniciar', 'btn-jogar-novamente'].forEach(function(id) {
            var b = $(id); if (b) b.addEventListener('click', function() { var X = ler(); X.partidas = (X.partidas || 0) + 1; gravar(X); }, true);
        });
        var bi = $('btn-instalar-app'), ba = $('btn-apoiar-jogo');
        if (bi) { if (instalado()) bi.classList.add('hidden'); bi.onclick = abrirInstalar; }
        if (ba) ba.onclick = abrirApoio;
        setTimeout(mostrarFaixa, 1200);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

    window.APOIO = { qual: qual, pixCopiaCola: pixCopiaCola, _ler: ler };
})();
