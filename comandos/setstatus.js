const {
    ActivityType,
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

function criarPainel({ cor, titulo, descricao, rodape }) {
    const container = new ContainerBuilder()
        .setAccentColor(cor)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(titulo)
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(descricao)
        );

    if (rodape) {
        container
            .addSeparatorComponents(criarLinha())
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(rodape)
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

async function executarComando({ client, autor, status, reply }) {
    if (!ehDonoBot(autor.id)) {
        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Permissão negada`,
                descricao: `> Apenas o dono do bot pode alterar meu status.`
            })
        );
    }

    if (!status) {
        return reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.setstatus texto do status\`
> **Exemplo:** \`.setstatus ajudando o servidor\`

> No slash, use **/setstatus texto**.`
            })
        );
    }

    client.user.setPresence({
        activities: [
            {
                name: status,
                type: ActivityType.Playing
            }
        ],
        status: 'online'
    });

    return reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Status atualizado`,
            descricao:
`> **Novo status:** \`${status}\`

> O status do bot foi alterado com sucesso.`,
            rodape: `Alterado por ${autor.tag}`
        })
    );
}

module.exports = {
    nome: 'setstatus',

    data: new SlashCommandBuilder()
        .setName('setstatus')
        .setDescription('Altera o status do bot.')
        .addStringOption(option =>
            option
                .setName('texto')
                .setDescription('Texto do novo status.')
                .setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando({
            client: mensagem.client,
            autor: mensagem.author,
            status: args.join(' '),
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            client: interacao.client,
            autor: interacao.user,
            status: interacao.options.getString('texto'),
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};