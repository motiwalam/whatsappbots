import { isPrefixed } from "../predicates.mjs";
import { createReadStream } from "fs";
import byline from "byline";

class TrieNode {
    constructor() {
        this.children = {}
        this.full_word = false
    }

    static async make(path) {
        const root = new TrieNode;
        const file = byline.createStream(createReadStream(path));
        for await (const word of file.iterator()) {
            let curr = root;
            for (const c of word.toString()) {
                if (!curr.children.hasOwnProperty(c)) curr.children[c] = new TrieNode;
                curr = curr.children[c];
            }

            curr.full_word = true;
        }

        return root;
    }
}

class Move {
    constructor(xoff, yoff, name) {
        this.xoff = xoff;
        this.yoff = yoff;
        this.name = name;
    }

    move(x, y) {
        return [x + this.xoff, y + this.yoff];
    }
}

class Solver {
    constructor(board, trie, moves, options) {
        this.board = board;
        this.trie = trie;
        [this.rows, this.cols] = [board.length, Math.max(...board.map(e => e.length))];
        this.moves = moves;

        this.ans = [];
        this.visited = Array.from({length: this.rows}, () => Array(this.cols).fill(false));
        this.options = {
            sort: true,
            minlength: 3,
            unique: true,
            blocked: '@',
            ...options
        };
    }

    valid(row, col) {
        return row >= 0 && row < this.rows && col >= 0 && col < this.board[row].length && this.board[row][col] !== this.options.blocked;
    }

    _search(row, col, curword, curpath, node) {
        if (!this.valid(row, col)) return;
        if (this.visited[row][col]) return;

        const letter = this.board[row][col];
        if (!node.children.hasOwnProperty(letter)) return;

        curword += letter;
        this.visited[row][col] = true;

        if (curword.length >= this.options.minlength && node.children[letter].full_word) {
            if (!(this.options.unique && this.ans.map(([w]) => w).includes(curword))) {
                this.ans.push([curword, curpath]);
            }
        }

        for (const move of this.moves) {
            const [tx, ty] = move.move(row, col);
            this._search(tx, ty, curword, curpath.concat(move.name), node.children[letter]);
        }

        this.visited[row][col] = false;
    }

    search() {
        for (let i = 0; i < this.rows; i++) {
            for (let j = 0; j < this.cols; j++) {
                this._search(i, j, "", [`(${i}, ${j})`], this.trie);
            }
        }
        
        if (this.options.sort) {
            if (typeof this.options.sort === 'function') this.ans.sort(this.options.sort);
            else this.ans.sort(([a], [b]) => b.length - a.length);
        }

        return this.ans;
    }
}

function get_moves(r = 1) {
    const name = (i, j) => {
        const xd = i < 0 ? "U" : "D";
        const vd = j < 0 ? "L" : "R";

        const x = Array(Math.abs(i)).fill(xd).join("");
        const y = Array(Math.abs(j)).fill(vd).join("");
        
        return y + x;
    }

    const out = [];
    for (let i = -r; i <= r; i++) {
        for (let j = -r; j <= r; j++) {
            if (i == 0 && j == 0) continue;

            out.push(new Move(i, j, name(i, j)));
        }
    }

    return out;
}

const TRIE = await TrieNode.make("./data/dictionary.txt")
const MOVES = get_moves(1);

const prefix = "$wordhunt";
export const wordhuntPredicate = isPrefixed(prefix);
export const wordhuntHandler = async state => {
    const {event: msg} = state;

    const chat = await msg.getChat();

    const [cmd, ...board] = msg.body.split('\n').filter(Boolean);
    const args = cmd.split(" ");
    const minlength = parseInt(args[1]) || 3;
    const unique = args[2]?.toLowerCase() !== 'false';
    const s = new Solver(board, TRIE, MOVES, {minlength, unique});
    const r = s.search(true);

    await chat.sendMessage(`${r.length} words found`);
    await chat.sendMessage(
        r.map(([w, p]) => `${w.toUpperCase()}: ${p.join(', ')}`)
         .join('\n')
    );
}

export const wordhuntHelp = {
    name: "Wordhunt Solver",
    syntax: `${prefix} [<MINLENGTH>] [<UNIQUE>] \n<ROW>\n<ROW>\n<ROW>\n<ROW>\n...`,
    description: `<MINLENGTH> is an optional argument that can restrict the length of valid words. The default value is 3.\n\n` +
                 `<UNIQUE> is an optional argument that ignores alternative ways of creating words. It can be either "true" or "false". The default is true.\n\n` +
                 `example input: \nonoh\nabet\nsdtd\nasbl\n\nIt is not required that the board be a square`
}

export const wordhuntBot = {
    predicate: wordhuntPredicate,
    handler: wordhuntHandler,
    help: wordhuntHelp
}