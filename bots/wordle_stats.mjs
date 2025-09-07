import { andAsync, isPrefixed, isInChat } from "../predicates.mjs"
import { solns as soln_words } from "../data/wordle_words.mjs";

import { getDaysBetween, getTodayInEst } from "../util/timecalc.mjs";
import WORDLESTART from "../data/wordle_start.mjs";

const APS = {
	"Average score for Wordle ": {
		parse: s => {
			const r = s.split(" ");
			return [r[0], r[r.length - 1]].map(parseFloat)
		}
	},
}

const AVGPREFIXES = Object.keys(APS);

const LIMIT = 200;

const tmpid = '16477676353-1591546009@g.us';

const searchAll = (client, chatId, limit) => async query => {
	let n, matches = [], attempts = 1;
	do {
		n = matches.length;
		matches = await client.searchMessages(query, {chatId, limit: limit * attempts++});
	} while (matches.length > n);

	return matches;
}

function analyse(ss, options) {
	options = options ?? {
		target: 3.5,
		nospoiler: true
	};
	const {
		target,
		nospoiler
	} = options;
	
	nospoiler && delete ss[getDaysBetween(getTodayInEst(), WORDLESTART)];

	const scores = Object.values(ss);
	
	const sum = scores.reduce((a, b) => a + b);
	const length = scores.length;
	const avg = sum / length;

	const reached_target = scores.filter(x => x <= target).length;
	const winpercent = 100 * reached_target / length;
	
	const sorted = Object.entries(ss).sort(([_, s1], [__, s2]) => s1 - s2);
	const [mxday, mxscore] = sorted[sorted.length - 1];
	const mxword = soln_words[mxday].toUpperCase();

	const [mnday, mnscore] = sorted[0];
	const mnword = soln_words[mnday].toUpperCase();

	const summary = `All time average: ${sum.toPrecision(3)} / ${length} = ${avg.toPrecision(3)}\n` +
					`Number of times <= ${target}: ${reached_target}\n` +
					`Winning ${winpercent.toPrecision(2)}% of the time\n` +
					`Maximum score: ${mxscore} for ${mxword} on ${mxday}\n` +
					`Minimum score: ${mnscore} for ${mnword} on ${mnday}`;

	const dump = Object.entries(ss)
				  .map(([d, s]) => `${d}: ${s} for ${soln_words[d]?.toUpperCase()}`)
				  .join('\n');

	return [summary, `${summary}\n\n${dump}`];
}

const prefix = "$wordle-stats";
const COMMANDS = {
	summary: prefix,
	dump: prefix + '-dump'
};

export const wordlestatsPredicate = andAsync(isInChat('Squad'), isPrefixed(prefix));
export const wordlestatsHandler = async state => {
	const {bot: {client}, event: msg} = state;

	const command = msg.body.trim().split(' ')[0];
	const chat = await msg.getChat();
	
	const msgs = await Promise.all(
		AVGPREFIXES.map(searchAll(client, chat.id._serialized, LIMIT))
	).then(rs => rs.flat())
	
	const ss = {};
	msgs
	 .map(m => m.body)
	 .map(s => AVGPREFIXES
				.filter(p => s.startsWith(p))
				.map(p => [p, s.slice(p.length)])[0])
	 .map(([p, s]) => APS[p].parse(s))
	 .forEach(([d, s]) => !(d in ss) && (ss[d] = s));

	const [sum, full] = analyse(ss);
	
	msg.reply({
		[COMMANDS.summary]: sum,
		[COMMANDS.dump]: full
	}[command] ?? `unrecognized command`);
}

export const wordlestatsHelp = {
	name: "Wordle Stats",
	syntax: `${COMMANDS.summary}\n${COMMANDS.dump}`,
	description: "Stats about the groups performance",
	showPredicate: isInChat("Squad")
}

export const wordlestatsBot = {
    predicate: wordlestatsPredicate,
    handler: wordlestatsHandler,
    help: wordlestatsHelp,
}