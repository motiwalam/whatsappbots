import { isPrefixed, and } from "../predicates.mjs";
import english_words from "../data/english_words.mjs";

const STATES = {
    ABSENT: "b",
    PRESENT: "y",
    CORRECT: "g",
};

export const get_filter = (guess, feedback) => {
    const counts = Array.from(guess, c => ({[c]: 0})).reduce((a, b) => Object.assign(a, b));
    feedback.forEach((s, i) => [STATES.PRESENT, STATES.CORRECT].includes(s) && counts[guess[i]]++);
    const numocc = (w, e) => Array.from(w).filter(c => c == e).length;
    const cfilters = feedback.map((s, i) => {
        let out;
        switch (s) {
            case STATES.ABSENT:
                out = w => w[i] != guess[i] && numocc(w, guess[i]) <= counts[guess[i]];
                break;

            case STATES.PRESENT:
                out = w => w.includes(guess[i]) && w[i] != guess[i] && numocc(w, guess[i]) >= counts[guess[i]];
                break;

            case STATES.CORRECT:
                out = w => w[i] == guess[i] && numocc(w, guess[i]) >= counts[guess[i]];
                break;

            default:
                out = () => true
        }

        return out;
    });

    return word => word.length == guess.length && cfilters.every(f => f(word));
};

const prefix = "$wordle ";
export const wordlePredicate = isPrefixed(prefix);
export const wordleHandler = async state => {
    const {event: msg} = state;

    const chat = await msg.getChat();

    const constraints = msg.body.slice(prefix.length).split(' ');
    
    const filter = and(...constraints.map(c => c.split('+'))
                                     .map(([g, f]) => get_filter(g, Array.from(f.slice(0, g.length).padEnd(g.length, '_').toLowerCase()))))
    
    const cur = english_words.filter(filter);

    await chat.sendMessage(`${cur.length} matches`);
    await chat.sendMessage(cur.join('\n'));
}

export const wordleHelp = {
    name: "Wordle Solver Bot",
    syntax: `${prefix}<CONSTRAINTS...>`,
    description: `a CONSTRAINT is "word+feedback" where word is the guess and feedback is a string of B, G, Y.`
}

export const wordleBot = {
    predicate: wordlePredicate,
    handler: wordleHandler,
    help: wordleHelp,
}