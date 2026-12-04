// Arte do jogo: personagens e inimigos do pacote "0x72 DungeonTileset II" (licença CC0, uso livre).
// O atlas (arte/atlas.png) é recortado aqui e vira sprites no mesmo formato do jogo: sprite[direção][quadro].
// Se a imagem não carregar, o jogo usa os desenhos antigos feitos por código (SpriteFactory).
var ARTE_TILES = {"big_demon_idle_anim_f0":[16,428,32,36],"big_demon_idle_anim_f1":[48,428,32,36],"big_demon_idle_anim_f2":[80,428,32,36],"big_demon_idle_anim_f3":[112,428,32,36],"big_demon_run_anim_f0":[144,428,32,36],"big_demon_run_anim_f1":[176,428,32,36],"big_demon_run_anim_f2":[208,428,32,36],"big_demon_run_anim_f3":[240,428,32,36],"big_zombie_idle_anim_f0":[16,332,32,36],"big_zombie_idle_anim_f1":[48,332,32,36],"big_zombie_idle_anim_f2":[80,332,32,36],"big_zombie_idle_anim_f3":[112,332,32,36],"big_zombie_run_anim_f0":[144,332,32,36],"big_zombie_run_anim_f1":[176,332,32,36],"big_zombie_run_anim_f2":[208,332,32,36],"big_zombie_run_anim_f3":[240,332,32,36],"bomb_f0":[288,320,16,16],"bomb_f1":[304,320,16,16],"bomb_f2":[320,320,16,16],"coin_anim_f0":[289,385,6,7],"coin_anim_f1":[297,385,6,7],"coin_anim_f2":[305,385,6,7],"coin_anim_f3":[313,385,6,7],"flask_big_blue":[304,336,16,16],"flask_big_red":[288,336,16,16],"flask_big_green":[320,336,16,16],"flask_big_yellow":[336,336,16,16],"wizzard_f_idle_anim_f0":[128,132,16,28],"wizzard_f_idle_anim_f1":[144,132,16,28],"wizzard_f_idle_anim_f2":[160,132,16,28],"wizzard_f_idle_anim_f3":[176,132,16,28],"wizzard_f_run_anim_f0":[192,132,16,28],"wizzard_f_run_anim_f1":[208,132,16,28],"wizzard_f_run_anim_f2":[224,132,16,28],"wizzard_f_run_anim_f3":[240,132,16,28],"wizzard_m_idle_anim_f0":[128,164,16,28],"wizzard_m_idle_anim_f1":[144,164,16,28],"wizzard_m_idle_anim_f2":[160,164,16,28],"wizzard_m_idle_anim_f3":[176,164,16,28],"wizzard_m_run_anim_f0":[192,164,16,28],"wizzard_m_run_anim_f1":[208,164,16,28],"wizzard_m_run_anim_f2":[224,164,16,28],"wizzard_m_run_anim_f3":[240,164,16,28],"dwarf_m_idle_anim_f0":[128,292,16,28],"imp_idle_anim_f0":[368,64,16,16],"imp_idle_anim_f1":[384,64,16,16],"imp_idle_anim_f2":[400,64,16,16],"imp_idle_anim_f3":[416,64,16,16],"imp_run_anim_f0":[432,64,16,16],"imp_run_anim_f1":[448,64,16,16],"imp_run_anim_f2":[464,64,16,16],"imp_run_anim_f3":[480,64,16,16],"lizard_f_idle_anim_f0":[128,196,16,28],"lizard_f_idle_anim_f1":[144,196,16,28],"lizard_f_idle_anim_f2":[160,196,16,28],"lizard_f_idle_anim_f3":[176,196,16,28],"lizard_f_run_anim_f0":[192,196,16,28],"lizard_f_run_anim_f1":[208,196,16,28],"lizard_f_run_anim_f2":[224,196,16,28],"lizard_f_run_anim_f3":[240,196,16,28],"dwarf_m_idle_anim_f1":[144,292,16,28],"dwarf_m_idle_anim_f2":[160,292,16,28],"dwarf_m_idle_anim_f3":[176,292,16,28],"dwarf_m_run_anim_f0":[192,292,16,28],"dwarf_m_run_anim_f1":[208,292,16,28],"dwarf_m_run_anim_f2":[224,292,16,28],"dwarf_m_run_anim_f3":[240,292,16,28],"knight_f_idle_anim_f0":[128,68,16,28],"knight_f_idle_anim_f1":[144,68,16,28],"knight_f_idle_anim_f2":[160,68,16,28],"knight_f_idle_anim_f3":[176,68,16,28],"knight_f_run_anim_f0":[192,68,16,28],"knight_f_run_anim_f1":[208,68,16,28],"knight_f_run_anim_f2":[224,68,16,28],"knight_f_run_anim_f3":[240,68,16,28],"dwarf_f_idle_anim_f0":[128,260,16,28],"dwarf_f_idle_anim_f1":[144,260,16,28],"dwarf_f_idle_anim_f2":[160,260,16,28],"dwarf_f_idle_anim_f3":[176,260,16,28],"dwarf_f_run_anim_f0":[192,260,16,28],"dwarf_f_run_anim_f1":[208,260,16,28],"dwarf_f_run_anim_f2":[224,260,16,28],"dwarf_f_run_anim_f3":[240,260,16,28],"wogol_idle_anim_f0":[368,249,16,23],"wogol_idle_anim_f1":[384,249,16,23],"wogol_idle_anim_f2":[400,249,16,23],"wogol_idle_anim_f3":[416,249,16,23],"wogol_run_anim_f0":[432,249,16,23],"wogol_run_anim_f1":[448,249,16,23],"wogol_run_anim_f2":[464,249,16,23],"wogol_run_anim_f3":[480,249,16,23],"zombie_anim_f1":[384,136,16,16],"zombie_anim_f2":[400,136,16,16],"zombie_anim_f3":[416,136,16,16],"tiny_zombie_idle_anim_f0":[368,16,16,16],"tiny_zombie_idle_anim_f1":[384,16,16,16],"tiny_zombie_idle_anim_f2":[400,16,16,16],"tiny_zombie_idle_anim_f3":[416,16,16,16],"tiny_zombie_run_anim_f0":[432,16,16,16],"tiny_zombie_run_anim_f1":[448,16,16,16],"tiny_zombie_run_anim_f2":[464,16,16,16],"tiny_zombie_run_anim_f3":[480,16,16,16],"goblin_idle_anim_f0":[368,40,16,16],"goblin_idle_anim_f1":[384,40,16,16],"goblin_idle_anim_f2":[400,40,16,16],"goblin_idle_anim_f3":[416,40,16,16],"goblin_run_anim_f0":[432,40,16,16],"goblin_run_anim_f1":[448,40,16,16],"goblin_run_anim_f2":[464,40,16,16],"goblin_run_anim_f3":[480,40,16,16],"ice_zombie_anim_f0":[432,136,16,16],"ice_zombie_anim_f1":[448,136,16,16],"ice_zombie_anim_f2":[464,136,16,16],"ice_zombie_anim_f3":[480,136,16,16],"knight_m_idle_anim_f0":[128,100,16,28],"knight_m_idle_anim_f1":[144,100,16,28],"knight_m_idle_anim_f2":[160,100,16,28],"knight_m_idle_anim_f3":[176,100,16,28],"knight_m_run_anim_f0":[192,100,16,28],"knight_m_run_anim_f1":[208,100,16,28],"knight_m_run_anim_f2":[224,100,16,28],"knight_m_run_anim_f3":[240,100,16,28],"crate":[288,408,16,24],"orc_shaman_idle_anim_f0":[368,201,16,23],"orc_shaman_idle_anim_f1":[384,201,16,23],"orc_shaman_idle_anim_f2":[400,201,16,23],"orc_shaman_idle_anim_f3":[416,201,16,23],"orc_shaman_run_anim_f0":[432,201,16,23],"orc_shaman_run_anim_f1":[448,201,16,23],"orc_shaman_run_anim_f2":[464,201,16,23],"orc_shaman_run_anim_f3":[480,201,16,23],"swampy_anim_f0":[432,112,16,16],"swampy_anim_f1":[448,112,16,16],"swampy_anim_f2":[464,112,16,16],"swampy_anim_f3":[480,112,16,16],"muddy_anim_f0":[368,112,16,16],"muddy_anim_f1":[384,112,16,16],"muddy_anim_f2":[400,112,16,16],"muddy_anim_f3":[416,112,16,16],"necromancer_anim_f0":[368,225,16,23],"necromancer_anim_f1":[384,225,16,23],"necromancer_anim_f2":[400,225,16,23],"necromancer_anim_f3":[416,225,16,23],"masked_orc_idle_anim_f0":[368,153,16,23],"masked_orc_idle_anim_f1":[384,153,16,23],"masked_orc_idle_anim_f2":[400,153,16,23],"masked_orc_idle_anim_f3":[416,153,16,23],"masked_orc_run_anim_f0":[432,153,16,23],"masked_orc_run_anim_f1":[448,153,16,23],"masked_orc_run_anim_f2":[464,153,16,23],"masked_orc_run_anim_f3":[480,153,16,23],"orc_warrior_idle_anim_f0":[368,177,16,23],"orc_warrior_idle_anim_f1":[384,177,16,23],"orc_warrior_idle_anim_f2":[400,177,16,23],"orc_warrior_idle_anim_f3":[416,177,16,23],"orc_warrior_run_anim_f0":[432,177,16,23],"orc_warrior_run_anim_f1":[448,177,16,23],"orc_warrior_run_anim_f2":[464,177,16,23],"orc_warrior_run_anim_f3":[480,177,16,23],"skelet_idle_anim_f0":[368,88,16,16],"skelet_idle_anim_f1":[384,88,16,16],"skelet_idle_anim_f2":[400,88,16,16],"skelet_idle_anim_f3":[416,88,16,16],"skelet_run_anim_f0":[432,88,16,16],"skelet_run_anim_f1":[448,88,16,16],"skelet_run_anim_f2":[464,88,16,16],"skelet_run_anim_f3":[480,88,16,16],"skull":[288,432,16,16],"ogre_idle_anim_f0":[16,380,32,36],"ogre_idle_anim_f1":[48,380,32,36],"ogre_idle_anim_f2":[80,380,32,36],"ogre_idle_anim_f3":[112,380,32,36],"ogre_run_anim_f0":[144,380,32,36],"ogre_run_anim_f1":[176,380,32,36],"ogre_run_anim_f2":[208,380,32,36],"ogre_run_anim_f3":[240,380,32,36],"doc_idle_anim_f0":[368,345,16,23],"doc_idle_anim_f1":[384,345,16,23],"doc_idle_anim_f2":[400,345,16,23],"doc_idle_anim_f3":[416,345,16,23],"doc_run_anim_f0":[432,345,16,23],"doc_run_anim_f1":[448,345,16,23],"doc_run_anim_f2":[464,345,16,23],"doc_run_anim_f3":[480,345,16,23],"pumpkin_dude_idle_anim_f0":[368,321,16,23],"pumpkin_dude_idle_anim_f1":[384,321,16,23],"pumpkin_dude_idle_anim_f2":[400,321,16,23],"pumpkin_dude_idle_anim_f3":[416,321,16,23],"pumpkin_dude_run_anim_f0":[432,321,16,23],"pumpkin_dude_run_anim_f1":[448,321,16,23],"pumpkin_dude_run_anim_f2":[464,321,16,23],"pumpkin_dude_run_anim_f3":[480,321,16,23],"angel_idle_anim_f0":[368,304,16,16],"angel_idle_anim_f1":[384,304,16,16],"angel_idle_anim_f2":[400,304,16,16],"angel_idle_anim_f3":[416,304,16,16],"angel_run_anim_f0":[432,304,16,16],"angel_run_anim_f1":[448,304,16,16],"angel_run_anim_f2":[464,304,16,16],"angel_run_anim_f3":[480,304,16,16],"chort_idle_anim_f0":[368,273,16,23],"chort_idle_anim_f1":[384,273,16,23],"chort_idle_anim_f2":[400,273,16,23],"chort_idle_anim_f3":[416,273,16,23],"chort_run_anim_f0":[432,273,16,23],"chort_run_anim_f1":[448,273,16,23],"chort_run_anim_f2":[464,273,16,23],"chort_run_anim_f3":[480,273,16,23],"floor_1":[16,64,16,16],"floor_2":[32,64,16,16],"floor_3":[48,64,16,16],"floor_4":[16,80,16,16],"floor_5":[32,80,16,16],"floor_6":[48,80,16,16],"floor_7":[16,96,16,16],"floor_8":[32,96,16,16],"lizard_m_idle_anim_f0":[128,228,16,28],"lizard_m_idle_anim_f1":[144,228,16,28],"lizard_m_idle_anim_f2":[160,228,16,28],"lizard_m_idle_anim_f3":[176,228,16,28],"lizard_m_run_anim_f0":[192,228,16,28],"lizard_m_run_anim_f1":[208,228,16,28],"lizard_m_run_anim_f2":[224,228,16,28],"lizard_m_run_anim_f3":[240,228,16,28],"elf_f_idle_anim_f0":[128,4,16,28],"elf_f_idle_anim_f1":[144,4,16,28],"elf_f_idle_anim_f2":[160,4,16,28],"elf_f_idle_anim_f3":[176,4,16,28],"elf_f_run_anim_f0":[192,4,16,28],"elf_f_run_anim_f1":[208,4,16,28],"elf_f_run_anim_f2":[224,4,16,28],"elf_f_run_anim_f3":[240,4,16,28],"elf_m_idle_anim_f0":[128,36,16,28],"elf_m_idle_anim_f1":[144,36,16,28],"elf_m_idle_anim_f2":[160,36,16,28],"elf_m_idle_anim_f3":[176,36,16,28],"elf_m_run_anim_f0":[192,36,16,28],"elf_m_run_anim_f1":[208,36,16,28],"elf_m_run_anim_f2":[224,36,16,28],"elf_m_run_anim_f3":[240,36,16,28],"slug_anim_f0":[368,369,16,23],"slug_anim_f1":[384,369,16,23],"slug_anim_f2":[400,369,16,23],"slug_anim_f3":[416,369,16,23],"tiny_slug_anim_f0":[432,376,16,16],"tiny_slug_anim_f1":[448,376,16,16],"tiny_slug_anim_f2":[464,376,16,16],"tiny_slug_anim_f3":[480,376,16,16]};

var ARTE = (function() {
    var A = { pronta: false };
    var img = new Image();
    img.onload = function() { A.pronta = true; };
    img.src = 'arte/atlas.png';

    function quadros(nome) {
        var lista = [];
        for (var i = 0; i < 8; i++) {
            var q = ARTE_TILES[nome + '_f' + i];
            if (!q) break;
            lista.push(q);
        }
        return lista;
    }

    // Troca de canais de cor (variantes de um mesmo desenho, ex.: 'rb' troca vermelho e azul)
    function trocarCores(c, modo) {
        var g = c.getContext('2d');
        var d = g.getImageData(0, 0, c.width, c.height), p = d.data;
        for (var i = 0; i < p.length; i += 4) {
            var r = p[i], gg = p[i + 1], b = p[i + 2];
            if (modo === 'rb') { p[i] = b; p[i + 2] = r; }
            else if (modo === 'rg') { p[i] = gg; p[i + 1] = r; }
            else if (modo === 'gb') { p[i + 1] = b; p[i + 2] = gg; }
        }
        g.putImageData(d, 0, 0);
    }

    function sprite(c) {
        return {
            canvas: c, largura: c.width, altura: c.height,
            desenhar: function(ctx, x, y, escala) {
                escala = escala || 1;
                ctx.drawImage(this.canvas, x, y, this.largura * escala, this.altura * escala);
            },
            // Silhueta branca (clarão de acerto): criada só na primeira vez que o sprite é atingido
            desenharBranco: function(ctx, x, y, w, h) {
                var b = this._branco;
                if (!b) {
                    b = this._branco = document.createElement('canvas');
                    b.width = this.largura; b.height = this.altura;
                    var g = b.getContext('2d');
                    g.drawImage(this.canvas, 0, 0);
                    g.globalCompositeOperation = 'source-in';
                    g.fillStyle = '#ffffff';
                    g.fillRect(0, 0, b.width, b.height);
                }
                ctx.drawImage(b, x, y, w || this.largura, h || this.altura);
            }
        };
    }

    // Um quadro recortado do atlas, ampliado k vezes (pixels nítidos), opcionalmente espelhado e recolorido
    function recorte(q, k, espelhar, cores) {
        var c = document.createElement('canvas');
        c.width = q[2] * k; c.height = q[3] * k;
        var g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        if (espelhar) { g.translate(c.width, 0); g.scale(-1, 1); }
        g.drawImage(img, q[0], q[1], q[2], q[3], 0, 0, c.width, c.height);
        if (cores) trocarCores(c, cores);
        return sprite(c);
    }

    // Conjunto [direção][quadro]: 0 baixo, 1 direita, 2 cima, 3 esquerda (os desenhos olham para a direita; a esquerda é o espelho)
    function conjunto(nome, k, cores) {
        var qs = quadros(nome + '_run_anim');
        if (!qs.length) qs = quadros(nome + '_anim');
        if (!qs.length) qs = quadros(nome + '_idle_anim');
        if (!qs.length) return null;
        var dir = [[], [], [], []];
        for (var f = 0; f < 4; f++) {
            var q = qs[f % qs.length];
            var d = recorte(q, k, false, cores), e = recorte(q, k, true, cores);
            dir[0][f] = d; dir[1][f] = d; dir[2][f] = d; dir[3][f] = e;
        }
        return dir;
    }

    var HEROIS = { aldric: 'knight_m', lira: 'elf_f', morgana: 'wizzard_f', brom: 'dwarf_m', nyx: 'lizard_f', sol: 'doc' };
    // tipo do jogo -> [nome no pacote, ampliação, troca de cores opcional]
    var INIMIGOS = {
        morcego: ['imp', 2], esqueleto: ['skelet', 2], slime: ['muddy', 2], fantasma: ['angel', 2, 'rb'],
        orc: ['orc_warrior', 3], caveiraCapuz: ['necromancer', 2],
        goblin: ['goblin', 2], mascarado: ['masked_orc', 3], chort: ['chort', 2], zumbi: ['tiny_zombie', 2],
        espelho: ['wizzard_m', 2, 'rb'],
        chefe1: ['ogre', 3], chefe2: ['orc_shaman', 5], chefe3: ['big_demon', 3], chefeFinal: ['big_zombie', 4],
        arqueiro: ['elf_m', 2, 'gb'], pulador: ['wogol', 2], chefe4: ['swampy', 6, 'rb'], chefe5: ['wizzard_m', 4, 'rb'], chefe6: ['chort', 5, 'gb']
    };

    A.heroi = function(id) {
        if (!A.pronta || !HEROIS[id]) return null;
        return conjunto(HEROIS[id], 1);
    };
    A.inimigo = function(tipo) {
        if (!A.pronta) return null;
        var base = tipo.replace(/^elite_/, '');
        var d = INIMIGOS[base];
        return d ? conjunto(d[0], d[1], d[2]) : null;
    };
    // Bomba que aparece no chão (item)
    A.item = function(tipo) {
        if (!A.pronta || tipo !== 'bomba' || !ARTE_TILES.bomb_f0) return null;
        return recorte(ARTE_TILES.bomb_f0, 2, false);
    };
    // Enfeites e espinhos do cenário (recortes extras do atlas)
    var PROPS = { coluna: [80,80,16,48], caixote: [288,408,16,24], caveira: [288,432,16,16], espinho0: [16,192,16,16], espinho1: [32,192,16,16], espinho2: [48,192,16,16], espinho3: [64,192,16,16] };
    var propCache = {};
    A.prop = function(nome) {
        if (!A.pronta || !PROPS[nome]) return null;
        return propCache[nome] || (propCache[nome] = recorte(PROPS[nome], 1, false));
    };
    // Lajes do chão (16x16, desenhadas com escala 2). A primeira se repete mais para o chão não ficar "poluído".
    A.tilesChao = function() {
        if (!A.pronta) return null;
        var ids = [1, 1, 1, 1, 2, 2, 3, 4, 5, 6, 7, 8], lista = [];
        for (var i = 0; i < ids.length; i++) {
            var q = ARTE_TILES['floor_' + ids[i]];
            if (q) lista.push(recorte(q, 1, false));
        }
        return lista.length ? lista : null;
    };
    return A;
})();
