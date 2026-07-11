const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function formatarData(timestamp) {
    if (!timestamp) return '`Não disponível`';
    return `<t:${Math.floor(timestamp / 1000)}:F>`;
}

function formatarRelativo(timestamp) {
    if (!timestamp) return '`Não disponível`';
    return `<t:${Math.floor(timestamp / 1000)}:R>`;
}

function cortarTexto(texto, limite = 900) {
    if (!texto) return 'Nenhum';
    if (texto.length <= limite) return texto;
    return texto.slice(0, limite) + '...';
}

async function executarComando({ guild, membro, reply }) {
    const usuario = await membro.user.fetch(true).catch(() => membro.user);

    const cargosArray = membro.roles.cache
        .filter(c => c.id !== guild.id)
        .sort((a, b) => b.position - a.position)
        .map(c => `<@&${c.id}>`);

    const cargos = cargosArray.length
        ? cortarTexto(cargosArray.join(', '), 900)
        : 'Nenhum';

    const boost = membro.premiumSince ? 'Sim' : 'Não';

    const avatarPng = usuario.displayAvatarURL({
        extension: 'png',
        size: 4096
    });

    const avatarWebp = usuario.displayAvatarURL({
        extension: 'webp',
        size: 4096
    });

    const banner = usuario.bannerURL({
        size: 4096,
        extension: 'png'
    });

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`## ${E.user_icon || '👤'} Informações de ${usuario.username}`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`> Informações gerais do usuário selecionado.`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.profile || '👤'} Perfil

> **Nome:** \`${usuario.username}\`
> **Display:** \`${membro.displayName}\`
> **ID:** \`${usuario.id}\`
> **Bot:** ${usuario.bot ? 'Sim' : 'Não'}`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.calendar || '📅'} Datas

> **Conta criada:** ${formatarData(usuario.createdTimestamp)}
> **Criada:** ${formatarRelativo(usuario.createdTimestamp)}
> **Entrou no servidor:** ${formatarData(membro.joinedTimestamp)}
> **Entrada:** ${formatarRelativo(membro.joinedTimestamp)}`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.roles || '🎭'} Servidor

> **Booster:** ${boost}
> **Cargo mais alto:** ${membro.roles.highest}
> **Quantidade de cargos:** \`${membro.roles.cache.size - 1}\``
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.folder || '📁'} Cargos

> ${cargos}`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.profile || '🖼️'} Imagens

> **Avatar PNG:** [abrir imagem](${avatarPng})
> **Avatar WEBP:** [abrir imagem](${avatarWebp})
> **Banner:** ${banner ? `[abrir imagem](${banner})` : '`Sem banner`'}`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`**Consultado em:** <t:${Math.floor(Date.now() / 1000)}:F>`
            )
        );

    return reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}

module.exports = {
    nome: 'userinfo',

    data: new SlashCommandBuilder()
        .setName('userinfo')
        .setDescription('Mostra informações de um usuário.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que deseja ver.')
                .setRequired(false)
        ),

    async executarPrefixo(mensagem) {
        const membro = mensagem.mentions.members.first() || mensagem.member;

        return executarComando({
            guild: mensagem.guild,
            membro,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        const usuario = interacao.options.getUser('usuario') || interacao.user;
        const membro = await interacao.guild.members.fetch(usuario.id);

        return executarComando({
            guild: interacao.guild,
            membro,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};