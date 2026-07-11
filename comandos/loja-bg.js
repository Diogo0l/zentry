const {
    SlashCommandBuilder,
    AttachmentBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require('discord.js');

const { createCanvas, loadImage } = require('canvas');
const economia = require('../sistemas/economia');
const E = require('../sistemas/emojis');

function hexToRgb(hex) {
    hex = String(hex || '#9B59B6').replace('#', '');

    if (hex.length === 3) {
        hex = hex.split('').map(c => c + c).join('');
    }

    const num = parseInt(hex, 16);

    return {
        r: (num >> 16) & 255,
        g: (num >> 8) & 255,
        b: num & 255
    };
}

function rgba(hex, alpha = 1) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function misturar(hex1, hex2, peso = 0.5) {
    const a = hexToRgb(hex1);
    const b = hexToRgb(hex2);

    const r = Math.round(a.r * (1 - peso) + b.r * peso);
    const g = Math.round(a.g * (1 - peso) + b.g * peso);
    const bl = Math.round(a.b * (1 - peso) + b.b * peso);

    return `rgb(${r}, ${g}, ${bl})`;
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
}

function fillRoundRect(ctx, x, y, w, h, r) {
    roundRect(ctx, x, y, w, h, r);
    ctx.fill();
}

function strokeRoundRect(ctx, x, y, w, h, r) {
    roundRect(ctx, x, y, w, h, r);
    ctx.stroke();
}

function text(ctx, value, x, y, size, color = '#FFFFFF', weight = 'normal', align = 'left') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Arial`;
    ctx.textAlign = align;
    ctx.fillText(String(value), x, y);
}

function glow(ctx, color, blur = 12) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
}

function noGlow(ctx) {
    ctx.shadowBlur = 0;
}

function limitarTexto(texto, limite = 24) {
    texto = String(texto || '');

    if (texto.length <= limite) return texto;

    return texto.slice(0, limite - 3) + '...';
}

function obterListaBackgrounds() {
    return Array.isArray(economia.backgroundsPerfil) && economia.backgroundsPerfil.length
        ? economia.backgroundsPerfil
        : [
            {
                id: 'padrao',
                nome: 'Roxo Padrão',
                cor: '#9B59B6',
                preco: 0,
                descricao: 'Background padrão do perfil.'
            }
        ];
}

async function criarPreviewBackground(usuario, background) {
    const canvas = createCanvas(900, 300);
    const ctx = canvas.getContext('2d');

    const cor = background.cor || '#9B59B6';

    const fundo = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    fundo.addColorStop(0, misturar(cor, '#000000', 0.86));
    fundo.addColorStop(0.48, misturar(cor, '#000000', 0.45));
    fundo.addColorStop(1, misturar(cor, '#000000', 0.90));

    ctx.fillStyle = fundo;
    fillRoundRect(ctx, 0, 0, canvas.width, canvas.height, 28);

    ctx.save();
    glow(ctx, rgba(cor, 0.45), 28);
    ctx.strokeStyle = rgba(cor, 0.75);
    ctx.lineWidth = 3;
    strokeRoundRect(ctx, 18, 18, canvas.width - 36, canvas.height - 36, 24);
    ctx.restore();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    fillRoundRect(ctx, 48, 50, 804, 200, 24);

    let avatar = null;

    try {
        avatar = await loadImage(usuario.displayAvatarURL({ extension: 'png', size: 256 }));
    } catch {}

    ctx.save();
    glow(ctx, cor, 18);
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(150, 150, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (avatar) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(150, 150, 58, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(avatar, 92, 92, 116, 116);
        ctx.restore();
    }

    text(ctx, limitarTexto(usuario.username, 22), 245, 120, 40, '#FFFFFF', 'bold');
    text(ctx, 'Preview do perfil', 247, 158, 22, 'rgba(255,255,255,0.75)');
    text(ctx, background.nome, 247, 195, 28, cor, 'bold');

    ctx.fillStyle = rgba(cor, 0.95);
    fillRoundRect(ctx, 245, 215, 270, 10, 5);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    fillRoundRect(ctx, 560, 95, 230, 110, 18);

    ctx.strokeStyle = rgba(cor, 0.35);
    ctx.lineWidth = 1.5;
    strokeRoundRect(ctx, 560, 95, 230, 110, 18);

    ctx.fillStyle = cor;
    fillRoundRect(ctx, 585, 120, 42, 42, 12);

    text(ctx, 'Background', 645, 148, 24, '#FFFFFF', 'bold');
    text(ctx, 'Demonstração', 585, 185, 19, 'rgba(255,255,255,0.72)');

    return new AttachmentBuilder(canvas.toBuffer('image/png'), {
        name: 'preview-background.png'
    });
}

function criarTextoLoja(background, dados, pagina, total) {
    const possui = dados.backgrounds?.[background.id];
    const selecionado = dados.background === background.id;

    const status = selecionado
        ? 'Selecionado'
        : possui
            ? 'Comprado'
            : 'À venda';

    const preco = background.preco <= 0
        ? 'Grátis'
        : `R$${economia.formatarMoedas(background.preco)}`;

    return `${E.cart_store || '🛒'} **Loja de Backgrounds — ${background.nome}**

**Descrição:** ${background.descricao}
**Preço:** ${preco}
**Status:** ${status}

${possui ? 'Você já possui este background.' : `Você possui **R$${economia.formatarMoedas(dados.carteira || 0)}** na carteira.`}

**${pagina + 1}/${total}**`;
}

function criarBotoes({ background, dados, pagina, total, desativado = false }) {
    const possui = dados.backgrounds?.[background.id];
    const selecionado = dados.background === background.id;

    let labelPrincipal = 'Comprar';
    let stylePrincipal = ButtonStyle.Success;
    let disabledPrincipal = desativado;

    if (selecionado) {
        labelPrincipal = 'Selecionado';
        stylePrincipal = ButtonStyle.Secondary;
        disabledPrincipal = true;
    } else if (possui) {
        labelPrincipal = 'Selecionar';
        stylePrincipal = ButtonStyle.Primary;
    } else if (background.preco > 0) {
        labelPrincipal = `Comprar (${economia.formatarMoedas(background.preco)})`;
        stylePrincipal = ButtonStyle.Success;
    }

    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('loja_bg_voltar')
            .setEmoji('<:seta2:1513920665948918040>')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(desativado || pagina <= 0),

        new ButtonBuilder()
            .setCustomId('loja_bg_comprar')
            .setLabel(labelPrincipal)
            .setStyle(stylePrincipal)
            .setDisabled(disabledPrincipal),

        new ButtonBuilder()
            .setCustomId('loja_bg_avancar')
            .setEmoji('<:seta:1513918875106807988>')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(desativado || pagina >= total - 1),

        new ButtonBuilder()
            .setCustomId('loja_bg_atualizar')
            .setEmoji('<:reload:1513919341869928548>')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(desativado),

        new ButtonBuilder()
            .setCustomId('loja_bg_pagina')
            .setLabel(`${pagina + 1}/${total}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true)
    );
}

async function criarPayload(usuario, dados, pagina, desativado = false) {
    const backgrounds = obterListaBackgrounds();
    const background = backgrounds[pagina] || backgrounds[0];

    const preview = await criarPreviewBackground(usuario, background);

    return {
        content: criarTextoLoja(background, dados, pagina, backgrounds.length),
        files: [preview],
        components: [
            criarBotoes({
                background,
                dados,
                pagina,
                total: backgrounds.length,
                desativado
            })
        ]
    };
}

async function executarComando(ctx) {
    let pagina = 0;

    const backgrounds = obterListaBackgrounds();
    let dados = economia.obterUsuario(ctx.user.id);

    if (!dados.background) dados.background = 'padrao';
    if (!dados.backgrounds) dados.backgrounds = { padrao: true };
    if (!dados.backgrounds.padrao) dados.backgrounds.padrao = true;

    economia.salvarUsuario(ctx.user.id, dados);

    const resposta = await ctx.reply({
        ...(await criarPayload(ctx.user, dados, pagina)),
        fetchReply: true
    });

    const coletor = resposta.createMessageComponentCollector({
        time: 5 * 60 * 1000
    });

    coletor.on('collect', async interacao => {
        if (interacao.user.id !== ctx.user.id) {
            return interacao.reply({
                content: `${E.error || '❌'} **| Apenas quem abriu a loja pode usar esses botões.**`,
                ephemeral: true
            });
        }

        dados = economia.obterUsuario(ctx.user.id);

        if (!dados.background) dados.background = 'padrao';
        if (!dados.backgrounds) dados.backgrounds = { padrao: true };
        if (!dados.backgrounds.padrao) dados.backgrounds.padrao = true;

        if (interacao.customId === 'loja_bg_voltar') {
            pagina = Math.max(0, pagina - 1);

            return interacao.update(
                await criarPayload(ctx.user, dados, pagina)
            );
        }

        if (interacao.customId === 'loja_bg_avancar') {
            pagina = Math.min(backgrounds.length - 1, pagina + 1);

            return interacao.update(
                await criarPayload(ctx.user, dados, pagina)
            );
        }

        if (interacao.customId === 'loja_bg_atualizar') {
            return interacao.update(
                await criarPayload(ctx.user, dados, pagina)
            );
        }

        if (interacao.customId === 'loja_bg_comprar') {
            const background = backgrounds[pagina];

            if (!background) {
                return interacao.reply({
                    content: `${E.error || '❌'} **| Esse background não existe.**`,
                    ephemeral: true
                });
            }

            const possui = dados.backgrounds?.[background.id];

            if (possui) {
                dados.background = background.id;
                economia.salvarUsuario(ctx.user.id, dados);

                return interacao.update(
                    await criarPayload(ctx.user, dados, pagina)
                );
            }

            if ((dados.carteira || 0) < background.preco) {
                return interacao.reply({
                    content: `${E.error || '❌'} **| Você não tem dinheiro suficiente. Preço:** \`R$${economia.formatarMoedas(background.preco)}\``,
                    ephemeral: true
                });
            }

            dados.carteira -= background.preco;
            dados.backgrounds[background.id] = true;
            dados.background = background.id;

            economia.salvarUsuario(ctx.user.id, dados);

            return interacao.update(
                await criarPayload(ctx.user, dados, pagina)
            );
        }
    });

    coletor.on('end', async () => {
        const dadosFinal = economia.obterUsuario(ctx.user.id);

        resposta.edit(
            await criarPayload(ctx.user, dadosFinal, pagina, true)
        ).catch(() => {});
    });
}

module.exports = {
    nome: 'loja-bg',

    data: new SlashCommandBuilder()
        .setName('loja-bg')
        .setDescription('Abre a loja de backgrounds do perfil.'),

    async executarPrefixo(mensagem) {
        return executarComando({
            guild: mensagem.guild,
            user: mensagem.author,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            user: interacao.user,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};