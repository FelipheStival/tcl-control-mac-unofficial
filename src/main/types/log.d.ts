// the `log` package ships no types; only what the app uses is declared
declare module 'log' {
    interface Logger {
        (...message: unknown[]): void;
        debug: Logger;
        info: Logger;
        notice: Logger;
        warn: Logger;
        error: Logger;
        get(namespace: string): Logger;
    }
    const log: Logger;
    export default log;
}

declare module 'log/lib/emitter.js' {
    interface LogEvent {
        logger: { level: string; namespace?: string };
        messageTokens: unknown[];
    }
    const emitter: {
        on(event: 'log', listener: (entry: LogEvent) => void): void;
        off(event: 'log', listener: (entry: LogEvent) => void): void;
    };
    export default emitter;
}
