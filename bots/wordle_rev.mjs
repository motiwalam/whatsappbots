import { isPrefixed } from "../predicates.mjs";
import english_words from "../data/english_words.mjs";

const STATES = {
    ABSENT: "b",
    PRESENT: "y",
    CORRECT: "g",
};

function get_feedback(soln, guess) {
    const fb = Array(5).fill(0);
    let ids = Array.from({ length: 5 }, (_, i) => i);
    ids = ids.filter(i => soln[i] == guess[i] ? (fb[i] = STATES.CORRECT, false) : true);
    const ss = ids.map(i => soln[i]);
    ids.forEach(i => {
        const c = guess[i];
        if (ss.includes(c)) {
            fb[i] = STATES.PRESENT;
            ss.splice(ss.indexOf(c), 1);
        } else fb[i] = STATES.ABSENT
    });
    return fb.join('');
}

const prefix = "$wordle-rev ";
export const wordlerevPredicate = isPrefixed(prefix);
export const wordlerevHandler = async state => {
    const { event: msg } = state;

    const chat = await msg.getChat();

    const constraint = msg.body.slice(prefix.length).split(' ')[0];
    const [soln, feedback] = constraint.split('+');

    const words = english_words.filter(w => w.length === soln.length && get_feedback(soln, w) === feedback);

    await chat.sendMessage(`${words.length} matches`);
    await chat.sendMessage(words.join('\n'));
}

export const wordlerevHelp = {
    name: "Wordle Reverse Bot",
    syntax: `${prefix}<SOLUTION>+<FEEDBACK>`,
    description: "given the correct answer and the feedback for a guess, produce all possible guesses that would produce that feedback",
}

export const wordlerevBot = {
    predicate: wordlerevPredicate,
    handler: wordlerevHandler,
    help: wordlerevHelp,
}