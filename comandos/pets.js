const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function criarPainelPets() {
    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## 🐾 Pets Disponíveis`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`> 🐺 **Lobo:** \`.adotar lobo\`
> 🦊 **Raposa:** \`.adotar raposa\`
> 🐉 **Dragão:** \`.adotar dragao\`
> 🐱 **Gato:** \`.adotar gato\`
> 🦅 **Fênix:** \`.adotar fenix\``
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### Comandos

> **Petinfo:** \`.petinfo\`
> **Alimentar:** \`.alimentar\`
> **Treinar:** \`.treinar\`
> **Adotar:** \`.adotar <pet>\``
            )
        );

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

module.exports = {
    nome: 'pets',

    data: new SlashCommandBuilder()
        .setName('pets')
        .setDescription('Mostra os pets disponíveis.'),

    async executarPrefixo(mensagem) {
        return mensagem.reply(criarPainelPets());
    },

    async executarSlash(interacao) {
        return interacao.reply(criarPainelPets());
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};