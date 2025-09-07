import { isPrefixed } from "../predicates.mjs"
import { cwd } from "process"
import { execFile } from "child_process"
import { readFile } from "fs";
import { promisify } from "util"

const execFileAsync = promisify(execFile);

const ALIASES = JSON.parse(await promisify(readFile)(cwd() + '/data/aliases.json'));

const COLORS = Object.keys(ALIASES.colors);
const EFFECTS = Object.keys(ALIASES.effects);

const basefolder = '/bots/twinkly'
const controllerpath = cwd() + `${basefolder}/controller.py`;
const statuspath = cwd() + `${basefolder}/status.py`

const prefix = "$twinkly-";

const COMMANDS = {
    SET: prefix + 'set',
    STATUS: prefix + 'status',
    LOOKUP: prefix + 'lookup',
    LIST: prefix + 'list'
}

function format_color_mode(status) {
    const {brightness, saturation, color_config} = status;
    const {red, green, blue} = color_config;
    return `Mode: color\nRGB:(${red}, ${green}, ${blue})\nBrightness: ${brightness}\nSaturation: ${saturation}`;
}

function format_movie_mode(status) {
    const {brightness, saturation, name} = status;

    return `Mode: effect\nName: ${name}\nBrightness: ${brightness}\nSaturation: ${saturation}`;

}

function format_color_to_rgb(color) {
    const [r, g, b] = ALIASES.colors[color];
    const [hr, hg, hb] = [r, g, b].map(n => n.toString(16).padStart(2, '0'));
    const out = `${color}:\n\tRGB: (${r}, ${g}, ${b})\n\tHEX: #${hr}${hg}${hb}`;
    return out;
}

export const twinklyPredicate = isPrefixed(prefix)
export const twinklyHandler = async state => {
    const {event: msg} = state;
    const text = msg.body.trim();

    const chat = await msg.getChat();

    switch (text.split(' ')[0]) {
        case COMMANDS.SET:
            const arg = text.slice(COMMANDS.SET.length + 1);
            const proc = execFile(controllerpath, [arg]);
            setTimeout(() => proc.kill('SIGKILL'), 30 * 1000) // kill process in 30 seconds
            break;

        case COMMANDS.STATUS:
            const {stdout} = await execFileAsync(statuspath);
            const status = JSON.parse(stdout);

            if (status?.mode == 'color') {
                await chat.sendMessage(format_color_mode(status))
            } else if (status?.mode == 'movie') {
                await chat.sendMessage(format_movie_mode(status))
            } else {
                await chat.sendMessage(`I don't understand this status, so here's the raw data`);
                await chat.sendMessage(JSON.stringify(status))
            }
            break;
        
        case COMMANDS.LOOKUP:
            const args = text.slice(COMMANDS.LOOKUP.length + 1).split(' ');
            for (const arg of args) {
                if (COLORS.includes(arg)) {
                    chat.sendMessage(format_color_to_rgb(arg))
                } else if (EFFECTS.includes(arg)) {
    
                } else {
                    chat.sendMessage(`${arg} is not a valid color or effect..`)
                }

            }
            break;
        
        case COMMANDS.LIST:
            await chat.sendMessage(["Available colors:", ...COLORS].join('\n'));
            await chat.sendMessage(["Available effects:", ...EFFECTS].join('\n'));
            break;
        
        default:
            chat.sendMessage(`command ${text} not recognized.`)
            break;
    }
}

export const twinklyHelp = {
    name: "Twinkly LEDs Bot",
    syntax: `${COMMANDS.SET} #<HEXCOLOR>\n` +
            `${COMMANDS.SET} $<R>,<G>,<B>\n` +
            `${COMMANDS.SET} S%<SATURATION>\n` +
            `${COMMANDS.SET} B%<BRIGHTNESS>\n` +
            `${COMMANDS.SET} <ALIAS>\n\n` +

            `${COMMANDS.LOOKUP} <ALIAS>\n` +

            `${COMMANDS.STATUS}\n` +
            
            `${COMMANDS.LIST}`,

    description: `This bot allows you to control the LEDS in my room.\nThere are ${Object.keys(COMMANDS).length} commands currently available.\n${COMMANDS.SET} allows you to set the color, effect, brightness, and saturation of the LEDs.\n${COMMANDS.STATUS} returns the current status of the LEDs.\n${COMMANDS.LIST} will list all available aliases for colors/effects.\n${COMMANDS.LOOKUP} allows you to look up the alias for a color/effect and get more information about it.`
}

export const twinklyBot = {
    predicate: twinklyPredicate,
    handler: twinklyHandler,
    help: twinklyHelp,
}   