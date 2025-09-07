import { isPrefixed } from "../predicates.mjs";

const prefix = "$ping";
export const pingPredicate = isPrefixed(prefix);
export const pingHandler = async ({event: msg}) => msg.reply('pong');
export const pingHelp = {
    name: "Ping Bot",
    syntax: prefix,
    description: "simple ping bot for testing"
}

export const pingBot = {
    predicate: pingPredicate,
    handler: pingHandler,
    help: pingHelp,
}  