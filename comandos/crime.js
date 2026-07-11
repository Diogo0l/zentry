const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');

const E = require('../sistemas/emojis');
const { obterConfig } = require('../sistemas/configServidor');

const {
    obterUsuario,
    salvarUsuario,
    numeroAleatorio,
    formatarMoedas,
    calcularNivel
} = require('../sistemas/economia');

const COR_PADRAO = 0x9B59B6;
const COR_ERRO = 0xED4245;

const CRIMES = [
    'assaltou uma loja de conveniência',
    'hackeou um caixa eletrônico',
    'clonou o cartão de um bilionário',
    'roubou o cofre de um mercadinho local',
    'assaltou um carro-forte',
    'invadiu o sistema de um banco corporativo',
    'falsificou obras de arte valiosas',
    'roubou a coroa do museu da cidade'
];

function criarLinha() {
    return new SeparatorBuilder()
        .setSpacing(SeparatorSpacingSize.Small)
        .setDivider(true);
}

function formatarTempo(ms) {
    const segundos = Math.ceil(ms / 1000);
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;

    if (minutos <= 0) return `${resto}s`;
    return `${minutos}m ${resto}s`;
}

function formatarCentavos(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function criarPainelErro(titulo, descricao) {
    const container = new ContainerBuilder()
        .setAccentColor(COR_ERRO)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${E.error || '❌'} ${titulo}`
            )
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

function criarPainelSucesso({ guild, autor, ganho, xpTexto, nivelAntes, nivelDepois, subiuNivel, crimeNome }) {
    const container = new ContainerBuilder()
        .setAccentColor(COR_PADRAO)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## 🔫 Crime bem-sucedido!`
            )
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> ${autor} planejou bem e **${crimeNome}**.`
            )
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### Recompensas obtidas
 
> 💰 **Ganhos:** **R$${formatarCentavos(ganho)}**
> 🌟 **XP ganho:** \`${xpTexto}\`
> 📈 **Nível:** \`${nivelAntes}\` → \`${nivelDepois}\``
            )
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                subiuNivel
                    ? `${E.tada || '🎉'} **Você subiu de nível!**`
                    : `${E.icon_clock || '⏰'} **Você poderá tentar outro crime em 20 minutos.**`
            )
        )
        .addSeparatorComponents(criarLinha());

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

function criarPainelFracasso({ guild, autor, multa, dividaCriada, dividaTotal, totalZero, crimeNome }) {
    let detalheMulta = `> ${E.alert} **Multa aplicada:** **R$${formatarCentavos(multa)}**\n`;
    if (totalZero) {
        detalheMulta += `> 💸 **Resultado:** Você não tinha saldo algum na carteira e nem no banco. Uma dívida de **R$${formatarCentavos(multa)}** foi registrada em seu nome.`;
    } else if (dividaCriada > 0) {
        detalheMulta += `> 💸 **Resultado:** Você pagou todo o saldo disponível de carteira e banco, e os **R$${formatarCentavos(dividaCriada)}** restantes viraram dívida.`;
    } else {
        detalheMulta += `> 💸 **Resultado:** A multa foi totalmente descontada do seu saldo.`;
    }

    if (dividaTotal > 0) {
        detalheMulta += `\n> 🏛️ **Dívida total acumulada:** **R$${formatarCentavos(dividaTotal)}**`;
    }

    const container = new ContainerBuilder()
        .setAccentColor(COR_ERRO)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## ${E.alert || '🚨'} O crime não compensou!`
            )
        )
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `> ${autor} tentou praticar um crime (**${crimeNome}**) mas foi pego pela polícia.`
            )
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
`### Consequências

${detalheMulta}`
            )
        )
        .addSeparatorComponents(criarLinha())
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `${E.icon_clock || '⏰'} **Você poderá tentar novamente em 20 minutos.**`
            )
        )

    return {
        components: [container],
        flags: MessageFlags.IsComponentsV2
    };
}

async function executarComando({ guild, autor, reply }) {
    const configServidor = obterConfig(guild.id);
    const xpAtivo = !!configServidor.xpAtivo;

    const dados = obterUsuario(guild.id, autor.id);

    if (!dados.cooldowns) {
        dados.cooldowns = {};
    }
    // 0. Verificar cooldown
    const now = Date.now();
    const cooldownDuration = 20 * 60 * 1000; // 20 minutes in ms
    if (dados.cooldowns.crime && now < dados.cooldowns.crime) {
        const remaining = dados.cooldowns.crime - now;
        return reply(
            criarPainelErro(
                'Cooldown',
                `> ⏰ **Você ainda não pode usar crime. Aguarde ${formatarTempo(remaining)}.**`
            )
        );
    }

    // 1. Verificar se possui arma no inventário
    const temArma = dados.inventario && dados.inventario.arma && dados.inventario.arma > 0;
    if (!temArma) {
        return reply(
            criarPainelErro(
                'Equipamento ausente',
                `> 🔫 **Você precisa comprar uma Arma na loja para realizar um crime.**\n> Use **/loja** ou \`.loja\` para ver a loja e compre com **/comprar arma**.`
            )
        );
    }

    const crimeNome = CRIMES[Math.floor(Math.random() * CRIMES.length)];
    const sucesso = Math.random() < 0.48; // 48% de sucesso

    if (sucesso) {
        // Sucesso: ganha dinheiro e XP
        const ganho = numeroAleatorio(1500, 2320);
        const xpGanho = xpAtivo ? numeroAleatorio(150, 300) : 0;

        const nivelAntes = calcularNivel(dados.xp || 0).nivel;

        dados.carteira += ganho;
        if (xpAtivo) {
            dados.xp += xpGanho;
        }

        const nivelDepois = calcularNivel(dados.xp || 0).nivel;
        const subiuNivel = xpAtivo && nivelDepois > nivelAntes;
        const xpTexto = xpAtivo ? `${xpGanho}` : 'XP desativado';

        dados.cooldowns.crime = now + cooldownDuration;
        salvarUsuario(guild.id, autor.id, dados);

        return reply(
            criarPainelSucesso({
                guild,
                autor,
                ganho,
                xpTexto,
                nivelAntes,
                nivelDepois,
                subiuNivel,
                crimeNome
            })
        );
    } else {
        // Fracasso: paga multa ou cria dívida
        const multa = numeroAleatorio(800, 1500);
        const totalDinheiro = dados.carteira + dados.banco;

        let dividaCriada = 0;
        let totalZero = false;

        if (totalDinheiro === 0) {
            totalZero = true;
            dados.divida = (dados.divida || 0) + multa;
        } else if (totalDinheiro < multa) {
            dividaCriada = multa - totalDinheiro;
            dados.carteira = 0;
            dados.banco = 0;
            dados.divida = (dados.divida || 0) + dividaCriada;
        } else {
            // Deduzir da carteira primeiro
            if (dados.carteira >= multa) {
                dados.carteira -= multa;
            } else {
                const restante = multa - dados.carteira;
                dados.carteira = 0;
                dados.banco -= restante;
            }
        }

        dados.cooldowns.crime = now + cooldownDuration;
        salvarUsuario(guild.id, autor.id, dados);

        return reply(
            criarPainelFracasso({
                guild,
                autor,
                multa,
                dividaCriada,
                dividaTotal: dados.divida,
                totalZero,
                crimeNome
            })
        );
    }
}

module.exports = {

    nome: 'crime',

    data: new SlashCommandBuilder()
        .setName('crime')
        .setDescription('Tenta cometer um crime para ganhar moedas (requer arma).'),

    async executarPrefixo(mensagem) {
        return executarComando({
            guild: mensagem.guild,
            autor: mensagem.author,
            reply: payload => mensagem.reply(payload)
        });
    },

    async executarSlash(interacao) {
        return executarComando({
            guild: interacao.guild,
            autor: interacao.user,
            reply: payload => interacao.reply(payload)
        });
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};
