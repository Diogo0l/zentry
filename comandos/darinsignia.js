const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const {
    obterUsuario,
    salvarUsuario,
    loja
} = require('../sistemas/economia');

const E = require('../sistemas/emojis');

const COR_SUCESSO = 0x5865F2;
const COR_ERRO = 0xED4245;
const COR_AVISO = 0xFAA61A;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function criarContextoPrefixo(mensagem, args) {
    return {
        guild: mensagem.guild,
        client: mensagem.client,
        user: mensagem.author,
        member: mensagem.member,
        channel: mensagem.channel,
        args,
        isSlash: false,
        reply: payload => mensagem.reply(payload)
    };
}

function criarContextoSlash(interacao) {
    return {
        guild: interacao.guild,
        client: interacao.client,
        user: interacao.user,
        member: interacao.member,
        channel: interacao.channel,
        args: [],
        isSlash: true,
        reply: payload => interacao.reply(payload)
    };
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

async function executarComando(ctx, usuario, idInsignia) {
    const donos = process.env.DONO_ID?.split(',').map(id => id.trim()) || [];

    if (!donos.includes(ctx.user.id)) {
        return ctx.reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Permissão negada`,
                descricao: `> Apenas o dono do bot pode usar este comando.`
            })
        );
    }

    if (!usuario || !idInsignia) {
        return ctx.reply(
            criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao:
`> **Como usar:** \`.darinsignia @usuário id_da_insignia\`
> **Exemplo:** \`.darinsignia @Diogo rara_dono\`

> No slash, use **/darinsignia usuario insignia**.`
            })
        );
    }

    const insignia = loja.find(i => i.id === idInsignia);

    if (!insignia) {
        return ctx.reply(
            criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Insígnia não encontrada`,
                descricao:
`> Essa insígnia não existe.

> Verifique se o ID foi digitado corretamente.`
            })
        );
    }

    const dados = obterUsuario(ctx.guild.id, usuario.id);

    if (!dados.inventario) {
        dados.inventario = {};
    }

    dados.inventario[insignia.id] = (dados.inventario[insignia.id] || 0) + 1;

    salvarUsuario(ctx.guild.id, usuario.id, dados);

    return ctx.reply(
        criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Insígnia concedida`,
            descricao:
`> **Usuário:** ${usuario}
> **Insígnia:** ${insignia.emoji} **${insignia.nome}**
> **ID:** \`${insignia.id}\`
> **Quantidade no inventário:** \`${dados.inventario[insignia.id]}\``,
            rodape: `Concedida por ${ctx.user.tag}`
        })
    );
}

module.exports = {
    nome: 'darinsignia',

    data: new SlashCommandBuilder()
        .setName('darinsignia')
        .setDescription('Concede uma insígnia a um usuário. Apenas dono.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que vai receber a insígnia.')
                .setRequired(true)
        )
        .addStringOption(option =>
            option
                .setName('insignia')
                .setDescription('ID da insígnia.')
                .setRequired(true)
        ),

    async executarPrefixo(mensagem, args) {
        const usuario = mensagem.mentions.users.first();

        return executarComando(
            criarContextoPrefixo(mensagem, args),
            usuario,
            args[1]
        );
    },

    async executarSlash(interacao) {
        return executarComando(
            criarContextoSlash(interacao),
            interacao.options.getUser('usuario'),
            interacao.options.getString('insignia')
        );
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};