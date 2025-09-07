import { matches } from "../predicates.mjs";
import wwebjs from "whatsapp-web.js";
import fetch from 'node-fetch';
import TikTokScraper from "tiktok-scraper";

const get_video_id_url = async vmurl => await fetch(vmurl).then(r => r.url).then(u => u.slice(0, u.indexOf('?') > 0 ? u.indexOf('?') : undefined));

const get_download_url = async vmurl => await TikTokScraper.getVideoMeta(await get_video_id_url(vmurl)).then(r => r.collector[0].videoUrl);

async function send_vmurl(chat, vmurl, filename) {
    const d = await get_download_url(vmurl);
    const mm = await wwebjs.MessageMedia.fromUrl(d, {
        unsafeMime: true,
        filename
    });

    return chat.sendMessage(mm, {
        sendMediaAsDocument: true
    });
}

const vmre = /https:\/\/vm\.tiktok\.com\/(.*?)\/?/g;
const prefix = "$tiktok ";
export const tiktokPredicate = matches(vmre);
export const tiktokHandler = async state => {
    const {event: msg} = state;
    const chat = await msg.getChat();

    const text = msg.body.trim();
    const vmurls = [...text.matchAll(vmre)];

    console.log(vmurls);

    await Promise.all(vmurls.map(([u, n]) => send_vmurl(chat, u, n)));
}

export const tiktokHelp = {
	name: "TikTok Bot",
	syntax: `${prefix}URL`,
	description: `Downloads the tiktok video in the url and sends it`
}

export const tiktokBot = {
    predicate: tiktokPredicate,
    handler: tiktokHandler,
    help: tiktokHelp,
}