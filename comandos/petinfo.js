const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const { obterUsuario } = require('../sistemas/economia');
const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;
const COR_ERRO = 0xED4245;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function barra(valor) {
    const cheio = Math.floor(valor / 10);
    return '▰'.repeat(cheio) + '▱'.repeat(10 - cheio);
}

function criarPainel({ cor, titulo, descricao }) {
    const container = new ContainerBuilder()
        .setAccentColor(cor)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(titulo)
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(descricao)
        );

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

function criarPainelPet(ctx, usuario) {
    const dados = obterUsuario(ctx.guild.id, usuario.id);

    if (!dados.pet) {
        return {
            erro: criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Pet não encontrado`,
                descricao: `> Esse usuário ainda não tem um pet.\n> Use **/pets** ou \`.pets\` para ver os pets disponíveis.`
            })
        };
    }

    const pet = dados.pet;

    return {
        payload: criarPainel({
            cor: COR_PADRAO,
            titulo: `## ${pet.emoji} Perfil do Pet`,
            descricao:
`> **Dono:** ${usuario}
> **Pet:** **${pet.nome}**
> **Nível:** \`${pet.nivel}\`
> **XP:** \`${pet.xp}/500\`

### Status do Pet

> **Fome:** \`${pet.fome}%\`
> \`${barra(pet.fome)}\`

> **Felicidade:** \`${pet.felicidade}%\`
> \`${barra(pet.felicidade)}\``
        })
    };
}

module.exports = {
    nome: 'petinfo',

    data: new SlashCommandBuilder()
        .setName('petinfo')
        .setDescription('Mostra o pet de um usuário.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário para ver o pet.')
                .setRequired(false)
        ),

    async executarPrefixo(mensagem) {
        const usuario = mensagem.mentions.users.first() || mensagem.author;
        const res = criarPainelPet({ guild: mensagem.guild }, usuario);

        if (res.erro) {
            return mensagem.reply(res.erro);
        }

        return mensagem.reply(res.payload);
    },

    async executarSlash(interacao) {
        const usuario = interacao.options.getUser('usuario') || interacao.user;
        const res = criarPainelPet({ guild: interacao.guild }, usuario);

        if (res.erro) {
            return interacao.reply(res.erro);
        }

        return interacao.reply(res.payload);
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};