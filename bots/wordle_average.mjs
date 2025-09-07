import { andAsync, orAsync, isPrefixed, isInChat } from "../predicates.mjs";

import { getTodayInEst, getDaysBetween } from "../util/timecalc.mjs";

import WORDLESTART from "../data/wordle_start.mjs";

const MSG_BATCH_SIZE = 100;

const getAllAfter = async (t, c) => {
    let msgs, attempts = 1;
    /*
    fetchMessages doesn't use any sort of cursor internally to keep track of where it is
    that means repeated calls to the function will return the same messages

    however, Chat.fetchMessages delegates to whatsapp web, and whatsapp web
    will save all previously fetched messages

    this is why calling fetchMessages(1000) will be slow the first time, and nearly
    instant the second time

    that is also why the loop is done like this, it looks like we are repeating the same
    work, and in a sense we are but it is not nearly as expensive as actually fetching
    the same messages over and over again
    */
    do { msgs = await c.fetchMessages({limit: MSG_BATCH_SIZE * attempts++}) } 
    while (msgs[0].timestamp * 1000 > t);

    return msgs;
}

const transform = s => s?.toLowerCase?.() == 'x' ? 7 : Number(s);

const prefixes = ['!wordle-avg', '$wordle-avg', 'Wordle '];
export const wordleavgPredicate = andAsync(isInChat('Squad'), orAsync(...prefixes.map(isPrefixed)));
export const wordleavgHandler = async state => {
    console.log(`matching message received in Squad`);

    const { event: msg } = state;

    const chat = await msg.getChat();

    const today = getTodayInEst();

    const msgs = await getAllAfter(today.getTime(), chat);

    console.log(`fetched ${msgs.length} messages`);

    const day = getDaysBetween(today, WORDLESTART);
    const prefix = `Wordle ${day} `;
    
    const scores = msgs.filter(m => m.body.startsWith(prefix))
                       .map(m => m.body.slice(prefix.length)[0])
                       .map(transform);
                       
    const sum = scores.length && scores.reduce((a, b) => a + b);
    const avg = (sum / scores.length).toPrecision(3)
    
    msg.reply(`Average score for Wordle ${day}: ${sum} / ${scores.length} = ${avg}`);
}

export const wordleavgHelp = {
    name: "Wordle Average Bot",
    syntax: prefixes.join('\n'),
    description: "Calculates the average scores for the current day's Wordle",
    showPredicate: isInChat('Squad'),
}

export const wordleavgBot = {
    predicate: wordleavgPredicate,
    handler: wordleavgHandler,
    help: wordleavgHelp,
}    
