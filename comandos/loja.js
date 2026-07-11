const {
    SlashCommandBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const economia = require('../sistemas/economia');
const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function criarBotoes(desativado = false) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('loja_itens')
            .setLabel('Itens')
            .setEmoji('🧰')
            .setStyle(ButtonStyle.Primary)
            .setDisabled(desativado),

        new ButtonBuilder()
            .setCustomId('loja_alimentos')
            .setLabel('Alimentos')
            .setEmoji('🍖')
            .setStyle(ButtonStyle.Success)
            .setDisabled(desativado),
    );
}

function criarMenuSelecao(tipo, desativado = false) {
    const itens = economia.loja
        .filter(i => i.tipo === tipo && !i.exclusiva);

    const menu = new StringSelectMenuBuilder()
        .setCustomId(`loja_comprar_menu_${tipo}`)
        .setPlaceholder('Selecione um item para comprar...')
        .setDisabled(desativado || !itens.length);

    if (itens.length > 0) {
        menu.addOptions(
            itens.map(i => ({
                label: i.nome,
                value: i.id,
                description: `Preço: R$${economia.formatarMoedas(i.preco)}`,
                emoji: i.emoji
            }))
        );
    } else {
        menu.addOptions({
            label: 'Nenhum item disponível',
            value: 'nenhum',
            description: 'Não há itens nesta categoria.'
        });
    }

    return new ActionRowBuilder().addComponents(menu);
}

function obterTitulo(tipo) {
    const nomes = {
        item: '🧰 Loja de Itens',
        alimento: '🍖 Loja de Alimentos',
        insignia: '💎 Loja de Insígnias'
    };

    return nomes[tipo] || nomes.item;
}

function formatarItens(tipo) {
    const itens = economia.loja
        .filter(i => i.tipo === tipo && !i.exclusiva);

    if (!itens.length) {
        return '> Nenhum item encontrado.';
    }

    return itens.map(i => {
        let extra = '';

        if (i.tipo === 'alimento') {
            extra =
                `\n> **Fome:** \`+${i.fome}%\`
> **Felicidade:** \`+${i.felicidade}%\``;
        }

        return (
            `### ${i.emoji} ${i.nome}

> **ID:** \`${i.id}\`
> **Preço:** \`R$${economia.formatarMoedas(i.preco)}\`${extra}
> **Descrição:** ${i.descricao}`
        );
    }).join('\n\n');
}

function dividirTexto(texto, limite = 3500) {
    const partes = [];

    while (texto.length > 0) {
        partes.push(texto.slice(0, limite));
        texto = texto.slice(limite);
    }

    return partes;
}

function criarPainelLoja(ctx, tipo = 'item', desativado = false) {
    const textoItens = formatarItens(tipo);
    const partes = dividirTexto(textoItens);

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${obterTitulo(tipo)}`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> Navegue pelas categorias ou selecione o item no menu abaixo para comprar.`
            )
        )

        .addSeparatorComponents(criarLinha());

    for (const parte of partes.slice(0, 6)) {
        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(parte)
        );
    }

    container
        .addSeparatorComponents(criarLinha())
        .addActionRowComponents(criarBotoes(desativado))
        .addActionRowComponents(criarMenuSelecao(tipo, desativado));

    return container;
}

async function executarComando(ctx) {
    let tipoAtual = 'item';

    const resposta = await ctx.reply({
        components: [criarPainelLoja(ctx, tipoAtual)],
        flags: MessageFlags.IsComponentsV2,
        fetchReply: true
    });

    const coletor = resposta.createMessageComponentCollector({
        time: 120000
    });

    coletor.on('collect', async interacao => {
        if (interacao.user.id !== ctx.user.id) {
            return interacao.reply({
                content: `${E.error || '❌'} **| Apenas quem abriu a loja pode interagir.**`,
                ephemeral: true
            });
        }

        if (interacao.isButton()) {
            const mapa = {
                itens: 'item',
                alimentos: 'alimento',
                insignias: 'insignia'
            };

            tipoAtual = mapa[interacao.customId.replace('loja_', '')] || 'item';

            await interacao.update({
                components: [criarPainelLoja(ctx, tipoAtual)]
            });
        } else if (interacao.isStringSelectMenu()) {
            const itemId = interacao.values[0];

            if (itemId === 'nenhum') {
                return interacao.reply({
                    content: `${E.error || '❌'} **| Item inválido ou indisponível.**`,
                    ephemeral: true
                });
            }

            const item = economia.loja.find(i => i.id === itemId && !i.exclusiva);

            if (!item) {
                return interacao.reply({
                    content: `${E.error || '❌'} **| Esse item não existe ou não pode ser comprado.**`,
                    ephemeral: true
                });
            }

            const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);

            if (dados.carteira < item.preco) {
                return interacao.reply({
                    content: `${E.error || '❌'} **| Saldo insuficiente na carteira.**\n\n> **Preço:** \`R$${economia.formatarMoedas(item.preco)}\`\n> **Sua Carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``,
                    ephemeral: true
                });
            }

            dados.carteira -= item.preco;

            if (!dados.inventario) dados.inventario = {};
            dados.inventario[item.id] = (dados.inventario[item.id] || 0) + 1;

            economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

            await interacao.reply({
                content: `${E.cart_store || '🛒'} **Compra realizada com sucesso! Você comprou ${item.emoji} ${item.nome} por R$${economia.formatarMoedas(item.preco)}.**`,
                ephemeral: true
            });

            await resposta.edit({
                components: [criarPainelLoja(ctx, tipoAtual)]
            }).catch(() => { });
        }
    });

    coletor.on('end', async () => {
        await resposta.edit({
            components: [criarPainelLoja(ctx, tipoAtual, true)]
        }).catch(() => { });
    });
}

module.exports = {
    nome: 'loja',

    data: new SlashCommandBuilder()
        .setName('loja')
        .setDescription('Abre a loja de itens, alimentos e insígnias.'),

    async executarPrefixo(mensagem) {
        return executarComando({
            guild: message => mensagem.guild, // fallback para obter guild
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