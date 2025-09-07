import { isPrefixed } from "../predicates.mjs";

import { splitFirst } from "../util/parse.mjs";
import { matches } from "../util/match.mjs";

const prefix = '$help';

const COMMANDS = {
    LISTALL: prefix,
    QUERY: prefix + '-q',
    LISTACTIVE: prefix + '-la',
    LISTSYNTAX: prefix + '-ls',
    QUERYSYNTAX: prefix + '-qs'
}

export const helpPredicate = isPrefixed(prefix);
export const helpHandler = async state => {
    const {event: msg, bot} = state;
    const text = msg.body;
    const chat = await msg.getChat();

    let query;
    let es = bot.handlers.filter(([_, __, {showPredicate}]) => showPredicate(state));
    switch (text.split(' ')[0]) {
        case COMMANDS.LISTALL:
            await chat.sendMessage(`Listing all help text for ${es.length} active bots`);
            for (const [_, __, {name, syntax, description}] of es) {
                await chat.sendMessage(`${name}:\nSYNTAX:\n${syntax}\n\n\n${description}`)
            }
            break;

        case COMMANDS.QUERY:
            query = splitFirst(text.trim(), ' ')[1];
            es = es.filter(([_, __, {name, syntax}]) => matches(query, name, syntax));
            await chat.sendMessage(`Listing help text for ${es.length} bots matching "${query}"`);
            for (const [_, __, {name, syntax, description}] of es) {
                await chat.sendMessage(`${name}:\nSYNTAX:\n${syntax}\n\n\n${description}`);
            }
            break;
        
        case COMMANDS.LISTACTIVE:
            const active = es.map(([_, __, {name}]) => name);
            await chat.sendMessage(`${active.length} active bots.`)
            await chat.sendMessage(active.join('\n'));
            break;

        case COMMANDS.LISTSYNTAX:
            await chat.sendMessage(`Listing all syntax for ${es.length} active bots`);
            for (const [_, __, {name, syntax}] of es) {
                await chat.sendMessage(`${name}:\n${syntax}`);
            }
            break;

        case COMMANDS.QUERYSYNTAX:
            query = splitFirst(text.trim(), ' ')[1];
            es = es.filter(([_, __, {name, syntax}]) => matches(query, name, syntax));
            await chat.sendMessage(`Listing syntax for ${es.length} bots matching "${query}"`);
            for (const [_, __, {name, syntax}] of es) {
                await chat.sendMessage(`${name}:\n${syntax}`);
            }
            break;
    }
}

export const helpHelp = {
    name: "Help Bot",
    syntax: `${COMMANDS.LISTALL}\n` +
            `${COMMANDS.QUERY} <QUERY>\n` +
            `${COMMANDS.LISTACTIVE}\n` +
            `${COMMANDS.LISTSYNTAX}\n` + 
            `${COMMANDS.QUERYSYNTAX} <QUERY>\n`,
    description: `${COMMANDS.LISTALL} displays all available help text.\n` +
                 `${COMMANDS.QUERY} displays help text for bots matching <QUERY>.\n` +
                 `${COMMANDS.LISTACTIVE} lists all active bots.\n` +
                 `${COMMANDS.LISTSYNTAX} lists the syntax for all active bots.\n` +
                 `${COMMANDS.QUERYSYNTAX} lists the syntax for bots matching <QUERY>.`
}

export const helpBot = {
    predicate: helpPredicate,
    handler: helpHandler,
    help: helpHelp,
}
