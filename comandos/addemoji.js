const {
    EmbedBuilder,
    PermissionsBitField,
    SlashCommandBuilder
} = require('discord.js');

const E = require('../sistemas/emojis');
const COR_PADRAO = 0x9B59B6;

async function executarComando(ctx, nomeEmoji, emojiTexto, attachmentUrl) {
    if (!ctx.member.permissions.has(PermissionsBitField.Flags.ManageGuildExpressions)) {
        return ctx.reply(`${E.error} Você precisa da permissão **Gerenciar Expressões**.`);
    }

    if (!ctx.guild.members.me.permissions.has(PermissionsBitField.Flags.ManageGuildExpressions)) {
        return ctx.reply(`${E.error} Eu preciso da permissão **Gerenciar Expressões**.`);
    }

    if (!nomeEmoji) {
        return ctx.reply(`${E.icons_warning} Use: \`addemoji nome\` com imagem anexada, emoji personalizado ou respondendo uma imagem.`);
    }

    let imagemURL = attachmentUrl || null;

    const emojiMatch = (emojiTexto || '').match(/<?(a)?:(\w+):(\d+)>?/);

    if (!imagemURL && emojiMatch) {
        const animado = emojiMatch[1];
        const emojiId = emojiMatch[3];
        imagemURL = `https://cdn.discordapp.com/emojis/${emojiId}.${animado ? 'gif' : 'png'}`;
    }

    if (!imagemURL && ctx.mensagem?.attachments?.size > 0) {
        imagemURL = ctx.mensagem.attachments.first().url;
    }

    if (!imagemURL && ctx.mensagem?.reference) {
        try {
            const msg = await ctx.mensagem.channel.messages.fetch(ctx.mensagem.reference.messageId);
            if (msg.attachments.size > 0) imagemURL = msg.attachments.first().url;
        } catch {}
    }

    if (!imagemURL) {
        return ctx.reply(`${E.error} Não encontrei nenhuma imagem ou emoji para adicionar.`);
    }

    const nomeValido = nomeEmoji.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32);

    try {
        const emoji = await ctx.guild.emojis.create({
            attachment: imagemURL,
            name: nomeValido,
            reason: `Emoji adicionado por ${ctx.user.tag}`
        });

        const embed = new EmbedBuilder()
            .setColor('#9B59B6')
            .setAuthor({
                name: 'Emoji adicionado',
                iconURL: ctx.user.displayAvatarURL()
            })
            .setThumbnail(emoji.imageURL())
            .setDescription(
`
😀 Emoji: ${emoji}
🏷️ Nome: \`${emoji.name}\`
${E.icons_id} ID: \`${emoji.id}\`
`
            )
            .setFooter({
                text: `Adicionado por ${ctx.user.tag}`,
                iconURL: ctx.user.displayAvatarURL()
            })
            .setTimestamp();

        return ctx.reply({ embeds: [embed] });
    } catch (erro) {
        console.error(erro);
        return ctx.reply(`${E.error} Não foi possível adicionar o emoji.`);
    }
}

module.exports = {
    nome: 'addemoji',

    data: new SlashCommandBuilder()
        .setName('addemoji')
        .setDescription('Adiciona um emoji ao servidor.')
        .addStringOption(option =>
            option.setName('nome').setDescription('Nome do emoji').setRequired(true)
        )
        .addStringOption(option =>
            option.setName('emoji').setDescription('Emoji personalizado para copiar').setRequired(false)
        )
        .addAttachmentOption(option =>
            option.setName('imagem').setDescription('Imagem do emoji').setRequired(false)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando({
            guild: mensagem.guild,
            member: mensagem.member,
            user: mensagem.author,
            mensagem,
            reply: payload => mensagem.reply(payload)
        }, args[0], args.slice(1).join(' '), null);
    },

    async executarSlash(interacao) {
        const attachment = interacao.options.getAttachment('imagem');
        return executarComando({
            guild: interacao.guild,
            member: interacao.member,
            user: interacao.user,
            interacao,
            reply: payload => interacao.reply(payload)
        },
        interacao.options.getString('nome'),
        interacao.options.getString('emoji'),
        attachment?.url || null);
    }
};
