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

async function executarComando({ client, guild, reply }) {
    const totalMembros = client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0);
    const memoria = (process.memoryUsage().rss / 1024 / 1024).toFixed(2);
    const ping = Math.round(client.ws.ping);

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`## ${E.icons_info || '📈'} Estatísticas Gerais`)
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.users || '👥'} Rede e Comunidade

> ${E.folder || '🌐'} **Servidores:** \`${client.guilds.cache.size}\`
> ${E.users || '👥'} **Membros:** \`${totalMembros.toLocaleString('pt-BR')}\`
> ${E.folder || '📁'} **Canais:** \`${client.channels.cache.size}\``
            )
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.dw_computer || '⚙️'} Desempenho e Recursos

> ${E.ping || '⚡'} **Latência:** \`${ping}ms\`
> ${E.dw_computer || '💾'} **Uso de Memória:** \`${memoria} MB\`
> ${E.comandos || '🧩'} **Total de Comandos:** \`${client.commands?.size || 0}\``
            )
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `Solicitado por ${guild.name} • ${new Date().toLocaleDateString('pt-BR')}`
            )
        );

    return reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}

module.exports = {
    nome: 'stats',

    data: new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Mostra estatísticas gerais do bot.'),

    async executarPrefixo(mensagem) {
        return executarComando({
            client: mensagem.client,
            guild: mensagem.guild,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            client: interacao.client,
            guild: interacao.guild,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};
