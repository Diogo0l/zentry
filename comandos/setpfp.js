const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const E = require('../sistemas/emojis');

const COR_SUCESSO = 0x57F287;
const COR_ERRO = 0xED4245;
const COR_AVISO = 0xFAA61A;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function criarPainel({ cor, titulo, descricao, imagemURL }) {
    const container = new ContainerBuilder()
        .setAccentColor(cor)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(titulo)
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(descricao)
        );

    if (imagemURL) {
        container
            .addSeparatorComponents(criarLinha())
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `> **Imagem usada:** [abrir imagem](${imagemURL})`
                )
            );
    }

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

function ehDonoBot(usuarioId) {
    const donos = process.env.DONO_ID?.split(',').map(id => id.trim()) || [];
    return donos.includes(usuarioId);
}

async function executarComando({ client, autor, imagemURL, reply }) {
    if (!ehDonoBot(autor.id)) {
        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Sem permissão`,
                descricao: `> Apenas o dono do bot pode usar este comando.`
            })
        );
    }

    if (!imagemURL) {
        return reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Envie uma imagem`,
                descricao:
`> Use o comando junto com uma imagem anexada.

> **Exemplo no prefixo:** \`!setpfp\` + anexo
> **Exemplo no slash:** \`/setpfp imagem\``
            })
        );
    }

    try {
        await client.user.setAvatar(imagemURL);

        return reply(
            criarPainel({
                cor: COR_SUCESSO,
                titulo: `## ${E.Sucess || '✅'} Foto do bot alterada`,
                descricao: `> A nova foto foi aplicada com sucesso.`,
                imagemURL
            })
        );

    } catch (erro) {
        console.error(erro);

        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Erro ao alterar foto`,
                descricao:
`> Não consegui alterar a foto do bot.

> O Discord limita muitas trocas de avatar em sequência.
> Tente novamente mais tarde.`
            })
        );
    }
}

module.exports = {
    nome: 'setpfp',

    data: new SlashCommandBuilder()
        .setName('setpfp')
        .setDescription('Altera a foto do bot.')
        .addAttachmentOption(option =>
            option
                .setName('imagem')
                .setDescription('Imagem nova do bot.')
                .setRequired(true)
        ),

    async executarPrefixo(mensagem) {
        const imagem = mensagem.attachments.first();

        return executarComando({
            client: mensagem.client,
            autor: mensagem.author,
            imagemURL: imagem?.url,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        await interacao.deferReply();

        const imagem = interacao.options.getAttachment('imagem');

        return executarComando({
            client: interacao.client,
            autor: interacao.user,
            imagemURL: imagem?.url,
            reply: payload => interacao.editReply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};