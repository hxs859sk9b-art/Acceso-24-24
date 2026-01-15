const axios = require('axios');
const cron = require('node-cron');
const express = require('express');
const path = require('path');
const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  SlashCommandBuilder,
  REST,
  Routes
} = require('discord.js');

const TOKEN = process.env.DISCORD_TOKEN;

const CITTADINANZA_CHANNEL_ID = "1458935726430490644";
const CITTADINO_ROLE_ID = "1459656897883013281";
const SENZA_CITTADINANZA_ROLE_ID = "1459298128380563580";
const PATENTE_ROLE_ID = "1460195156475908126"; // ID Ruolo Patente aggiornato
const FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLScrV7Lid4MfzWFm6Fu3mkru-17xuPC4SFqJIWecT0pPh_uknQ/viewform";
const ADMIN_USER_ID = "1398053874538905801"; // Sostituisci con il tuo ID utente Discord
const EMERGENCY_HAMBURG_UNIVERSE_ID = "2711635737"; // Universe ID di Emergency Hamburg
const PRIVATE_SERVER_CODE = "hfax2wrs"; // Codice per il server privato ripristinato
const ANNOUNCEMENT_CHANNEL_ID = "1458538488080236647"; // Canale dove inviare gli annunci automatici
const PATENTE_CHANNEL_ID = "1460071885671895112"; // Canale per la patente

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages
  ],
  partials: [Partials.Channel]
});

const commands = [
  new SlashCommandBuilder()
    .setName("status")
    .setDescription("Controlla o annuncia lo stato del server")
    .addSubcommand(sub =>
      sub.setName("check").setDescription("Controlla lo stato del server Emergency Hamburg su Roblox")
    )
    .addSubcommand(sub =>
      sub.setName("shutdown").setDescription("Annuncia lo spegnimento del server")
    )
    .addSubcommand(sub =>
      sub.setName("attivo").setDescription("Annuncia che il server è attivo")
    )
    .addSubcommand(sub =>
      sub.setName("test").setDescription("Invia un test degli annunci nel canale configurato")
    ),
  new SlashCommandBuilder()
    .setName("cittadinanza")
    .setDescription("Gestisci le richieste di cittadinanza")
    .addSubcommand(sub =>
      sub
        .setName("accetta")
        .setDescription("Accetta la cittadinanza di un utente")
        .addUserOption(opt =>
          opt.setName("utente").setDescription("Utente da accettare").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName("rifiuta")
        .setDescription("Rifiuta la cittadinanza di un utente")
        .addUserOption(opt =>
          opt.setName("utente").setDescription("Utente da rifiutare").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName("setup")
        .setDescription("Reinvia il bottone di cittadinanza nel canale")
    )
    .toJSON(),
  new SlashCommandBuilder()
    .setName("patente")
    .setDescription("Gestisci il sistema patenti")
    .addSubcommand(sub =>
      sub.setName("setup").setDescription("Invia il messaggio per la creazione della patente")
    )
    .addSubcommand(sub =>
      sub
        .setName("accetta")
        .setDescription("Accetta la patente di un utente")
        .addUserOption(opt =>
          opt.setName("utente").setDescription("Utente da accettare").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName("rifiuta")
        .setDescription("Rifiuta la patente di un utente")
        .addUserOption(opt =>
          opt.setName("utente").setDescription("Utente da rifiutare").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName("ritirata")
        .setDescription("Ritira la patente di un utente")
        .addUserOption(opt =>
          opt.setName("utente").setDescription("Utente a cui ritirare la patente").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName("scaduta")
        .setDescription("Segnala la patente come scaduta")
        .addUserOption(opt =>
          opt.setName("utente").setDescription("Utente con patente scaduta").setRequired(true)
        )
    )
    .toJSON()
];

client.once("clientReady", async () => {
  console.log(`Bot online come ${client.user.tag}`);

  try {
    const rest = new REST({ version: "10" }).setToken(TOKEN);
    await rest.put(
      Routes.applicationCommands(client.user.id),
      { body: commands }
    );
    console.log("Comandi registrati");
  } catch (error) {
    console.error("Errore registrazione comandi:", error);
  }

  // Programmazione Annunci Automatici (Ora Italiana)
  // Shutdown alle 00:00
  cron.schedule('0 0 * * *', async () => {
    console.log("Trigger shutdown cron...");
    try {
      const channel = await client.channels.fetch(ANNOUNCEMENT_CHANNEL_ID);
      if (channel) {
        const embed = new EmbedBuilder()
          .setTitle("SSD-Server-shutdown")
          .setDescription("Il server è attualmente offline. L’accesso non autorizzato potrebbe comportare un ban. Si consiglia di non entrare finché non verrà riaperto ufficialmente.")
          .setColor(0xFF0000)
          .setTimestamp();
        await channel.send({ embeds: [embed] });
        console.log("Annuncio shutdown automatico inviato.");
      } else {
        console.error("Canale annunci non trovato:", ANNOUNCEMENT_CHANNEL_ID);
      }
    } catch (error) {
      console.error("Errore annuncio shutdown automatico:", error);
    }
  }, {
    timezone: "Europe/Rome"
  });

  // Server Attivo alle 06:00
  cron.schedule('0 6 * * *', async () => {
    console.log("Trigger attivo cron...");
    try {
      const channel = await client.channels.fetch(ANNOUNCEMENT_CHANNEL_ID);
      if (channel) {
        const embed = new EmbedBuilder()
          .setTitle("SSA-server-online")
          .setDescription(`Il server è ufficialmente aperto e pienamente operativo. Tutti i giocatori possono accedere liberamente e iniziare la propria esperienza senza alcuna limitazione. Lo staff è attivo e disponibile per supporto, segnalazioni e domande.\n\nUnisciti al server, ti aspettiamo!: \`${PRIVATE_SERVER_CODE}\``)
          .setColor(0x00FF00)
          .setTimestamp();
        await channel.send({ embeds: [embed] });
        console.log("Annuncio server attivo automatico inviato.");
      } else {
        console.error("Canale annunci non trovato:", ANNOUNCEMENT_CHANNEL_ID);
      }
    } catch (error) {
      console.error("Errore annuncio server attivo automatico:", error);
    }
  }, {
    timezone: "Europe/Rome"
  });

  // Check di debug ogni 5 minuti per loggare lo stato del cron (rimuovibile dopo il test)
  cron.schedule('*/5 * * * *', () => {
    const now = new Date().toLocaleString("it-IT", { timeZone: "Europe/Rome" });
    console.log(`[Cron Check] Bot attivo, ora italiana corrente: ${now}`);
  });
});

client.on("guildMemberAdd", async member => {
  try {
    await member.roles.add(SENZA_CITTADINANZA_ROLE_ID);
    console.log(`Ruolo Senza Cittadinanza assegnato a ${member.user.tag}`);
  } catch (error) {
    console.error(`Errore assegnazione ruolo ingresso a ${member.user.tag}:`, error);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName } = interaction;

  if (commandName === "status") {
    const sub = interaction.options.getSubcommand();

    if (sub === "check") {
      await interaction.deferReply();
      try {
        const response = await axios.get(`https://games.roblox.com/v1/games?universeIds=${EMERGENCY_HAMBURG_UNIVERSE_ID}`);
        const gameData = response.data.data[0];

        if (!gameData) {
          return interaction.editReply("Impossibile trovare i dati del gioco.");
        }

        const embed = new EmbedBuilder()
          .setTitle("Stato Server Emergency Hamburg")
          .setDescription(`**Server Privato Rimini RP:** [Clicca qui per entrare](https://www.roblox.com/games/7711635737?privateServerLinkCode=${PRIVATE_SERVER_CODE})\n\nUnisciti al server, ti aspettiamo!: \`${PRIVATE_SERVER_CODE}\``)
          .setURL(`https://www.roblox.com/games/${gameData.rootPlaceId}`)
          .addFields(
            { name: "Giocatori Attivi", value: gameData.playing.toString(), inline: true },
            { name: "Visite Totali", value: gameData.visits.toString(), inline: true },
            { name: "Stato", value: gameData.createVipServersAllowed ? "✅ Online" : "❌ Manutenzione/Offline", inline: true }
          )
          .setColor(gameData.playing > 0 ? 0x00FF00 : 0xFF0000)
          .setTimestamp();

        return interaction.editReply({ embeds: [embed] });
      } catch (error) {
        console.error(error);
        return interaction.editReply("Errore durante il recupero dello stato da Roblox.");
      }
    }

    if (sub === "shutdown") {
      const embed = new EmbedBuilder()
        .setTitle("SSD-Server-shutdown")
        .setDescription("Il server è attualmente offline. L’accesso non autorizzato potrebbe comportare un ban. Si consiglia di non entrare finché non verrà riaperto ufficialmente.")
        .setColor(0xFF0000)
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === "attivo") {
      const embed = new EmbedBuilder()
        .setTitle("SSA-server-online")
        .setDescription(`Il server è ufficialmente aperto e pienamente operativo. Tutti i giocatori possono accedere liberamente e iniziare la propria esperienza senza alcuna limitazione. Lo staff è attivo e disponibile per supporto, segnalazioni e domande.\n\nUnisciti al server, ti aspettiamo!: \`${PRIVATE_SERVER_CODE}\``)
        .setColor(0x00FF00)
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === "test") {
      try {
        const channel = await client.channels.fetch(ANNOUNCEMENT_CHANNEL_ID);
        if (channel) {
          await channel.send("🧪 **Test Annunci Automatici**: Se vedi questo messaggio, il bot può scrivere nel canale corretto.");
          return interaction.reply({ content: "Messaggio di test inviato!", ephemeral: true });
        } else {
          return interaction.reply({ content: `Canale ${ANNOUNCEMENT_CHANNEL_ID} non trovato.`, ephemeral: true });
        }
      } catch (error) {
        return interaction.reply({ content: `Errore durante il test: ${error.message}`, ephemeral: true });
      }
    }
  }

  if (commandName === "cittadinanza") {
    const sub = interaction.options.getSubcommand();
    const member = interaction.options.getMember("utente");

    if (sub === "setup") {
      const embed = new EmbedBuilder()
        .setTitle("Richiesta Cittadinanza Rimini RP")
        .setDescription("Per iniziare la tua esperienza a Rimini, registra qui la tua identità ufficiale. Compila la richiesta e ottieni la tua cittadinanza digitale.")
        .setColor(0x00FF00);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("richiedi_cittadinanza")
          .setLabel("Richiedi Cittadinanza")
          .setStyle(ButtonStyle.Success)
      );

      try {
        const channel = await client.channels.fetch(CITTADINANZA_CHANNEL_ID);
        if (channel) {
          await channel.send({ embeds: [embed], components: [row] });
          return interaction.reply({ content: "Messaggio reinviato nel canale cittadinanza.", ephemeral: true });
        } else {
          return interaction.reply({ content: "Canale non trovato.", ephemeral: true });
        }
      } catch (error) {
        console.error(error);
        return interaction.reply({ content: "Errore durante l'invio del messaggio.", ephemeral: true });
      }
    }

    if (!member) {
      return interaction.reply({ content: "Utente non trovato.", ephemeral: true });
    }

    if (sub === "accetta") {
      try {
        await member.roles.add(CITTADINO_ROLE_ID);
        // Rimuove il ruolo "Senza Cittadinanza" se presente
        if (member.roles.cache.has(SENZA_CITTADINANZA_ROLE_ID)) {
          await member.roles.remove(SENZA_CITTADINANZA_ROLE_ID);
        }
        try {
          await member.send("La tua cittadinanza su Rimini RP è stata APPROVATA.\nOra puoi richiedere la patente nel canale dedicato.");
        } catch (e) {
          console.log("Impossibile inviare DM all'utente.");
        }
        return interaction.reply({ content: `Hai accettato ${member.user.tag}. Il ruolo "Senza Cittadinanza" è stato rimosso e quello "Cittadino" è stato aggiunto.`, ephemeral: true });
      } catch (error) {
        console.error(error);
        return interaction.reply({ content: "Errore durante l'assegnazione del ruolo. Verifica che il ruolo del bot sia sopra quello dei cittadini.", ephemeral: true });
      }
    }

    if (sub === "rifiuta") {
      try {
        await member.send("La tua cittadinanza su Rimini RP è stata RIFIUTATA.");
      } catch (e) {
        console.log("Impossibile inviare DM all'utente.");
      }
      return interaction.reply({ content: `Hai rifiutato ${member.user.tag}.`, ephemeral: true });
    }
  }

  if (commandName === "patente") {
    const sub = interaction.options.getSubcommand();

    if (sub === "setup") {
      const embed = new EmbedBuilder()
        .setTitle("FAI LA TUA PATENTE QUI⬇️")
        .setDescription("📄 Crea la tua patente e attendi la risposta del bot Rimini RP.\nAssicurati di aver inserito i tuoi dati della cittadinanza in modo corretto e completo: questo permette al sistema di verificare la tua identità e registrare la richiesta senza errori.\nUna volta elaborata, riceverai le istruzioni per procedere con l’esame.")
        .setColor(0xFFFF00);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("crea_patente")
          .setLabel("Crea Patente")
          .setStyle(ButtonStyle.Primary)
      );

      try {
        const channel = await client.channels.fetch(PATENTE_CHANNEL_ID);
        if (channel) {
          await channel.send({ embeds: [embed], components: [row] });
          return interaction.reply({ content: "Messaggio setup patente inviato.", ephemeral: true });
        } else {
          return interaction.reply({ content: "Canale patente non trovato.", ephemeral: true });
        }
      } catch (error) {
        console.error(error);
        return interaction.reply({ content: "Errore durante l'invio del messaggio patente.", ephemeral: true });
      }
    }

    const member = interaction.options.getMember("utente");

    if (sub === "accetta") {
      try {
        if (member) {
          await member.roles.add(PATENTE_ROLE_ID);
          await member.send("La tua richiesta per la patente su Rimini RP è stata APPROVATA.");
        }
        return interaction.reply({ content: `Hai approvato la patente di ${member ? member.user.tag : "utente non trovato"}.`, ephemeral: true });
      } catch (error) {
        console.error(error);
        return interaction.reply({ content: "Impossibile inviare DM o assegnare ruolo, ma l'azione è stata registrata.", ephemeral: true });
      }
    }

    if (sub === "rifiuta") {
      try {
        if (member) {
          await member.send("La tua richiesta per la patente su Rimini RP è stata RIFIUTATA.");
        }
        return interaction.reply({ content: `Hai rifiutato la patente di ${member ? member.user.tag : "utente non trovato"}.`, ephemeral: true });
      } catch (error) {
        console.error(error);
        return interaction.reply({ content: "Impossibile inviare DM all'utente, ma l'azione è stata registrata.", ephemeral: true });
      }
    }

    if (sub === "ritirata") {
      try {
        if (member) {
          await member.roles.remove(PATENTE_ROLE_ID);
          await member.send("La tua patente è stata ritirata.\nPer eventuali chiarimenti o per conoscere le motivazioni del provvedimento, apri un ticket e il nostro staff ti fornirà tutte le informazioni necessarie.");
        }
        return interaction.reply({ content: `Hai ritirato la patente di ${member ? member.user.tag : "utente non trovato"}.`, ephemeral: true });
      } catch (error) {
        console.error(error);
        return interaction.reply({ content: "Impossibile inviare DM o rimuovere ruolo, ma l'azione è stata registrata.", ephemeral: true });
      }
    }

    if (sub === "scaduta") {
      try {
        if (member) {
          await member.roles.remove(PATENTE_ROLE_ID);
          await member.send("La tua patente su Rimini RP è SCADUTA.\nPer rinnovarla, segui le procedure indicate nel canale patente.");
        }
        return interaction.reply({ content: `Hai segnato come scaduta la patente di ${member ? member.user.tag : "utente non trovato"}.`, ephemeral: true });
      } catch (error) {
        console.error(error);
        return interaction.reply({ content: "Impossibile inviare DM o rimuovere ruolo, ma l'azione è stata registrata.", ephemeral: true });
      }
    }
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isButton()) return;

  if (interaction.customId === "crea_patente") {
    const member = interaction.member;
    
    // Verifica se l'utente ha il ruolo cittadino
    if (!member.roles.cache.has(CITTADINO_ROLE_ID)) {
      return interaction.reply({ 
        content: "❌ Non puoi richiedere la patente senza aver prima ottenuto la cittadinanza!", 
        ephemeral: true 
      });
    }

    // Verifica se l'utente ha già la patente
    if (member.roles.cache.has(PATENTE_ROLE_ID)) {
      return interaction.reply({
        content: "❌ Hai già ottenuto la patente su Rimini RP! Non puoi inviare un'altra richiesta.",
        ephemeral: true
      });
    }

    // Notifica l'admin
    try {
      const admin = await client.users.fetch(ADMIN_USER_ID);
      if (admin) {
        await admin.send(`L'utente ${member.user} (ID: ${member.id}) ha richiesto la patente.`);
      }
    } catch (error) {
      console.error("Errore notifica admin patente:", error);
    }

    return interaction.reply({ 
      content: "✅ Richiesta inviata! Il tuo status di cittadino è stato verificato. Riceverai presto le istruzioni per l'esame.", 
      ephemeral: true 
    });
  }

  if (interaction.customId === "richiedi_cittadinanza") {
    const member = interaction.member;

    // Verifica se l'utente ha già la cittadinanza
    if (member.roles.cache.has(CITTADINO_ROLE_ID)) {
      return interaction.reply({
        content: "❌ Hai già ottenuto la cittadinanza di Rimini RP!",
        ephemeral: true
      });
    }

    // Notifica l'admin quando l'utente clicca
    try {
      const admin = await client.users.fetch(ADMIN_USER_ID);
      if (admin) {
        await admin.send(`L'utente ${member.user} (ID: ${member.id}) sta richiedendo la cittadinanza.`);
      }
    } catch (error) {
      console.error("Errore notifica admin apertura sito:", error);
    }

    // Rispondi all'utente con il link
    return interaction.reply({
      content: `Per compilare il modulo di cittadinanza, clicca qui: ${FORM_URL}`,
      ephemeral: true
    });
  }
});

client.on('messageCreate', (message) => {
  if (message.author.bot) return;
  if (message.content === '!ping') {
    message.reply('Pong!');
  }
});

if (!TOKEN) {
  console.error('DISCORD_TOKEN is not defined in environment variables.');
  process.exit(1);
}

client.login(TOKEN);

// Server web per il sito
const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Sito web attivo su http://0.0.0.0:${PORT}`);
});

