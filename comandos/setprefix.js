const {
    PermissionsBitField,
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const { obterConfig, salvarConfig } = require('../sistemas/configServidor');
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

async function executarComando({ guild, member, autor, novoPrefixo, reply }) {
    if (!member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Permissão negada`,
                descricao: `> Apenas administradores podem alterar o prefixo deste servidor.`
            })
        );
    }

    const configAtual = obterConfig(guild.id);

    if (!novoPrefixo || novoPrefixo.length > 5) {
        return reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Prefixo atual:** \`${configAtual.prefixo}\`

> **Como usar:** \`${configAtual.prefixo}setprefix <novo prefixo>\`
> **Exemplo:** \`${configAtual.prefixo}setprefix .\`

> O prefixo precisa ter no máximo **5 caracteres**.`
            })
        );
    }

    salvarConfig(guild.id, {
        prefixo: novoPrefixo
    });

    return reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Prefixo atualizado`,
            descricao:
`> **Novo prefixo:** \`${novoPrefixo}\`
> **Exemplo de uso:** \`${novoPrefixo}help\`

> O prefixo deste servidor foi alterado com sucesso.`,
            rodape: `${guild.name} • Alterado por ${autor.tag}`
        })
    );
}

module.exports = {
    nome: 'setprefix',

    data: new SlashCommandBuilder()
        .setName('setprefix')
        .setDescription('Altera o prefixo do bot neste servidor.')
        .addStringOption(option =>
            option
                .setName('prefixo')
                .setDescription('Novo prefixo, máximo 5 caracteres.')
                .setMaxLength(5)
                .setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando({
            guild: mensagem.guild,
            member: mensagem.member,
            autor: mensagem.author,
            novoPrefixo: args[0],
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            member: interacao.member,
            autor: interacao.user,
            novoPrefixo: interacao.options.getString('prefixo'),
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};