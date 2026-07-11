const {
    PermissionsBitField,
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const { salvarConfig, obterConfig } = require('../sistemas/configServidor');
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

async function executarComando({ guild, member, autor, cargo, valorOff, reply }) {
    if (!member.permissions.has(PermissionsBitField.Flags.Administrator)) {
        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Permissão negada`,
                descricao: `> Apenas administradores podem configurar o autorole.`
            })
        );
    }

    if (!guild.members.me.permissions.has(PermissionsBitField.Flags.ManageRoles)) {
        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Sem permissão`,
                descricao: `> Eu preciso da permissão **Gerenciar Cargos** para entregar cargos automaticamente.`
            })
        );
    }

    const config = obterConfig(guild.id);

    if (valorOff) {
        salvarConfig(guild.id, {
            autorole: null
        });

        return reply(
            criarPainel({
                cor: COR_SUCESSO,
                titulo: `## ${E.Sucess || '✅'} Autorole desativado`,
                descricao: `> Novos membros não receberão mais cargo automático.`,
                rodape: `Configurado por ${autor.tag}`
            })
        );
    }

    if (!cargo) {
        return reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Autorole atual:** ${config.autorole ? `<@&${config.autorole}>` : '**Nenhum**'}

> **Como usar:** \`${config.prefixo}setautorole @cargo\`
> **Para desativar:** \`${config.prefixo}setautorole off\`

> No slash, use **/setautorole cargo** ou marque **desativar** como true.`
            })
        );
    }

    if (cargo.position >= guild.members.me.roles.highest.position) {
        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Hierarquia inválida`,
                descricao:
`> Meu cargo precisa estar acima de ${cargo} na lista de cargos do servidor.

> Mova meu cargo para cima e tente novamente.`
            })
        );
    }

    salvarConfig(guild.id, {
        autorole: cargo.id
    });

    return reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Autorole configurado`,
            descricao:
`> **Cargo automático:** ${cargo}
> **ID do cargo:** \`${cargo.id}\`

> Novos membros receberão esse cargo ao entrar no servidor.`,
            rodape: `Configurado por ${autor.tag}`
        })
    );
}

module.exports = {
    nome: 'setautorole',

    data: new SlashCommandBuilder()
        .setName('setautorole')
        .setDescription('Configura o cargo automático para novos membros.')
        .addRoleOption(option =>
            option
                .setName('cargo')
                .setDescription('Cargo que será entregue automaticamente.')
                .setRequired(false)
        )
        .addBooleanOption(option =>
            option
                .setName('desativar')
                .setDescription('Marque como true para desativar o autorole.')
                .setRequired(false)
        ),

    async executarPrefixo(mensagem, args) {
        const cargo = mensagem.mentions.roles.first() || mensagem.guild.roles.cache.get(args[0]);
        const valorOff = args[0]?.toLowerCase() === 'off';

        return executarComando({
            guild: mensagem.guild,
            member: mensagem.member,
            autor: mensagem.author,
            cargo,
            valorOff,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            member: interacao.member,
            autor: interacao.user,
            cargo: interacao.options.getRole('cargo'),
            valorOff: interacao.options.getBoolean('desativar') || false,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};