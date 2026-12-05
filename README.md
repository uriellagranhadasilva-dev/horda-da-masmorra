<div align="center">

# ⚔️ Horda da Masmorra

**Sobreviva a hordas de monstros numa masmorra infinita, evolua suas armas e derrote o Senhor da Masmorra.**

Um jogo de ação *survivors-like* em pixel art, feito em JavaScript puro. Roda direto no navegador, no celular e no PC, e pode ser instalado como app.

[![Jogar agora](https://img.shields.io/badge/%E2%96%B6%20JOGAR%20AGORA-horda--da--masmorra.pages.dev-2f6b3a?style=for-the-badge)](https://horda-da-masmorra.pages.dev)

![Direitos reservados](https://img.shields.io/badge/c%C3%B3digo-todos%20os%20direitos%20reservados-c8963e)
![Arte CC0](https://img.shields.io/badge/arte-CC0-7fd4ff)
![JavaScript](https://img.shields.io/badge/JavaScript-puro-ffd93d)
![PWA](https://img.shields.io/badge/PWA-instal%C3%A1vel-6bcb77)
![Sem anúncios](https://img.shields.io/badge/an%C3%BAncios-nenhum-e04050)

<img src="docs/menu.jpg" alt="Tela inicial do jogo" width="640">

</div>

---

## 🎮 Como é o jogo

Você é um herói sozinho no meio de uma masmorra sem fim. Os monstros não param de chegar, e as armas atiram sozinhas. Seu trabalho é **se mover, desviar, coletar cristais de XP e montar a melhor combinação de armas e itens** antes que a horda te alcance.

| Chefes | Escolha de melhorias |
|:--:|:--:|
| <img src="docs/partida-chefe.jpg" alt="Partida contra a Rainha das Teias" width="420"> | <img src="docs/subiu-de-nivel.jpg" alt="Tela de subir de nível" width="420"> |

## ✨ Destaques

- **6 heróis** com estilos diferentes: Aldric, Lira, Morgana, Brom, Nyx e Sol.
- **Mais de 40 armas e evoluções:** 9 famílias de armas (Lâmina Arcana, Orbe de Fogo, Raio Congelante, Nuvem Venenosa, Luz Sagrada, Lâminas Sombrias, Martelo de Trovão, Cortes de Vento, Arco Silvestre), mais armas de área (Lâminas Guardiãs e Aura Ardente).
- **Evoluções de união:** junte uma arma no nível máximo com o item certo e ela vira uma versão ∞ muito mais forte. Há uma coleção para descobrir todas.
- **8 itens passivos** e **escolha de melhoria a cada nível**, com opção de rolar de novo, pular ou banir.
- **7 chefes**, incluindo Gólem de Pedra, Lich Sombrio, Dragão Ancião, Rainha das Teias, Mago dos Espelhos, Devorador de Sombras e o **Senhor da Masmorra** no final. Cada um tem ataques com aviso no chão.
- **Inimigos variados:** esqueletos, orcs, fantasmas, goblins, arqueiros que atiram de longe e pulões que saltam em cima de você depois de um aviso.
- **Eventos durante a partida:** enxames, cercos, hordas de elites, tesouros, muralhas e a Lua de Sangue (XP em dobro, mas muito mais monstros).
- **Cenário que muda:** a cada 3 minutos você entra num bioma novo (Masmorra, Cripta Gélida, Caverna de Lava, Pântano Sombrio), com espinhos, lava e veneno no chão.
- **Loja e progressão:** gaste o ouro em heróis e melhorias permanentes. Mais de 20 conquistas.
- **3 dificuldades:** Normal, Difícil e Pesadelo, com mais ouro e XP nas mais difíceis.
- **Partida salva automaticamente:** feche o jogo e volte depois de onde parou.

## 🕹️ Controles

| Plataforma | Como jogar |
|---|---|
| **Celular** | Toque e arraste em qualquer lugar da tela para andar. |
| **PC** | `W` `A` `S` `D` ou setas para andar. |
| **Pausar** | Botão ⏸ no canto, `P` ou `Espaço`. |
| **Zoom** | Botões de lupa, roda do mouse ou teclas `+` e `-`. |
| **Som** | Botão de som no canto ou `M`. |

As armas atiram sozinhas. Algumas miram para onde você está andando.

## 📲 Instalar no celular

O jogo é um **PWA**: funciona sem internet depois da primeira vez e abre em tela cheia.

- **Android (Chrome):** abra o link, toque em **Instalar** (ou ⋮ → *Instalar app*).
- **iPhone (Safari):** toque em **Compartilhar** → **Adicionar à Tela de Início**.

## 🧑‍💻 Rodar no seu computador

Não precisa instalar nada além de um servidor de arquivos. Exemplo com Python:

```bash
git clone https://github.com/uriellagranhadasilva-dev/horda-da-masmorra.git
cd horda-da-masmorra
python -m http.server 8000
```

Depois abra `http://localhost:8000` no navegador.

## 🛠️ Tecnologia

- **JavaScript puro** (scripts clássicos, sem frameworks e sem etapa de build).
- **Canvas 2D** para o jogo, com mapa infinito, grade espacial para os inimigos e blocos de chão em cache.
- **PWA:** `manifest.json` e *service worker* para instalar e jogar offline.
- **Salvamento** em `localStorage`, sem servidor e sem conta.
- Cabeçalhos de segurança em `_headers` (Cloudflare Pages).

### Estrutura

```
index.html        página do jogo
js/               código (jogador, inimigos, armas, mundo, cenário, interface, loja...)
css/              estilo e tema pixel
arte/             atlas de sprites e fonte
icones/           ícones do app
sw.js             service worker (offline)
docs/             imagens deste README
```

## 🎨 Créditos

- **Arte (sprites):** [0x72 DungeonTileset II](https://0x72.itch.io/dungeontileset-ii), licença CC0.
- **Fonte:** [Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans), licença SIL Open Font License 1.1.
- **Código, sons e ícones de interface:** feitos para este projeto.

Veja [CREDITS.md](CREDITS.md) para os detalhes de licença.

## 💚 Apoie

O jogo é **grátis e sem anúncios**. Se você curtiu, o botão **Apoie o jogo** nas Configurações aceita Pix de qualquer valor. Também ajuda muito: jogar, compartilhar com amigos e abrir uma *issue* com sugestões ou bugs.

## 🤝 Contribuir

Achou um bug ou tem uma ideia? Abra uma [issue](../../issues). Pull requests pequenos e focados são bem-vindos.

## 📄 Licença

O código é de Henrique Uriel, com todos os direitos reservados ([LICENSE](LICENSE)): este repositório está público só para visualização, sem permissão para copiar, modificar ou redistribuir. A arte e a fonte seguem as licenças de cada autor, descritas em [CREDITS.md](CREDITS.md).
