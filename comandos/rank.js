const { EmbedBuilder, SlashCommandBuilder } = require('discord.js');
const economia = require('../sistemas/economia');
const E = require('../sistemas/emojis');

function criarEmbed(guild) {
    const ranking = economia.ranking(guild.id).slice(0, 10);
    if (!ranking.length) return { erro: economia.embedAviso('📊 Ranking vazio', 'Ainda não existe movimentação na economia.') };

    const texto = ranking.map((item, i) => `**${i + 1}.** <@${item.id}> — **${economia.formatarMoedas(item.total)}**`).join('\n');
    return {
        embed: new EmbedBuilder()
            .setColor('#5865F2')
            .setTitle('🏆 Ranking')
            .setDescription(texto)
            .setFooter({ text: guild.name, iconURL: guild.iconURL() })
            .setTimestamp()
    };
}

module.exports = {
    nome: 'rank',

    data: new SlashCommandBuilder()
        .setName('rank')
        .setDescription('Mostra o ranking dos mais ricos.'),

    async executarPrefixo(mensagem) {
        const res = criarEmbed(mensagem.guild);
        if (res.erro) return mensagem.reply({ embeds: [res.erro] });
        return mensagem.reply({ embeds: [res.embed] });
    },

    async executarSlash(interacao) {
        const res = criarEmbed(interacao.guild);
        if (res.erro) return interacao.reply({ embeds: [res.erro] });
        return interacao.reply({ embeds: [res.embed] });
    },

    async executar(mensagem, args) { return this.executarPrefixo(mensagem, args); }
};
