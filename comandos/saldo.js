const {
    SlashCommandBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const economia = require('../sistemas/economia');
const E = require('../sistemas/emojis');

const COR_PADRAO = 0x9B59B6;

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function formatarCentavos(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function criarBotoesSaldo(usuarioId, dados, desativado = false) {
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`saldo_sacar_${usuarioId}`)
            .setLabel('Sacar')
            .setEmoji('💸')
            .setStyle(ButtonStyle.Primary)
            .setDisabled(desativado),

        new ButtonBuilder()
            .setCustomId(`saldo_depositar_${usuarioId}`)
            .setLabel('Depositar')
            .setEmoji('🏦')
            .setStyle(ButtonStyle.Success)
            .setDisabled(desativado)
    );

    if (dados.divida > 0) {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`saldo_pagar_${usuarioId}`)
                .setLabel('Pagar Dívida')
                .setEmoji('🏛️')
                .setStyle(ButtonStyle.Danger)
                .setDisabled(desativado)
        );
    }

    return row;
}

function criarPainelSaldo(guild, usuario, dados, desativado = false) {
    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${E.wallet || '💰'} Saldo de ${usuario.username}`
            )
        )

        .addSeparatorComponents(criarLinha())

        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`> ${E.wallet || '💰'} **Carteira:** \`R$${formatarCentavos(dados.carteira)}\`
> ${E.icon_bank || '🏦'} **Banco:** \`R$${formatarCentavos(dados.banco)}\`${dados.divida > 0 ? `\n> 💸 **Dívida:** \`R$${formatarCentavos(dados.divida)}\`` : ''}`
            )
        )

        .addSeparatorComponents(criarLinha())
        .addActionRowComponents(criarBotoesSaldo(usuario.id, dados, desativado));

    return container;
}

async function executarComando(ctx, usuario) {
    const dados = economia.obterUsuario(ctx.guild.id, usuario.id);

    const resposta = await ctx.reply({
        components: [criarPainelSaldo(ctx.guild, usuario, dados)],
        flags: MessageFlags.IsComponentsV2,
        fetchReply: true
    });

    const coletor = resposta.createMessageComponentCollector({
        time: 120000
    });

    coletor.on('collect', async interacao => {
        if (interacao.user.id !== usuario.id) {
            return interacao.reply({
                content: `${E.error || '❌'} **| Apenas o dono deste saldo pode usar os botões.**`,
                ephemeral: true
            });
        }

        if (interacao.customId.startsWith('saldo_sacar_')) {
            const modal = new ModalBuilder()
                .setCustomId(`saldo_sacar_modal_${interacao.id}`)
                .setTitle('Sacar Moedas');

            const quantiaInput = new TextInputBuilder()
                .setCustomId('quantia_input')
                .setLabel('Valor do saque (ex: 1000, tudo)')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            modal.addComponents(new ActionRowBuilder().addComponents(quantiaInput));

            await interacao.showModal(modal);

            const submissao = await interacao.awaitModalSubmit({
                filter: i => i.customId === `saldo_sacar_modal_${interacao.id}` && i.user.id === interacao.user.id,
                time: 60000
            }).catch(() => null);

            if (!submissao) return;

            const quantiaTexto = submissao.fields.getTextInputValue('quantia_input');
            const dadosAtualizados = economia.obterUsuario(ctx.guild.id, usuario.id);
            const quantia = economia.lerQuantia(quantiaTexto, dadosAtualizados.banco);

            if (!quantia) {
                return submissao.reply({
                    content: `❌ **| Quantia inválida.** Use números (ex: 500), letras (ex: 1k) ou "tudo".`,
                    ephemeral: true
                });
            }

            if (quantia > dadosAtualizados.banco) {
                return submissao.reply({
                    content: `❌ **| Saldo insuficiente no banco.** Você possui \`R$${formatarCentavos(dadosAtualizados.banco)}\`.`,
                    ephemeral: true
                });
            }

            dadosAtualizados.banco -= quantia;
            dadosAtualizados.carteira += quantia;
            economia.salvarUsuario(ctx.guild.id, usuario.id, dadosAtualizados);

            await submissao.reply({
                content: `✅ **Saque de R$${formatarCentavos(quantia)} realizado com sucesso!**`,
                ephemeral: true
            });

            await resposta.edit({
                components: [criarPainelSaldo(ctx.guild, usuario, dadosAtualizados)]
            }).catch(() => {});
        }

        if (interacao.customId.startsWith('saldo_depositar_')) {
            const modal = new ModalBuilder()
                .setCustomId(`saldo_depositar_modal_${interacao.id}`)
                .setTitle('Depositar Moedas');

            const quantiaInput = new TextInputBuilder()
                .setCustomId('quantia_input')
                .setLabel('Valor do depósito (ex: 1000, tudo)')
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            modal.addComponents(new ActionRowBuilder().addComponents(quantiaInput));

            await interacao.showModal(modal);

            const submissao = await interacao.awaitModalSubmit({
                filter: i => i.customId === `saldo_depositar_modal_${interacao.id}` && i.user.id === interacao.user.id,
                time: 60000
            }).catch(() => null);

            if (!submissao) return;

            const quantiaTexto = submissao.fields.getTextInputValue('quantia_input');
            const dadosAtualizados = economia.obterUsuario(ctx.guild.id, usuario.id);
            const quantia = economia.lerQuantia(quantiaTexto, dadosAtualizados.carteira);

            if (!quantia) {
                return submissao.reply({
                    content: `❌ **| Quantia inválida.** Use números (ex: 500), letras (ex: 1k) ou "tudo".`,
                    ephemeral: true
                });
            }

            if (quantia > dadosAtualizados.carteira) {
                return submissao.reply({
                    content: `❌ **| Saldo insuficiente na carteira.** Você possui \`R$${formatarCentavos(dadosAtualizados.carteira)}\`.`,
                    ephemeral: true
                });
            }

            dadosAtualizados.carteira -= quantia;
            dadosAtualizados.banco += quantia;
            economia.salvarUsuario(ctx.guild.id, usuario.id, dadosAtualizados);

            await submissao.reply({
                content: `✅ **Depósito de R$${formatarCentavos(quantia)} realizado com sucesso!**`,
                ephemeral: true
            });

            await resposta.edit({
                components: [criarPainelSaldo(ctx.guild, usuario, dadosAtualizados)]
            }).catch(() => {});
        }

        if (interacao.customId.startsWith('saldo_pagar_')) {
            const dadosAtualizados = economia.obterUsuario(ctx.guild.id, usuario.id);

            if (!dadosAtualizados.divida || dadosAtualizados.divida <= 0) {
                return interacao.reply({
                    content: `❌ **Você não possui nenhuma dívida ativa para pagar!**`,
                    ephemeral: true
                });
            }

            const totalDinheiro = dadosAtualizados.carteira + dadosAtualizados.banco;

            if (totalDinheiro <= 0) {
                return interacao.reply({
                    content: `❌ **Você não tem dinheiro na carteira nem no banco para pagar a sua dívida.**`,
                    ephemeral: true
                });
            }

            const pago = Math.min(totalDinheiro, dadosAtualizados.divida);
            let restanteAPagar = pago;

            if (dadosAtualizados.carteira >= restanteAPagar) {
                dadosAtualizados.carteira -= restanteAPagar;
            } else {
                restanteAPagar -= dadosAtualizados.carteira;
                dadosAtualizados.carteira = 0;
                dadosAtualizados.banco -= restanteAPagar;
            }

            dadosAtualizados.divida -= pago;
            economia.salvarUsuario(ctx.guild.id, usuario.id, dadosAtualizados);

            await interacao.reply({
                content: `🏛️ **Pagamento realizado com sucesso!**\n\n> **Valor pago:** \`R$${formatarCentavos(pago)}\` (descontado do seu saldo)\n> **Dívida restante:** \`R$${formatarCentavos(dadosAtualizados.divida)}\``,
                ephemeral: true
            });

            await resposta.edit({
                components: [criarPainelSaldo(ctx.guild, usuario, dadosAtualizados)]
            }).catch(() => {});
        }
    });

    coletor.on('end', async () => {
        const dadosFinais = economia.obterUsuario(ctx.guild.id, usuario.id);
        await resposta.edit({
            components: [criarPainelSaldo(ctx.guild, usuario, dadosFinais, true)]
        }).catch(() => {});
    });
}

module.exports = {

    nome: 'saldo',

    data: new SlashCommandBuilder()
        .setName('saldo')
        .setDescription('Mostra o saldo de um usuário.')
        .addUserOption(option =>
            option
                .setName('usuario')
                .setDescription('Usuário que deseja consultar.')
                .setRequired(false)
        ),

    async executarPrefixo(mensagem) {
        const usuario = mensagem.mentions.users.first() || mensagem.author;

        return executarComando({
            guild: mensagem.guild,
            user: mensagem.author,
            reply: payload => mensagem.reply(payload)
        }, usuario);
    },

    async executarSlash(interacao) {
        const usuario = interacao.options.getUser('usuario') || interacao.user;

        return executarComando({
            guild: interacao.guild,
            user: interacao.user,
            reply: payload => interacao.reply(payload)
        }, usuario);
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};
