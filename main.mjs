import wwebjs from "whatsapp-web.js";
import process from "process";
import { Bot } from "./bot.mjs";
import * as BOTS from "./bots/index.mjs";

const { Client, LocalAuth, LegacySessionAuth } = wwebjs;

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true
    }
});

client.on('ready', () => console.log('ready...'));
client.on('qr', qr => console.log(qr));

process.once('SIGINT', async () => {
    console.log("destroying client...");
    await client.destroy();
    process.exit();
});

const mkeys = (o, p) => Object.keys(o).filter(p).map(k => o[k]);
const bots = mkeys(BOTS, s => s.endsWith('Bot'));

const bot = new Bot(client);
bots.forEach(({predicate, handler, help}) => bot.dispatchIf(predicate, handler, help))

bot.initialize();
