import fetch from "node-fetch";

import { isPrefixed } from "../predicates.mjs";

import { Calculator } from "../util/calc/calc.mjs";
import { assert_vstring } from "../util/calc/checks.mjs";
import { VString } from "../util/calc/values.mjs";

async function evaluate(calc, expression, chat) {
    try {
        console.log(`Expression: ${expression}`);
        const evaluated = await calc.eval(expression);
        console.log(`Evaluated: ${evaluated}`);
        chat.sendMessage(`${evaluated}`);
    } catch (err) {
        await chat.sendMessage(`Error: ${err}`);
    }
}


const default_calc = async chat => {
    const c = await Calculator.with_stdlib();
    c.defineBuiltin("text", async params => {
        const t = params.get(0);
        await chat.sendMessage(t.toString())

        return c.eval('1');
    });

    c.defineBuiltin("load", params => {
	const url = params.get(0);
  	assert_vstring(url, 'location must be a string');
	fetch(url).then(d => d.text())
	          .then(t => c.eval(t))
	    	  .catch(e => chat.sendMessage(`Error: ${e}`));
	return c.eval('1');
    });	

    c.defineBuiltin("js", params => {
        const script = params.get(0);
        assert_vstring(script, 'script must be a string');
        const result = eval(script.value);
        return new VString(result.toString());
    });
    return c;
}

const CALCS = {};
const ENTERED = {};

const prefix = '$calc';
const COMMANDS = {
    EVAL: prefix,
    RESET: prefix + '-reset',
    ENTER: prefix + '-enter',
    EXIT: prefix + '-exit',
}

export const calcPredicate = isPrefixed(prefix);
export const calcHandler = async state => {
    const {event: msg} = state;

    const chat = await msg.getChat();
    const cid = chat.id.user; 
    const text = msg.body;
    
    const calc = CALCS[cid] || await default_calc(chat);
    CALCS[cid] = calc;

    switch (text.split(' ')[0]) {
        case COMMANDS.EVAL:
            await evaluate(calc, text.slice(COMMANDS.EVAL.length), chat);
            break;

        case COMMANDS.RESET:
            delete CALCS[cid];
            CALCS[cid] = await default_calc(chat);
            break;

        case COMMANDS.ENTER:
            ENTERED[cid] = true;
            break;

        case COMMANDS.EXIT:
            ENTERED[cid] = false;
            break;

        default:
            if (ENTERED[cid] && (!msg.fromMe)) 
                await evaluate(calc, text, chat);
            break;
    }
}

export const calcHelp = {
    name: "Calculator Bot",
    syntax: `${prefix}<EXPR>`,
    description: `A front end to the TBL programming language. http://motiwala.ca/TBL.`
}

export const calcBot = {
    predicate: calcPredicate,
    handler: calcHandler,
    help: calcHelp
}