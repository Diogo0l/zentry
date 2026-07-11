const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const economia = require('../sistemas/economia');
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

async function executarComando({ guild, autor, valor, reply }) {
    const dados = economia.obterUsuario(guild.id, autor.id);
    const quantia = economia.lerQuantia(valor, dados.banco);

    if (!quantia) {
        return reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.sacar quantia\`
> **Exemplo:** \`.sacar 500\`
> **Exemplo:** \`.sacar 1k\`
> **Exemplo:** \`.sacar tudo\`

> No slash, use **/sacar quantia**.`
            })
        );
    }

    if (quantia > dados.banco) {
        return reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Saldo insuficiente`,
                descricao:
`> Você não tem essa quantia no banco.

> **Seu banco:** \`R$${economia.formatarMoedas(dados.banco)}\`
> **Tentou sacar:** \`R$${economia.formatarMoedas(quantia)}\``
            })
        );
    }

    dados.banco -= quantia;
    dados.carteira += quantia;

    economia.salvarUsuario(guild.id, autor.id, dados);

    return reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.wallet || '💸'} Saque realizado`,
            descricao:
`> **Valor sacado:** \`R$${economia.formatarMoedas(quantia)}\`
> **Carteira atual:** \`R$${economia.formatarMoedas(dados.carteira)}\`
> **Banco atual:** \`R$${economia.formatarMoedas(dados.banco)}\``,
            rodape: `Sacado por ${autor.tag}`
        })
    );
}

module.exports = {
    nome: 'sacar',

    data: new SlashCommandBuilder()
        .setName('sacar')
        .setDescription('Saca dinheiro do banco para a carteira.')
        .addStringOption(option =>
            option
                .setName('quantia')
                .setDescription('Quantia para sacar. Exemplo: 500, 1k ou tudo.')
                .setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        return executarComando({
            guild: mensagem.guild,
            autor: mensagem.author,
            valor: args[0],
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            autor: interacao.user,
            valor: interacao.options.getString('quantia'),
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};