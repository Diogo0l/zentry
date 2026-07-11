const fs = require('fs');

const {
    Client,
    GatewayIntentBits,
    Collection,
    ActivityType
} = require('discord.js');

require('dotenv').config();

const config = require('./config');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildPresences
    ]
});

client.inicio = Date.now();

client.commands = new Collection();

const arquivosComandos = fs
    .readdirSync('./comandos')
    .filter(arquivo => arquivo.endsWith('.js'));

for (const arquivo of arquivosComandos) {
    const comando = require(`./comandos/${arquivo}`);

    if (comando.nome) {
        client.commands.set(comando.nome, comando);
    }

    if (comando.data) {
        client.commands.set(comando.data.name, comando);
    }

    console.log(`✅ Comando carregado: ${comando.nome || comando.data?.name || arquivo}`);
}

function pegarTipoAtividade(tipo) {
    const tipos = {
        Playing: ActivityType.Playing,
        Watching: ActivityType.Watching,
        Listening: ActivityType.Listening,
        Competing: ActivityType.Competing
    };

    return tipos[tipo] || ActivityType.Playing;
}

function iniciarStatusRotativo(client) {
    const statusConfig = config.statusBot;

    if (!statusConfig?.atividades?.length) return;

    let index = 0;

    function atualizarStatus() {
        const atividade = statusConfig.atividades[index];

        client.user.setPresence({
            status: statusConfig.status || 'online',
            activities: [
                {
                    name: atividade.nome.replace('{comandos}', client.commands.size),
                    type: pegarTipoAtividade(atividade.tipo)
                }
            ]
        });

        index++;

        if (index >= statusConfig.atividades.length) {
            index = 0;
        }
    }

    atualizarStatus();

    setInterval(atualizarStatus, statusConfig.intervalo || 15000);
}

client.once('ready', () => {
    console.log(`${client.user.tag} está online!`);

    iniciarStatusRotativo(client);
});

client.on('guildMemberAdd', async membro => {
    const { obterConfig } = require('./sistemas/configServidor');
    const configServidor = obterConfig(membro.guild.id);

    if (!configServidor.autorole) return;

    const cargo = membro.guild.roles.cache.get(configServidor.autorole);
    if (!cargo) return;

    membro.roles.add(cargo).catch(() => { });
});

// COMANDOS COM PREFIXO
client.on('messageCreate', async mensagem => {
    if (mensagem.author.bot) return;
    if (!mensagem.guild) return;

    const { obterConfig } = require('./sistemas/configServidor');
    const configServidor = obterConfig(mensagem.guild.id);

    const prefixo = configServidor.prefixo || config.prefixoPadrao || '!';

    const mencoesBot = [
        `<@${mensagem.client.user.id}>`,
        `<@!${mensagem.client.user.id}>`
    ];

    if (mencoesBot.includes(mensagem.content.trim())) {
        return mensagem.reply({
            content: `Olá, ${mensagem.author}! Meu prefixo neste servidor é \`${prefixo}\`.\nUse \`${prefixo}help\` ou \`/help\` para ver meus comandos.`,
            allowedMentions: {
                repliedUser: false,
                users: []
            }
        });
    }

    if (!mensagem.content.startsWith(prefixo)) return;

    const args = mensagem.content
        .slice(prefixo.length)
        .trim()
        .split(/ +/);

    const nomeComando = args.shift()?.toLowerCase();

    if (!nomeComando) return;

    const comando = client.commands.get(nomeComando);

    if (!comando) return;

    const replyOriginal = mensagem.reply.bind(mensagem);

    mensagem.reply = (opcoes) => {
        if (typeof opcoes === 'string') {
            opcoes = {
                content: opcoes
            };
        }

        return replyOriginal({
            ...opcoes,
            allowedMentions: {
                ...opcoes.allowedMentions,
                repliedUser: false
            }
        });
    };

    try {
        if (comando.executarPrefixo) {
            await comando.executarPrefixo(mensagem, args);
        } else if (comando.executar) {
            await comando.executar(mensagem, args);
        } else {
            await mensagem.reply('❌ Este comando não possui função de prefixo.');
        }
    } catch (erro) {
        console.error(erro);
        await mensagem.reply('❌ Ocorreu um erro ao executar o comando.');
    }
});

// COMANDOS SLASH
client.on('interactionCreate', async interacao => {
    if (!interacao.isChatInputCommand()) return;

    const comando = client.commands.get(interacao.commandName);

    if (!comando) return;

    try {
        if (comando.executarSlash) {
            await comando.executarSlash(interacao);
        } else {
            await interacao.reply({
                content: '❌ Este comando ainda não foi adaptado para slash command.',
                ephemeral: true
            });
        }
    } catch (erro) {
        console.error(erro);

        const respostaErro = {
            content: '❌ Ocorreu um erro ao executar este comando.',
            ephemeral: true
        };

        try {
            if (interacao.replied || interacao.deferred) {
                await interacao.followUp(respostaErro);
            } else {
                await interacao.reply(respostaErro);
            }
        } catch (e) {
            console.error('Erro ao responder interação:', e);
        }
    }
});

client.login(process.env.TOKEN);