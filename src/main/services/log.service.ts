import { appendFileSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { format } from 'node:util';
import emitter from 'log/lib/emitter.js';
import { LOG_FILE, LOG_MAX_BYTES, LOG_OLD_FILE } from '../../shared/constants/log';

// e-mails, JWTs and any long key-like run
const SECRETS = /[\w.+-]+@[\w-]+(\.[\w-]+)+|eyJ[\w-]+(\.[\w-]+)*|[A-Za-z0-9+/_=-]{32,}/g;

/** Hides what matched SECRETS, except file paths, which are needed to understand an error. */
function hide(found: string): string {
    if (found.includes('@') || found.startsWith('eyJ') || !found.includes('/')) return '[oculto]';
    if (found.startsWith('/') && found.indexOf('/', 1) > 0) return found;
    // a piece of a path with spaces; keys mix cases and digits, folder names rarely do
    return /\d/.test(found) && /[A-Z]/.test(found) && /[a-z]/.test(found) ? '[oculto]' : found;
}

/**
 * Writes to a file what the app logs with the `log` package, without secrets.
 */
export class LogService {
    /**
     * @param folder where the files go
     * @param maxBytes size at which the file is set aside and a new one started
     */
    constructor(
        private readonly folder: string,
        private readonly maxBytes = LOG_MAX_BYTES,
    ) {}

    /**
     * @param error whatever was caught
     * @returns what happened, for the log: name or code, message and cause
     */
    static describe(error: unknown): string {
        if (!(error instanceof Error)) return error ? String(error) : 'no detail';
        // the message of a JSON error quotes the text, which may be a decrypted file
        if (error instanceof SyntaxError) return error.name;
        const cause = error.cause instanceof Error ? ` (${LogService.describe(error.cause)})` : '';
        return `${(error as NodeJS.ErrnoException).code ?? error.name}: ${error.message}${cause}`;
    }

    /**
     * Starts writing every message from "info" up.
     *
     * @returns a function that stops writing
     */
    start(): () => void {
        const listener = ({ logger, messageTokens }: { logger: { level: string; namespace?: string }; messageTokens: unknown[] }) => {
            if (logger.level === 'debug') return;
            const subject = logger.namespace ? `${logger.namespace}: ` : '';
            const message = format(...messageTokens)
                .replaceAll(homedir(), '~')
                .replace(SECRETS, hide);
            this.write(`${new Date().toISOString()} ${logger.level} ${subject}${message}\n`);
        };
        emitter.on('log', listener);
        return () => emitter.off('log', listener);
    }

    /**
     * @param line text to add to the file; a failure here is ignored, logging must not stop the app
     */
    private write(line: string): void {
        const file = join(this.folder, LOG_FILE);
        try {
            mkdirSync(this.folder, { recursive: true });
            if ((statSync(file, { throwIfNoEntry: false })?.size ?? 0) >= this.maxBytes) {
                renameSync(file, join(this.folder, LOG_OLD_FILE));
            }
            appendFileSync(file, line);
        } catch {
            // nowhere left to report it
        }
    }
}
