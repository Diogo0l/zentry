const {
    SlashCommandBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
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

function criarBotoes(tipoAtual = 'item', desativado = false) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('inventario_item')
            .setLabel('Itens')
            .setEmoji('🎒')
            .setStyle(tipoAtual === 'item' ? ButtonStyle.Primary : ButtonStyle.Secondary)
            .setDisabled(desativado),

        new ButtonBuilder()
            .setCustomId('inventario_alimento')
            .setLabel('Alimentos')
            .setEmoji('🍖')
            .setStyle(tipoAtual === 'alimento' ? ButtonStyle.Success : ButtonStyle.Secondary)
            .setDisabled(desativado)
    );
}

function nomeCategoria(tipo) {
    const nomes = {
        item: 'Itens',
        alimento: 'Alimentos'
    };

    return nomes[tipo] || 'Itens';
}

function emojiCategoria(tipo) {
    const emojis = {
        item: '🎒',
        alimento: '🍖'
    };

    return emojis[tipo] || '🎒';
}

function formatarInventario(usuario, tipo, guild) {
    const dados = economia.obterUsuario(guild.id, usuario.id);
    const entradas = Object.entries(dados.inventario || {});

    const filtrados = entradas.filter(([id]) => {
        const item = economia.loja.find(i => i.id === id);

        if (!item) return tipo === 'item';

        return item.tipo === tipo;
    });

    if (!filtrados.length) {
        return `> Inventário vazio nesta categoria.`;
    }

    return filtrados.map(([id, qtd]) => {
        const item = economia.loja.find(i => i.id === id);

        return `> ${item?.emoji || E.Discord_gift || '🎁'} **${item?.nome || id}** — \`x${qtd}\``;
    }).join('\n');
}

function criarPainelInventario({ guild, usuario, tipo = 'item', desativado = false }) {
    const texto = formatarInventario(usuario, tipo, guild);

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${emojiCategoria(tipo)} Inventário de ${usuario.username}`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> Categoria atual: **${nomeCategoria(tipo)}**`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(texto)
        )

        .addSeparatorComponents(criarLinha())

        .addActionRowComponents(criarBotoes(tipo, desativado));

    return container;
}

async function executarComando(ctx, usuario) {
    let tipoAtual = 'item';

    const resposta = await ctx.reply({
        components: [
            criarPainelInventario({
                guild: ctx.guild,
                usuario,
                tipo: tipoAtual
            })
        ],
        flags: MessageFlags.IsComponentsV2,
        fetchReply: true
    });

    const coletor = resposta.createMessageComponentCollector({
        time: 120000
    });

    coletor.on('collect', async interacao => {
        if (interacao.user.id !== ctx.user.id) {
            return interacao.reply({
                content: `${E.error || '❌'} **| Apenas quem abriu o inventário pode usar esses botões.**`,
                ephemeral: true
            });
        }

        tipoAtual = interacao.customId.replace('inventario_', '');

        await interacao.update({
            components: [
                criarPainelInventario({
                    guild: ctx.guild,
                    usuario,
                    tipo: tipoAtual
                })
            ]
        });
    });

    coletor.on('end', async () => {
        await resposta.edit({
            components: [
                criarPainelInventario({
                    guild: ctx.guild,
                    usuario,
                    tipo: tipoAtual,
                    desativado: true
                })
            ]
        }).catch(() => {});
    });
}

module.exports = {
    nome: 'inventario',

    data: new SlashCommandBuilder()
        .setName('inventario')
        .setDescription('Mostra o inventário de um usuário.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário para ver o inventário.')
                .setRequired(false)
        ),

    async executarPrefixo(mensagem) {
        const usuario = mensagem.mentions.users.first() || mensagem.author;

        return executarComando({
            guild: mensagem.guild,
            user: mensagem.author,
            reply: payload => mensagem.reply(payload)
        }, usuario);
    },

    async executarSlash(interacao) {
        const usuario = interacao.options.getUser('usuario') || interacao.user;

        return executarComando({
            guild: interacao.guild,
            user: interacao.user,
            reply: payload => interacao.reply(payload)
        }, usuario);
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};