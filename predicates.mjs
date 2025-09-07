export const and = (...fs) => w => fs.every(f => f(w));
export const or = (...fs) => w => fs.some(f => f(w));

export const andAsync = (...fs) => async w => (await Promise.all(fs.map(f => f(w)))).every(e => e);
export const orAsync = (...fs) => async w => (await Promise.all(fs.map(f => f(w)))).some(e => e);

export const isEvent = ename => ({name}) => name === ename;

export const isMessageEvent = ({name, bot}) => bot.includeSelf ? ['message', 'message_create'].includes(name) : name === 'message';

export const isPrefixed = p => andAsync(isMessageEvent, ({event: msg}) => msg.body.startsWith(p));

export const contains = q => andAsync(isMessageEvent, ({event: msg}) => msg.body.includes(q));

export const matches = re => andAsync(isMessageEvent, ({event: msg}) => re.test(msg.body));

export const isInChat = name => andAsync(isMessageEvent, async ({event: msg}) => (await msg.getChat()).name === name);
