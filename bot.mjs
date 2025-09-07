export class Bot {
    client;
    handlers;
    events;

    constructor(client, events) {
        this.client = client;
        this.handlers = [];
        this.events = events ?? ['message_create'];

        for (const e of this.events) {
            this.listen(e);
        }
    }

    get includeSelf() { return this.events.includes('message_create') }

    dispatchIf(pr, ha, he) {
        const name = he.name ?? `Bot ${this.events.length + 1}`;
        const syntax = he.syntax ?? `N/A`;
        const description = he.description ?? `N/A`;
        const showPredicate = he.showPredicate ?? (() => true);
        const help = {name, syntax, description, showPredicate};
        
        this.handlers.push([pr, ha, help]);
    }

    createHandler(ename) {
        return async event => {
            const state = this.getState(ename, event);
            for (const [p, h, {name}] of this.handlers) {
                try {
                    if (await p(state)) {
                        // console.log('predicate fired for', name);
                        await h(state);
                    }
                } catch (err) {
                    console.log(`Error with ${name}: ${err}`);
                }
            }
        }
    }

    getState(name, event) {
        return {
            bot: this,
            name, event
        }
    }

    listen(e) { this.client.on(e, this.createHandler(e)) }

    initialize() { this.client.initialize() }
}