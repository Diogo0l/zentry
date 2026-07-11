const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType
} = require('discord.js');

const {
    obterConfig,
    salvarConfig
} = require('../sistemas/configServidor');

function criarEmbed(xpAtivo) {
    return new EmbedBuilder()
        .setColor(xpAtivo ? '#57F287' : '#ED4245')
        .setTitle('⚙️ Sistema de XP')
        .setDescription(
            xpAtivo
                ? 'O sistema de XP está atualmente **ativado** neste servidor.'
                : 'O sistema de XP está atualmente **desativado** neste servidor.'
        )
        .addFields(
            {
                name: 'Status atual',
                value: xpAtivo ? '✅ Ativado' : '❌ Desativado',
                inline: true
            },
            {
                name: 'Como funciona?',
                value: 'Quando ativado, os membros podem ganhar XP ao interagir em comandos que dão XP.',
                inline: false
            }
        )
        .setFooter({
            text: 'Use os botões abaixo para alterar o status.'
        })
        .setTimestamp();
}

function criarBotoes(xpAtivo) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId('setxp_ativar')
            .setLabel('Ativar XP')
            .setEmoji('✅')
            .setStyle(ButtonStyle.Success)
            .setDisabled(xpAtivo),

        new ButtonBuilder()
            .setCustomId('setxp_desativar')
            .setLabel('Desativar XP')
            .setEmoji('❌')
            .setStyle(ButtonStyle.Danger)
            .setDisabled(!xpAtivo)
    );
}

async function enviarPainel({ guildId, autorId, reply }) {
    const configServidor = obterConfig(guildId);
    const xpAtivo = !!configServidor.xpAtivo;

    const mensagemPainel = await reply({
        embeds: [criarEmbed(xpAtivo)],
        components: [criarBotoes(xpAtivo)]
    });

    const coletor = mensagemPainel.createMessageComponentCollector({
        componentType: ComponentType.Button,
        time: 5 * 60 * 1000
    });

    coletor.on('collect', async interacao => {
        if (interacao.user.id !== autorId) {
            return interacao.reply({
                content: '❌ Apenas quem executou o comando pode usar estes botões.',
                ephemeral: true
            });
        }

        if (!interacao.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return interacao.reply({
                content: '❌ Você precisa da permissão **Gerenciar Servidor** para alterar o sistema de XP.',
                ephemeral: true
            });
        }

        const novoStatus = interacao.customId === 'setxp_ativar';

        salvarConfig(guildId, {
            xpAtivo: novoStatus
        });

        await interacao.update({
            embeds: [criarEmbed(novoStatus)],
            components: [criarBotoes(novoStatus)]
        });
    });

    coletor.on('end', async () => {
        const configAtual = obterConfig(guildId);
        const xpAtual = !!configAtual.xpAtivo;

        mensagemPainel.edit({
            embeds: [criarEmbed(xpAtual)],
            components: [
                new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId('setxp_ativar_finalizado')
                        .setLabel('Ativar XP')
                        .setEmoji('✅')
                        .setStyle(ButtonStyle.Success)
                        .setDisabled(true),

                    new ButtonBuilder()
                        .setCustomId('setxp_desativar_finalizado')
                        .setLabel('Desativar XP')
                        .setEmoji('❌')
                        .setStyle(ButtonStyle.Danger)
                        .setDisabled(true)
                )
            ]
        }).catch(() => {});
    });
}

module.exports = {
    nome: 'setxp',

    data: new SlashCommandBuilder()
        .setName('setxp')
        .setDescription('Mostra o painel para ativar ou desativar o sistema de XP.')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

    async executarPrefixo(mensagem) {
        if (!mensagem.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return mensagem.reply('❌ Você precisa da permissão **Gerenciar Servidor** para usar este comando.');
        }

        await enviarPainel({
            guildId: mensagem.guild.id,
            autorId: mensagem.author.id,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        if (!interacao.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
            return interacao.reply({
                content: '❌ Você precisa da permissão **Gerenciar Servidor** para usar este comando.',
                ephemeral: true
            });
        }

        await enviarPainel({
            guildId: interacao.guild.id,
            autorId: interacao.user.id,
            reply: payload => interacao.reply({
                ...payload,
                fetchReply: true
            })
        });
    }
};
