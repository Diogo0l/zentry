const {
    ChannelType,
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
    return `<t:${Math.floor(timestamp / 1000)}:F>`;
}

function formatarRelativo(timestamp) {
    return `<t:${Math.floor(timestamp / 1000)}:R>`;
}

function traduzirVerificacao(nivel) {
    const niveis = {
        0: 'Nenhuma',
        1: 'Baixa',
        2: 'Média',
        3: 'Alta',
        4: 'Muito Alta'
    };

    return niveis[nivel] || 'Desconhecida';
}

function traduzirBoost(nivel) {
    const niveis = {
        0: 'Nível 0',
        1: 'Nível 1',
        2: 'Nível 2',
        3: 'Nível 3'
    };

    return niveis[nivel] || 'Nível 0';
}

function cortarTexto(texto, limite = 250) {
    if (!texto) return 'Nenhum';
    if (texto.length <= limite) return texto;
    return texto.slice(0, limite) + '...';
}

async function executarComando({ mensagem, interacao }) {
    const guild = mensagem?.guild || interacao.guild;
    const client = mensagem?.client || interacao.client;
    const reply = payload => mensagem ? mensagem.reply(payload) : interacao.reply(payload);

    await guild.members.fetch().catch(() => null);

    const dono = await guild.fetchOwner();

    const membros = guild.members.cache;
    const canais = guild.channels.cache;

    const humanos = membros.filter(m => !m.user.bot).size;
    const bots = membros.filter(m => m.user.bot).size;

    const online = membros.filter(m => m.presence?.status === 'online').size;
    const ausente = membros.filter(m => m.presence?.status === 'idle').size;
    const ocupado = membros.filter(m => m.presence?.status === 'dnd').size;
    const offline = Math.max(0, guild.memberCount - online - ausente - ocupado);

    const texto = canais.filter(c => c.type === ChannelType.GuildText).size;
    const voz = canais.filter(c => c.type === ChannelType.GuildVoice).size;
    const categoria = canais.filter(c => c.type === ChannelType.GuildCategory).size;
    const anuncio = canais.filter(c => c.type === ChannelType.GuildAnnouncement).size;
    const forum = canais.filter(c => c.type === ChannelType.GuildForum).size;
    const palco = canais.filter(c => c.type === ChannelType.GuildStageVoice).size;

    const cargos = guild.roles.cache
        .filter(cargo => cargo.id !== guild.id)
        .sort((a, b) => b.position - a.position);

    const cargoMaisAlto = cargos.first() || 'Nenhum';

    const emojisAnimados = guild.emojis.cache.filter(e => e.animated).size;
    const emojisEstaticos = guild.emojis.cache.filter(e => !e.animated).size;
    const stickers = guild.stickers.cache.size;

    const features = guild.features.length
        ? cortarTexto(guild.features.map(f => `\`${f}\``).slice(0, 8).join(', '))
        : 'Nenhuma';

    const banner = guild.bannerURL({ size: 1024, extension: 'png' });
    const splash = guild.splashURL({ size: 1024, extension: 'png' });
    const icon = guild.iconURL({ size: 1024, extension: 'png' });

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${E.icons_info || 'ℹ️'} Informações de ${guild.name}`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`> **ID:** \`${guild.id}\`  •  **Dono:** ${dono.user}  •  **Criado:** ${formatarRelativo(guild.createdTimestamp)}`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### Resumo Geral

> **Membros:** \`${guild.memberCount}\` total • \`${humanos}\` humanos • \`${bots}\` bots
> **Status:** \`${online}\` online • \`${ausente}\` ausentes • \`${ocupado}\` ocupados • \`${offline}\` offline
> **Canais:** \`${canais.size}\` total • \`${texto}\` texto • \`${voz}\` voz • \`${categoria}\` categorias
> **Extras:** \`${anuncio}\` anúncios • \`${forum}\` fóruns • \`${palco}\` palcos`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### Servidor

> **Boost:** \`${traduzirBoost(guild.premiumTier)}\` • **Boosts:** \`${guild.premiumSubscriptionCount || 0}\` • **Boosters:** \`${membros.filter(m => m.premiumSince).size}\`
> **Cargos:** \`${cargos.size}\` total • **Mais alto:** ${cargoMaisAlto}
> **Cargos com cor:** \`${cargos.filter(c => c.color !== 0).size}\` • **Mencionáveis:** \`${cargos.filter(c => c.mentionable).size}\``
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### Personalização e Segurança

> **Emojis:** \`${guild.emojis.cache.size}\` total • \`${emojisEstaticos}\` estáticos • \`${emojisAnimados}\` animados • **Stickers:** \`${stickers}\`
> **Verificação:** \`${traduzirVerificacao(guild.verificationLevel)}\` • **Notificações:** \`${guild.defaultMessageNotifications === 0 ? 'Todas mensagens' : 'Apenas menções'}\`
> **Filtro explícito:** \`${guild.explicitContentFilter}\`
> **Recursos:** ${features}`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### Imagens

> **Ícone:** ${icon ? `[abrir imagem](${icon})` : '`Nenhum`'}  •  **Banner:** ${banner ? `[abrir imagem](${banner})` : '`Nenhum`'}  •  **Splash:** ${splash ? `[abrir imagem](${splash})` : '`Nenhum`'}`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `${guild.name} • ServerInfo`
            )
        );

    return reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}

module.exports = {
    nome: 'serverinfo',

    data: new SlashCommandBuilder()
        .setName('serverinfo')
        .setDescription('Mostra informações completas do servidor.'),

    async executarPrefixo(mensagem) {
        return executarComando({ mensagem });
    },

    async executarSlash(interacao) {
        return executarComando({ interacao });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};