const {
    SlashCommandBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
    SeparatorSpacingSize
} = require('discord.js');
const economia = require('../sistemas/economia');
const mercado = require('../sistemas/mercado');
const E = require('../sistemas/emojis');

const COR_SUCESSO = 0x57F287;
const COR_ERRO = 0xED4245;
const COR_AVISO = 0xFAA61A;
const COR_PADRAO = 0x9B59B6;

// Para cotações: mostra o valor exato acima de 1.000, sem abreviações
function formatarCotacao(valor) {
    valor = Number(valor || 0);
    if (valor >= 1000) {
        return valor.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    }
    return valor.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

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

async function executarComando(ctx, sub, argsAtivo, argsQtd) {
    // ----------------------------------------------------
    // SUBCOMANDO: COTAS (Cotações de Mercado)
    // ----------------------------------------------------
    if (sub === 'cotacoes') {
        const dbMercado = mercado.obterMercado();
        if (!dbMercado) {
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Erro de Mercado`,
                descricao: `> Não foi possível carregar as informações do mercado financeiro.`
            }));
        }

        let descricao = '';
        const ativosOrdenados = Object.entries(mercado.ATIVOS)
            .sort((a, b) => dbMercado.valores[a[0]] - dbMercado.valores[b[0]]);

        for (const [id, config] of ativosOrdenados) {
            const historico = dbMercado.historico[id] || [];
            const precoAtual = dbMercado.valores[id];
            const precoAnterior = historico.length >= 2 ? historico[historico.length - 2] : precoAtual;
            const diff = precoAtual - precoAnterior;
            const pct = precoAnterior > 0 ? (diff / precoAnterior) * 100 : 0;
            const sinal = pct >= 0 ? '+' : '';
            const emojiTrend = pct >= 0 ? '📈' : '📉';
            const grafico = mercado.gerarGrafico(historico);
            
            descricao += `### ${config.emoji} ${config.nome}\n` +
                         `> **Preço atual:** \`R$${formatarCotacao(precoAtual)}\`\n` +
                         `> **Variação (15m):** ${emojiTrend} \`${sinal}${pct.toFixed(2)}%\`\n` +
                         `> **Gráfico recente:** \`[ ${grafico} ]\`\n\n`;
        }

        const proximoTick = Math.ceil((15 * 60 * 1000 - (Date.now() - dbMercado.ultimo_update)) / 1000 / 60);
        descricao += `*Preços oscilam de forma dinâmica a cada 15m. Próxima variação em aproximadamente **${proximoTick} min**.*`;

        return ctx.reply(criarPainel({
            cor: COR_PADRAO,
            titulo: `## ${E.investimento || '📊'} Cotações Atuais`,
            descricao,
            rodape: `Solicitado por ${ctx.user.tag}`
        }));
    }

    // ----------------------------------------------------
    // SUBCOMANDO: CARTEIRA (Carteira Pessoal)
    // ----------------------------------------------------
    if (sub === 'carteira') {
        const dbMercado = mercado.obterMercado();
        const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);
        const agora = Date.now();

        let totalInvestidoVariavel = 0;
        let valorAtualVariavel = 0;
        let listaAtivos = [];

        for (const [id, config] of Object.entries(mercado.ATIVOS)) {
            const qtd = dados.investimentos.carteira[id] || 0;
            const precoMedio = dados.investimentos.carteira[`${id}_preco_medio`] || 0;
            
            if (qtd > 0) {
                const precoAtual = dbMercado.valores[id];
                const custoTotal = qtd * precoMedio;
                const valorAtual = qtd * precoAtual;
                totalInvestidoVariavel += custoTotal;
                valorAtualVariavel += valorAtual;
                
                const lucro = valorAtual - custoTotal;
                const lucroPct = precoMedio > 0 ? (lucro / custoTotal) * 100 : 0;
                const emojiLucro = lucro >= 0 ? '📈' : '📉';
                const sinalLucro = lucro >= 0 ? '+' : '';
                
                listaAtivos.push(
                    `**${config.emoji} ${config.nome}**\n` +
                    `> **Quantidade:** \`${qtd} cotas\` | **Preço Médio:** \`R$${economia.formatarMoedas(precoMedio)}\`\n` +
                    `> **Valor Atual:** \`R$${economia.formatarMoedas(precoAtual)}\` (Total: \`R$${economia.formatarMoedas(valorAtual)}\`)\n` +
                    `> **Rendimento:** ${emojiLucro} \`${sinalLucro}R$${economia.formatarMoedas(lucro)} (${sinalLucro}${lucroPct.toFixed(2)}%)\``
                );
            }
        }

        if (listaAtivos.length === 0) {
            listaAtivos.push('*Você não possui investimentos em renda variável.*');
        }

        let listaRendaFixa = [];
        const cdb = dados.investimentos.renda_fixa.cdb;
        const tesouro = dados.investimentos.renda_fixa.tesouro;

        if (cdb && cdb.valor > 0) {
            const restamMs = cdb.vencimento - agora;
            const restamHoras = Math.max(0, Math.ceil(restamMs / (1000 * 60 * 60)));
            const status = restamMs <= 0 ? '✅ **Maturado (Pronto para resgatar!)**' : `⏳ Vence em **${restamHoras}h**`;
            listaRendaFixa.push(
                `**🐷 CDB Zentry (+5% em 24h)**\n` +
                `> **Valor Aplicado:** \`R$${economia.formatarMoedas(cdb.valor)}\` | **Retorno:** \`R$${economia.formatarMoedas(cdb.valor * 1.05)}\`\n` +
                `> **Status:** ${status}`
            );
        }

        if (tesouro && tesouro.valor > 0) {
            const restamMs = tesouro.vencimento - agora;
            const restamHoras = Math.max(0, Math.ceil(restamMs / (1000 * 60 * 60)));
            const status = restamMs <= 0 ? '✅ **Maturado (Pronto para resgatar!)**' : `⏳ Vence em **${restamHoras}h**`;
            listaRendaFixa.push(
                `**🏛️ Tesouro IPCA (+18% em 72h)**\n` +
                `> **Valor Aplicado:** \`R$${economia.formatarMoedas(tesouro.valor)}\` | **Retorno:** \`R$${economia.formatarMoedas(tesouro.valor * 1.18)}\`\n` +
                `> **Status:** ${status}`
            );
        }

        if (listaRendaFixa.length === 0) {
            listaRendaFixa.push('*Você não possui aplicações em renda fixa ativas.*');
        }

        const patrimonioTotal = dados.carteira + dados.banco + valorAtualVariavel + (cdb?.valor || 0) + (tesouro?.valor || 0);
        const lucroTotalVar = valorAtualVariavel - totalInvestidoVariavel;
        const lucroTotalVarPct = totalInvestidoVariavel > 0 ? (lucroTotalVar / totalInvestidoVariavel) * 100 : 0;
        const sinalTotal = lucroTotalVar >= 0 ? '+' : '';
        const emojiTotal = lucroTotalVar >= 0 ? '📈' : '📉';

        const descricao = `### ${E.Wallet1 || '💳'} Saldo Líquido\n` +
                          `> **Carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\` | **Banco:** \`R$${economia.formatarMoedas(dados.banco)}\`\n` +
                          `> **Patrimônio Total:** \`R$${economia.formatarMoedas(patrimonioTotal)}\` (Incluindo investimentos)\n\n` +
                          `### 📈 Renda Variável (Ações e Cripto)\n` +
                          listaAtivos.join('\n\n') + '\n\n' +
                          `### 🏦 Renda Fixa\n` +
                          listaRendaFixa.join('\n\n') + '\n\n' +
                          `**Rendimento Geral Variável:** ${emojiTotal} \`${sinalTotal}R$${economia.formatarMoedas(lucroTotalVar)} (${sinalTotal}${lucroTotalVarPct.toFixed(2)}%)\``;

        return ctx.reply(criarPainel({
            cor: COR_PADRAO,
            titulo: `## ${E.profile || '💼'} Carteira de Investimentos de ${ctx.user.username}`,
            descricao,
            rodape: `Use .investir resgatar para obter o rendimento final da renda fixa.`
        }));
    }

    // ----------------------------------------------------
    // SUBCOMANDO: COMPRAR (Compra Renda Variável)
    // ----------------------------------------------------
    if (sub === 'comprar') {
        const dbMercado = mercado.obterMercado();
        const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);

        if (!argsAtivo) {
            return ctx.reply(criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Ativo não especificado`,
                descricao: `> Por favor, especifique qual ativo deseja comprar.\n> Ativos disponíveis: \`zent\`, \`btc\`, \`zec\`.`
            }));
        }

        const ativoKey = argsAtivo.toLowerCase();
        const config = mercado.ATIVOS[ativoKey];

        if (!config) {
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Ativo inválido`,
                descricao: `> O ativo \`${argsAtivo}\` não existe.\n> Ativos disponíveis: \`zent\` (ZentryCoin), \`btc\` (Bitcoin), \`zec\` (Zentry Corp).`
            }));
        }

        if (!argsQtd) {
            return ctx.reply(criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Quantidade não especificada`,
                descricao: `> Especifique quantas cotas de **${config.nome}** você deseja comprar.`
            }));
        }

        let quantidade = 0;
        const precoAtual = dbMercado.valores[ativoKey];

        if (['tudo', 'all'].includes(String(argsQtd).toLowerCase())) {
            quantidade = Math.floor(dados.carteira / precoAtual);
        } else {
            quantidade = parseInt(argsQtd);
        }

        if (isNaN(quantidade) || quantidade <= 0) {
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Quantidade inválida`,
                descricao: `> A quantidade digitada \`${argsQtd}\` não é válida. Digite um número inteiro maior que 0 ou "tudo".`
            }));
        }

        const custoTotal = precoAtual * quantidade;

        if (dados.carteira < custoTotal) {
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Saldo insuficiente na carteira`,
                descricao: `> Você não possui saldo suficiente na carteira para realizar esta compra.\n\n` +
                           `> **Custo da compra:** \`R$${economia.formatarMoedas(custoTotal)}\` (${quantidade} cotas de ${config.nome})\n` +
                           `> **Seu saldo na carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``
            }));
        }

        dados.carteira -= custoTotal;

        const qtdAntiga = dados.investimentos.carteira[ativoKey] || 0;
        const precoMedioAntigo = dados.investimentos.carteira[`${ativoKey}_preco_medio`] || 0;
        const qtdNova = qtdAntiga + quantidade;
        const precoMedioNovo = ((precoMedioAntigo * qtdAntiga) + (precoAtual * quantidade)) / qtdNova;

        dados.investimentos.carteira[ativoKey] = qtdNova;
        dados.investimentos.carteira[`${ativoKey}_preco_medio`] = Math.round(precoMedioNovo * 100) / 100;

        economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

        return ctx.reply(criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Compra realizada com sucesso!`,
            descricao: `> Você comprou **${quantidade}** cotas de **${config.nome}**.\n\n` +
                       `> **Preço pago por cota:** \`R$${economia.formatarMoedas(precoAtual)}\`\n` +
                       `> **Total investido:** \`R$${economia.formatarMoedas(custoTotal)}\`\n` +
                       `> **Preço médio atualizado:** \`R$${economia.formatarMoedas(dados.investimentos.carteira[`${ativoKey}_preco_medio`])}\`\n` +
                       `> **Saldo restante na carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``,
            rodape: `Comprado por ${ctx.user.tag}`
        }));
    }

    // ----------------------------------------------------
    // SUBCOMANDO: VENDER (Venda Renda Variável)
    // ----------------------------------------------------
    if (sub === 'vender') {
        const dbMercado = mercado.obterMercado();
        const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);

        if (!argsAtivo) {
            return ctx.reply(criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Ativo não especificado`,
                descricao: `> Por favor, especifique qual ativo deseja vender.\n> Ativos disponíveis: \`zent\`, \`btc\`, \`zec\`.`
            }));
        }

        const ativoKey = argsAtivo.toLowerCase();
        const config = mercado.ATIVOS[ativoKey];

        if (!config) {
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Ativo inválido`,
                descricao: `> O ativo \`${argsAtivo}\` não existe.\n> Ativos disponíveis: \`zent\`, \`btc\`, \`zec\`.`
            }));
        }

        const qtdPossuida = dados.investimentos.carteira[ativoKey] || 0;

        if (qtdPossuida <= 0) {
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Sem ativos`,
                descricao: `> Você não possui nenhuma cota de **${config.nome}** em sua carteira.`
            }));
        }

        if (!argsQtd) {
            return ctx.reply(criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Quantidade não especificada`,
                descricao: `> Especifique quantas cotas você deseja vender (ou digite "tudo").`
            }));
        }

        let quantidade = 0;
        if (['tudo', 'all'].includes(String(argsQtd).toLowerCase())) {
            quantidade = qtdPossuida;
        } else {
            quantidade = parseInt(argsQtd);
        }

        if (isNaN(quantidade) || quantidade <= 0 || quantidade > qtdPossuida) {
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Quantidade inválida`,
                descricao: `> Quantidade inválida. Você possui **${qtdPossuida}** cotas de **${config.nome}**.\n> Digite um número inteiro correspondente ou "tudo".`
            }));
        }

        const precoAtual = dbMercado.valores[ativoKey];
        const receita = precoAtual * quantidade;
        const precoMedioCompra = dados.investimentos.carteira[`${ativoKey}_preco_medio`] || 0;
        const custoCompra = precoMedioCompra * quantidade;
        const lucro = receita - custoCompra;
        const lucroPct = precoMedioCompra > 0 ? (lucro / custoCompra) * 100 : 0;
        const emojiLucro = lucro >= 0 ? '📈' : '📉';
        const sinalLucro = lucro >= 0 ? '+' : '';

        // Executa a venda
        dados.investimentos.carteira[ativoKey] -= quantidade;
        if (dados.investimentos.carteira[ativoKey] === 0) {
            dados.investimentos.carteira[`${ativoKey}_preco_medio`] = 0;
        }
        dados.carteira += receita;

        economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

        return ctx.reply(criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Venda realizada com sucesso!`,
            descricao: `> Você vendeu **${quantidade}** cotas de **${config.nome}**.\n\n` +
                       `> **Preço de venda por cota:** \`R$${economia.formatarMoedas(precoAtual)}\`\n` +
                       `> **Valor creditado na carteira:** \`R$${economia.formatarMoedas(receita)}\`\n` +
                       `> **Rendimento da venda:** ${emojiLucro} \`${sinalLucro}R$${economia.formatarMoedas(lucro)} (${sinalLucro}${lucroPct.toFixed(2)}%)\`\n` +
                       `> **Cotas restantes de ${config.nome}:** \`${dados.investimentos.carteira[ativoKey]} cotas\``,
            rodape: `Vendido por ${ctx.user.tag}`
        }));
    }

    // ----------------------------------------------------
    // SUBCOMANDO: CDB / TESOURO (Renda Fixa)
    // ----------------------------------------------------
    if (sub === 'cdb' || sub === 'tesouro') {
        const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);
        const tipo = sub;
        const configRF = {
            cdb: {
                nome: 'CDB Zentry',
                min: 1000,
                rendimento: 0.05,
                duracaoMs: 24 * 60 * 60 * 1000, // 24 horas
                duracaoTexto: '24 horas',
                emoji: '🐷'
            },
            tesouro: {
                nome: 'Tesouro IPCA',
                min: 5000,
                rendimento: 0.18,
                duracaoMs: 72 * 60 * 60 * 1000, // 3 dias
                duracaoTexto: '72 horas (3 dias)',
                emoji: '🏛️'
            }
        }[tipo];

        if (!argsQtd) {
            return ctx.reply(criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Uso incorreto`,
                descricao: `> Como usar: \`.investir ${tipo} <quantia>\`\n` +
                           `> Exemplo: \`.investir ${tipo} 5000\` ou \`.investir ${tipo} tudo\`\n\n` +
                           `> **Mínimo:** R$${economia.formatarMoedas(configRF.min)} | **Rendimento:** +${configRF.rendingText || (configRF.rendimento * 100)}% em ${configRF.duracaoTexto}.`
            }));
        }

        if (dados.investimentos.renda_fixa[tipo]?.valor > 0) {
            const restamMs = dados.investimentos.renda_fixa[tipo].vencimento - Date.now();
            const restamHoras = Math.max(0, Math.ceil(restamMs / (1000 * 60 * 60)));
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Aplicação ativa`,
                descricao: `> Você já possui uma aplicação ativa em **${configRF.nome}**.\n` +
                           `> Ela vencerá em **${restamHoras}h**. Aguarde o vencimento e resgate usando \`.investir resgatar\` antes de aplicar novamente.`
            }));
        }

        const quantia = economia.lerQuantia(argsQtd, dados.carteira);

        if (!quantia || quantia < configRF.min) {
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Quantia inválida`,
                descricao: `> A quantia mínima para aplicar no **${configRF.nome}** é \`R$${economia.formatarMoedas(configRF.min)}\`.`
            }));
        }

        if (quantia > dados.carteira) {
            return ctx.reply(criarPainel({
                cor: COR_ERRO,
                titulo: `## ${E.error || '❌'} Saldo insuficiente na carteira`,
                descricao: `> Você não possui saldo suficiente na carteira para realizar esta aplicação.\n` +
                           `> **Seu saldo na carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\` | **Tentou aplicar:** \`R$${economia.formatarMoedas(quantia)}\``
            }));
        }

        dados.carteira -= quantia;
        dados.investimentos.renda_fixa[tipo] = {
            valor: quantia,
            vencimento: Date.now() + configRF.duracaoMs
        };

        economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

        const retorno = Math.round(quantia * (1 + configRF.rendimento));

        return ctx.reply(criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${configRF.emoji} Aplicação realizada!`,
            descricao: `> Você aplicou **R$${economia.formatarMoedas(quantia)}** no **${configRF.nome}**.\n\n` +
                       `> **Retorno estimado:** \`R$${economia.formatarMoedas(retorno)}\` (+${configRF.rendimento * 100}%)\n` +
                       `> **Duração:** \`${configRF.duracaoTexto}\` (Disponível para resgate em ${new Date(dados.investimentos.renda_fixa[tipo].vencimento).toLocaleString('pt-BR')})\n` +
                       `> **Saldo restante na carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``,
            rodape: `Aplicado por ${ctx.user.tag}`
        }));
    }

    // ----------------------------------------------------
    // SUBCOMANDO: RESGATAR (Resgata Renda Fixa)
    // ----------------------------------------------------
    if (sub === 'resgatar') {
        const dados = economia.obterUsuario(ctx.guild.id, ctx.user.id);
        const agora = Date.now();

        let totalResgatado = 0;
        let rendimentoGanho = 0;
        let acoesEfetuadas = [];

        const cdb = dados.investimentos.renda_fixa.cdb;
        if (cdb && cdb.valor > 0) {
            if (agora >= cdb.vencimento) {
                const rendimento = Math.round(cdb.valor * 0.05);
                totalResgatado += cdb.valor + rendimento;
                rendimentoGanho += rendimento;
                acoesEfetuadas.push(`🐷 **CDB Zentry:** Resgatado \`R$${economia.formatarMoedas(cdb.valor + rendimento)}\` (Lucro: \`R$${economia.formatarMoedas(rendimento)}\`)`);
                dados.investimentos.renda_fixa.cdb = { valor: 0, vencimento: 0 };
            }
        }

        const tesouro = dados.investimentos.renda_fixa.tesouro;
        if (tesouro && tesouro.valor > 0) {
            if (agora >= tesouro.vencimento) {
                const rendimento = Math.round(tesouro.valor * 0.18);
                totalResgatado += tesouro.valor + rendimento;
                rendimentoGanho += rendimento;
                acoesEfetuadas.push(`🏛️ **Tesouro IPCA:** Resgatado \`R$${economia.formatarMoedas(tesouro.valor + rendimento)}\` (Lucro: \`R$${economia.formatarMoedas(rendimento)}\`)`);
                dados.investimentos.renda_fixa.tesouro = { valor: 0, vencimento: 0 };
            }
        }

        if (totalResgatado === 0) {
            let listaAplicações = [];
            if (cdb && cdb.valor > 0) {
                const restamMs = cdb.vencimento - agora;
                const restamHoras = Math.max(0, Math.ceil(restamMs / (1000 * 60 * 60)));
                listaAplicações.push(`🐷 **CDB Zentry:** \`R$${economia.formatarMoedas(cdb.valor)}\` | Restam **${restamHoras}h**.`);
            }
            if (tesouro && tesouro.valor > 0) {
                const restamMs = tesouro.vencimento - agora;
                const restamHoras = Math.max(0, Math.ceil(restamMs / (1000 * 60 * 60)));
                listaAplicações.push(`🏛️ **Tesouro IPCA:** \`R$${economia.formatarMoedas(tesouro.valor)}\` | Restam **${restamHoras}h**.`);
            }
            
            if (listaAplicações.length === 0) {
                return ctx.reply(criarPainel({
                    cor: COR_AVISO,
                    titulo: `## ${E.icons_warning || '⚠️'} Sem aplicações`,
                    descricao: `> Você não possui nenhuma aplicação ativa de Renda Fixa no momento.\n> Invista usando \`.investir cdb <quantia>\` ou \`.investir tesouro <quantia>\`.`
                }));
            } else {
                return ctx.reply(criarPainel({
                    cor: COR_AVISO,
                    titulo: `## ${E.icon_clock || '⏳'} Aplicações em andamento`,
                    descricao: `> Suas aplicações de Renda Fixa ainda estão rendendo:\n\n` + listaAplicações.join('\n') + `\n\n> *Aguarde o prazo expirar para resgatar com lucros.*`
                }));
            }
        }

        dados.carteira += totalResgatado;
        economia.salvarUsuario(ctx.guild.id, ctx.user.id, dados);

        return ctx.reply(criarPainel({
            cor: COR_SUCESSO,
            titulo: `## ${E.Sucess || '✅'} Resgate realizado!`,
            descricao: `> Suas aplicações vencidas foram resgatadas com sucesso:\n\n` +
                       acoesEfetuadas.join('\n') + `\n\n` +
                       `> **Total creditado na carteira:** \`R$${economia.formatarMoedas(totalResgatado)}\` (Sendo \`R$${economia.formatarMoedas(rendimentoGanho)}\` de lucro líquido)\n` +
                       `> **Saldo atualizado da carteira:** \`R$${economia.formatarMoedas(dados.carteira)}\``,
            rodape: `Resgatado por ${ctx.user.tag}`
        }));
    }
}

module.exports = {
    nome: 'investir',

    data: new SlashCommandBuilder()
        .setName('investir')
        .setDescription('Painel de investimentos')
        .addSubcommand(subcommand =>
            subcommand
                .setName('cotacoes')
                .setDescription('Mostra as cotações atuais de cripto e ações.')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('carteira')
                .setDescription('Mostra sua carteira pessoal de investimentos.')
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('comprar')
                .setDescription('Compra cotas de um ativo do mercado.')
                .addStringOption(option =>
                    option
                        .setName('ativo')
                        .setDescription('O ativo para comprar')
                        .setRequired(true)
                        .addChoices(
                            { name: 'ZentryCoin ($ZENT)', value: 'zent' },
                            { name: 'Bitcoin ($BTC)', value: 'btc' },
                            { name: 'Zentry Corp ($ZEC)', value: 'zec' }
                        )
                )
                .addStringOption(option =>
                    option
                        .setName('quantidade')
                        .setDescription('Quantidade de cotas para comprar ou "tudo"')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('vender')
                .setDescription('Vende cotas de um ativo do mercado.')
                .addStringOption(option =>
                    option
                        .setName('ativo')
                        .setDescription('O ativo para vender')
                        .setRequired(true)
                        .addChoices(
                            { name: 'ZentryCoin ($ZENT)', value: 'zent' },
                            { name: 'Bitcoin ($BTC)', value: 'btc' },
                            { name: 'Zentry Corp ($ZEC)', value: 'zec' }
                        )
                )
                .addStringOption(option =>
                    option
                        .setName('quantidade')
                        .setDescription('Quantidade de cotas ou "tudo"')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('cdb')
                .setDescription('Aplica no CDB Zentry (Rendimento +5% em 24h, mínimo R$1.000).')
                .addStringOption(option =>
                    option
                        .setName('quantia')
                        .setDescription('Quantia para aplicar. Ex: 1000, 5k, tudo.')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('tesouro')
                .setDescription('Aplica no Tesouro IPCA (Rendimento +18% em 72h, mínimo R$5.000).')
                .addStringOption(option =>
                    option
                        .setName('quantia')
                        .setDescription('Quantia para aplicar. Ex: 5000, 10k, tudo.')
                        .setRequired(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('resgatar')
                .setDescription('Resgata os rendimentos vencidos da renda fixa.')
        ),

    async executarPrefixo(mensagem, args) {
        let sub = (args[0] || 'cotacoes').toLowerCase();
        if (['carteira', 'car', 'port', 'portfolio'].includes(sub)) sub = 'carteira';
        if (['cotacoes', 'cotacao', 'cotações', 'cotação', 'preços', 'precos', 'mercado'].includes(sub)) sub = 'cotacoes';
        if (['comprar', 'compra', 'buy'].includes(sub)) sub = 'comprar';
        if (['vender', 'venda', 'sell'].includes(sub)) sub = 'vender';
        if (['cdb', 'poupanca', 'poupança'].includes(sub)) sub = 'cdb';
        if (['tesouro', 'ipca'].includes(sub)) sub = 'tesouro';
        if (['resgatar', 'resgate'].includes(sub)) sub = 'resgatar';

        let argsAtivo = null;
        let argsQtd = null;

        if (sub === 'comprar' || sub === 'vender') {
            argsAtivo = args[1];
            argsQtd = args[2];
        } else if (sub === 'cdb' || sub === 'tesouro') {
            argsQtd = args[1];
        }

        const validSubs = ['cotacoes', 'carteira', 'comprar', 'vender', 'cdb', 'tesouro', 'resgatar'];
        if (!validSubs.includes(sub)) {
            return mensagem.reply(criarPainel({
                cor: COR_AVISO,
                titulo: `## ${E.icons_warning || '⚠️'} Comando incorreto`,
                descricao: `> O subcomando \`${args[0]}\` não foi reconhecido.\n\n` +
                           `> **Opções disponíveis:**\n` +
                           `> \`!investir cotacoes\` - Cotações atuais de cripto/ações\n` +
                           `> \`!investir carteira\` - Ver seus investimentos atuais\n` +
                           `> \`!investir comprar <ativo> <quantidade>\` - Comprar cotas\n` +
                           `> \`!investir vender <ativo> <quantidade>\` - Vender cotas\n` +
                           `> \`!investir cdb <quantia>\` - Aplicar no CDB (+5% em 24h)\n` +
                           `> \`!investir tesouro <quantia>\` - Aplicar no Tesouro (+18% em 72h)\n` +
                           `> \`!investir resgatar\` - Resgatar aplicações finalizadas`
            }));
        }

        return executarComando(
            criarContextoPrefixo(mensagem, args),
            sub,
            argsAtivo,
            argsQtd
        );
    },

    async executarSlash(interacao) {
        const sub = interacao.options.getSubcommand();
        let argsAtivo = null;
        let argsQtd = null;

        if (sub === 'comprar' || sub === 'vender') {
            argsAtivo = interacao.options.getString('ativo');
            argsQtd = interacao.options.getString('quantidade');
        } else if (sub === 'cdb' || sub === 'tesouro') {
            argsQtd = interacao.options.getString('quantia');
        }

        return executarComando(
            criarContextoSlash(interacao),
            sub,
            argsAtivo,
            argsQtd
        );
    },

    async executar(mensagem, args) {
        return this.executarPrefixo(mensagem, args);
    }
};
