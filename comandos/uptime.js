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

function formatarTempo(ms) {
    const segundos = Math.floor(ms / 1000) % 60;
    const minutos = Math.floor(ms / (1000 * 60)) % 60;
    const horas = Math.floor(ms / (1000 * 60 * 60)) % 24;
    const dias = Math.floor(ms / (1000 * 60 * 60 * 24));

    return `${dias}d ${horas}h ${minutos}m ${segundos}s`;
}

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

async function executarComando({ client, guild, reply }) {
    const tempo = formatarTempo(client.uptime);

    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${E.icon_clock || '⏰'} Tempo Online`
            )
        )

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> Informações sobre há quanto tempo o bot está ativo.`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### Status do Bot

> **Estado:** Online e funcionando
> **Tempo ativo:** \`${tempo}\``
            )
        )
        
    return reply({
        components: [container],
        flags: MessageFlags.IsComponentsV2
    });
}

module.exports = {
    nome: 'uptime',

    data: new SlashCommandBuilder()
        .setName('uptime')
        .setDescription('Mostra há quanto tempo o bot está online.'),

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