const { EmbedBuilder, PermissionsBitField, SlashCommandBuilder } = require('discord.js');

const E = require('../sistemas/emojis');



async function executarComando(ctx, quantidade) {
    if (!ctx.member.permissions.has(PermissionsBitField.Flags.ManageMessages)) {
        return ctx.reply({
            embeds: [
                new EmbedBuilder()
                    .setColor('#ED4245')
                    .setTitle(`${E.error} Permissão negada`)
                    .setDescription('Você precisa da permissão **Gerenciar Mensagens**.')
            ],
            ephemeral: ctx.isSlash ? true : undefined
        });
    }

    quantidade = parseInt(quantidade);

    if (!quantidade || quantidade < 1 || quantidade > 100) {
        return ctx.reply({
            embeds: [
                new EmbedBuilder()
                    .setColor('#FAA61A')
                    .setTitle(`${E.icons_warning} Uso incorreto`)
                    .setDescription('Use: `clear 1-100`')
            ],
            ephemeral: ctx.isSlash ? true : undefined
        });
    }

    await ctx.channel.bulkDelete(quantidade, true);

    const embed = new EmbedBuilder()
        .setColor('#57F287')
        .setTitle(`${E.Sucess} Limpeza concluída`)
        .setDescription(`Foram apagadas **${quantidade} mensagens**.`)
        .setFooter({
            text: `Comando executado por ${ctx.user.tag}`,
            iconURL: ctx.user.displayAvatarURL()
        })
        .setTimestamp();

    if (ctx.isSlash) {
        return ctx.reply({ embeds: [embed], ephemeral: true });
    }

    const resposta = await ctx.channel.send({ embeds: [embed] });
    return setTimeout(() => resposta.delete().catch(() => {}), 5000);
}

module.exports = {
    nome: 'clear',

    data: new SlashCommandBuilder()
        .setName('clear')
        .setDescription('Limpa mensagens do canal.')
        .addIntegerOption(option =>
            option.setName('quantidade').setDescription('Quantidade de mensagens entre 1 e 100').setRequired(true).setMinValue(1).setMaxValue(100)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando({
            member: mensagem.member,
            channel: mensagem.channel,
            user: mensagem.author,
            isSlash: false,
            reply: payload => mensagem.reply(payload)
        }, args[0]);
    },

    async executarSlash(interacao) {
        return executarComando({
            member: interacao.member,
            channel: interacao.channel,
            user: interacao.user,
            isSlash: true,
            reply: payload => interacao.reply(payload)
        }, interacao.options.getInteger('quantidade'));
    }
};
