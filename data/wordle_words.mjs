import puppeteer from "puppeteer";

const wordle = 'https://www.nytimes.com/games/wordle/index.html';

const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.goto(wordle);

export const [guesses, solns] = await page.evaluate(() => {    
    
    const arrs = [];
    const old = Array.prototype.includes;
    
    Array.prototype.includes = function (...args) {
        arrs.push(this);
        return old.bind(this)(...args);
    }

    const g = document.getElementsByTagName('game-app')[0];
    g.boardState[g.rowIndex] = 'asdfg';
    g.tileIndex = 5;

    g.evaluateRow();

    return arrs;
})

await browser.close();