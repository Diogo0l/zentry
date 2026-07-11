const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const os = require('os');
const fs = require('fs');

const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function formatarUptime(ms) {
    const dias = Math.floor(ms / 86400000);
    const horas = Math.floor((ms % 86400000) / 3600000);
    const minutos = Math.floor((ms % 3600000) / 60000);
    const segundos = Math.floor((ms % 60000) / 1000);

    return `${dias}d ${horas}h ${minutos}m ${segundos}s`;
}

async function executarComando(ctx) {
    const client = ctx.client;

    const dono = process.env.DONO_ID?.split(',')[0]?.trim() || 'Não definido';

    const memoria = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
    const servidores = client.guilds.cache.size;
    const usuarios = client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0);
    const canais = client.channels.cache.size;

    const comandos = fs
        .readdirSync('./comandos')
        .filter(arquivo => arquivo.endsWith('.js'))
        .length;

    const uptimeMs = Date.now() - (client.inicio || Date.now());
    const uptime = formatarUptime(uptimeMs);

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## Informações do Bot`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`> **Nome:** ${client.user.username} **|** **ID:** \`${client.user.id}\`
> **Criador:** <@${dono}>`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.icons_info || '📊'} Estatísticas

> **Servidores:** \`${servidores}\` **|** **Usuários:** \`${usuarios}\`
> **Canais:** \`${canais}\` **|** **Comandos:** \`${comandos}\``
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.dw_computer || '💻'} Sistema

> **Plataforma:** \`${os.platform()}\` **|** **Memória:** \`${memoria} MB\`
> **Node.js:** \`${process.version}\` **|** **Ping:** \`${Math.round(client.ws.ping)}ms\``
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### ${E.icon_clock || '⏰'} Disponibilidade

> **Uptime:** \`${uptime}\` **|** **Criado em:** <t:${Math.floor(client.user.createdTimestamp / 1000)}:D>`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `Pedido por ${ctx.user.tag}`
            )
        );

    return ctx.reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}

module.exports = {
    nome: 'botinfo',

    data: new SlashCommandBuilder()
        .setName('botinfo')
        .setDescription('Mostra informações do bot.'),

    async executarPrefixo(mensagem) {
        return executarComando({
            client: mensagem.client,
            user: mensagem.author,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            client: interacao.client,
            user: interacao.user,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};