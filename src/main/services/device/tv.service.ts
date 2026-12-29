import { createAndroidRemote } from '@kud/androidtv-remote';
import { Bonjour } from 'bonjour-service';
import log from 'log';
import { TV_APPS, TV_CLIENT_NAME, TV_DISCOVERY_MS, TV_QUERY_MS, TV_SERVICE_TYPE, TV_TIMEOUT_MS } from '../../../shared/constants/tv';
import type { Tv } from '../../../shared/interfaces/Tv';
import type { TvCertificate } from '../../../shared/interfaces/TvCertificate';
import type { TvApp } from '../../../shared/enums/TvApp';
import type { TvKey } from '../../../shared/enums/TvKey';
import { LogService } from '../log.service';
import type { StorageService } from '../storage.service';

// the only parts of the libraries used here, so tests can fake them
interface Remote {
    on(event: 'secret' | 'ready' | 'unpaired' | 'error' | 'powered' | 'text_field', listener: (value?: unknown) => void): unknown;
    start(): Promise<boolean>;
    sendCode(code: string): boolean;
    sendKey(keyCode: number): void;
    sendAppLink(link: string): void;
    sendText(text: string): void;
    getCertificate(): TvCertificate;
    stop(): void;
}
type CreateRemote = (host: string, options: { cert?: TvCertificate; service_name: string; model: string }) => Remote;
interface Finder {
    // the socket inside bonjour-service, only to hear about its failures
    server?: {
        mdns: {
            on(event: 'error' | 'warning', listener: (error: unknown) => void): unknown;
            query(name: string, type: 'PTR', done: (error?: unknown) => void): void;
        };
    };
    find(
        options: { type: string },
        onUp: (service: { name: string; addresses?: string[] }) => void,
    ): { stop(): void; update(): void };
    destroy(): void;
}
type Certificates = Record<string, TvCertificate>;

const UNREACHABLE = 'Não foi possível conectar à TV. Veja se ela está ligada e no mesmo Wi-Fi';

/**
 * Google TVs on the local network, controlled like the Google TV app does.
 */
export class TvService {
    private remote?: Remote;
    private powered?: boolean;
    private fieldSelected = false;
    private pairing?: { tv: Tv; remote: Remote; started: Promise<boolean>; ready: Promise<void> };

    /**
     * @param storage keeps the certificate of each paired TV
     * @param known keeps the TVs the user added
     * @param createRemote creates the connection; tests pass a fake one
     * @param createFinder searches the network; tests pass a fake one
     */
    constructor(
        private readonly storage: Pick<StorageService<Certificates>, 'load' | 'save'>,
        private readonly known: Pick<StorageService<Tv[]>, 'load' | 'save'>,
        private readonly createRemote: CreateRemote = createAndroidRemote,
        private readonly createFinder: () => Finder = () => new Bonjour({}, () => {}) as unknown as Finder,
    ) {}

    /**
     * @returns the TVs the user added, without searching
     */
    async savedTvs(): Promise<Tv[]> {
        return (await this.known.load()) ?? [];
    }

    /**
     * Puts a TV in the list.
     *
     * @param tv one of the discovered TVs
     */
    async addTv(tv: Tv): Promise<void> {
        const others = (await this.savedTvs()).filter(({ id }) => id !== tv.id);
        await this.known.save([...others, tv]);
    }

    /**
     * Takes a TV out of the list; the pairing is kept, so adding it again asks no code.
     *
     * @param tvId id of the TV
     */
    async removeTv(tvId: string): Promise<void> {
        await this.known.save((await this.savedTvs()).filter(({ id }) => id !== tvId));
    }

    /**
     * Searches the local network for a few seconds.
     *
     * @returns the TVs not added yet; the added ones only get their latest address
     */
    async discoverLocalTvs(): Promise<Tv[]> {
        const finder = this.createFinder();
        this.reportSearchErrors(finder);
        const found = new Map<string, Tv>();
        const browser = finder.find({ type: TV_SERVICE_TYPE }, ({ name, addresses }) => {
            const host = addresses?.find((address) => /^\d+(\.\d+){3}$/.test(address));
            if (host) found.set(name, { id: name, name, host });
        });
        const again = setInterval(() => browser.update(), TV_QUERY_MS);
        await new Promise((resolve) => setTimeout(resolve, TV_DISCOVERY_MS));
        clearInterval(again);
        browser.stop();
        finder.destroy();
        log.get('tv').info(`search: ${found.size} found`);

        const added = await this.savedTvs();
        if (added.some((tv) => found.has(tv.id))) {
            await this.known.save(added.map((tv) => found.get(tv.id) ?? tv)).catch(() => {});
        }
        return [...found.values()].filter((tv) => !added.some(({ id }) => id === tv.id));
    }

    /**
     * bonjour-service drops these errors, so a blocked network looked like "no TV".
     *
     * @param finder search about to start
     */
    private reportSearchErrors(finder: Finder): void {
        const mdns = finder.server?.mdns;
        if (!mdns) return;
        const report = (what: string) => (error: unknown) => {
            if (error) log.get('tv').error(`${what}: ${LogService.describe(error)}`);
        };
        // without a listener, an 'error' here would stop the app
        mdns.on('error', report('search socket'));
        mdns.on('warning', report('search socket'));
        // one extra query, only to learn whether the network lets it out
        mdns.query(`_${TV_SERVICE_TYPE}._tcp.local`, 'PTR', report('search could not be sent'));
    }

    /**
     * @param tv one of the discovered TVs
     * @returns whether this Mac already has its certificate
     */
    async isPaired(tv: Tv): Promise<boolean> {
        return (await this.storage.load())?.[tv.id] !== undefined;
    }

    /**
     * Connects to a paired TV, or starts pairing with a new one.
     *
     * @param tv one of the discovered TVs
     * @returns whether the TV is showing a code that must be typed
     * @throws Error if the TV does not answer
     */
    async open(tv: Tv): Promise<boolean> {
        if (await this.isPaired(tv)) {
            await this.connect(tv);
            return false;
        }
        await this.pair(tv);
        return true;
    }

    /**
     * Starts pairing: the TV shows a code, to be passed to confirmCode.
     *
     * @param tv one of the discovered TVs
     * @throws Error if the TV does not answer
     */
    async pair(tv: Tv): Promise<void> {
        this.disconnect();
        const { remote, ready } = this.createLink(tv);
        const codeShown = new Promise<void>((resolve) => remote.on('secret', () => resolve()));
        const started = remote.start().catch((error: unknown) => {
            log.get('tv').error(`pairing: ${LogService.describe(error)}`);
            return false;
        });
        this.pairing = { tv, remote, started, ready };

        // start only finishes first when it failed
        await this.answer(
            Promise.race([codeShown, started.then((ok) => (ok ? undefined : Promise.reject()))]),
        );
    }

    /**
     * Finishes pairing and leaves the TV connected.
     *
     * @param code the six characters shown on the TV
     * @throws Error if the code is wrong or pairing was not started
     */
    async confirmCode(code: string): Promise<void> {
        const typed = code.trim().toUpperCase();
        if (!/^[0-9A-F]{6}$/.test(typed)) {
            throw new Error('O código tem 6 letras e números');
        }
        if (!this.pairing) {
            throw new Error('Comece o pareamento de novo');
        }
        const { tv, remote, started, ready } = this.pairing;
        this.pairing = undefined;
        if (!remote.sendCode(typed)) {
            remote.stop();
            throw new Error('Código incorreto. Comece o pareamento de novo');
        }
        await this.answer(started.then((ok) => (ok ? ready : Promise.reject())), remote);
        await this.storage.save({ ...(await this.storage.load()), [tv.id]: remote.getCertificate() });
        this.use(tv, remote);
    }

    /**
     * Connects to a TV paired before.
     *
     * @param tv one of the discovered TVs
     * @throws Error if it was never paired or does not answer
     */
    async connect(tv: Tv): Promise<void> {
        const certificate = (await this.storage.load())?.[tv.id];
        if (!certificate) {
            throw new Error('Pareie a TV antes de conectar');
        }
        this.disconnect();
        const { remote, ready } = this.createLink(tv, certificate);
        await this.answer(
            remote.start().then((ok) => (ok ? ready : Promise.reject())),
            remote,
        );
        this.use(tv, remote);
    }

    /**
     * Presses a button of the remote.
     *
     * @param key which button
     * @throws Error if no TV is connected
     */
    sendKey(key: TvKey): void {
        if (!this.remote) {
            throw new Error('Conecte-se à TV primeiro');
        }
        this.remote.sendKey(key);
    }

    /**
     * Opens one of the apps of the shortcuts.
     *
     * @param app which one
     * @throws Error if no TV is connected or the app is not known
     */
    openApp(app: TvApp): void {
        if (!this.remote) {
            throw new Error('Conecte-se à TV primeiro');
        }
        // only links from the list reach the TV
        const link = TV_APPS[app]?.link;
        if (!link) {
            throw new Error('App desconhecido');
        }
        this.remote.sendAppLink(link);
    }

    /**
     * Types in the field selected on the TV.
     *
     * @param text what to type; nothing is sent if it is blank
     * @throws Error if no TV is connected
     */
    sendText(text: string): void {
        if (!this.remote) {
            throw new Error('Conecte-se à TV primeiro');
        }
        if (!text.trim()) return;
        this.remote.sendText(text.trim());
        // never what was typed
        log.get('tv').info(`text sent; the TV ${this.fieldSelected ? 'reported' : 'did not report'} a text field`);
    }

    /**
     * @returns whether the TV is on, or undefined while it has not said
     */
    isOn(): boolean | undefined {
        return this.powered;
    }

    /**
     * Closes the connection and gives up a pairing in progress.
     */
    disconnect(): void {
        this.remote?.stop();
        this.pairing?.remote.stop();
        this.remote = undefined;
        this.pairing = undefined;
        this.powered = undefined;
        this.fieldSelected = false;
    }

    /**
     * @param tv where to connect
     * @param cert certificate of a paired TV; without it the TV asks for a code
     * @returns the connection, not started, and a promise for when it accepts keys
     */
    private createLink(tv: Tv, cert?: TvCertificate): { remote: Remote; ready: Promise<void> } {
        const remote = this.createRemote(tv.host, { cert, service_name: TV_CLIENT_NAME, model: TV_CLIENT_NAME });
        // an 'error' event without a listener would stop the app
        remote.on('error', (error) => log.get('tv').error(`connection: ${LogService.describe(error)}`));
        // only for the log, to tell why a text did not show up
        remote.on('text_field', () => (this.fieldSelected = true));
        remote.on('powered', (on) => (this.powered = on === true));
        return { remote, ready: new Promise<void>((resolve) => remote.on('ready', () => resolve())) };
    }

    /**
     * @param tv the TV now connected
     * @param remote its connection
     */
    private use(tv: Tv, remote: Remote): void {
        this.remote = remote;
        remote.on('unpaired', async () => {
            if (this.remote === remote) this.disconnect();
            const certificates = { ...(await this.storage.load()) };
            delete certificates[tv.id];
            await this.storage.save(certificates);
        });
    }

    /**
     * Waits for the TV, giving up after a while.
     *
     * @param step what is expected from the TV
     * @param remote connection to close on failure; by default the one being paired
     * @throws Error with a message for the user
     */
    private async answer(step: Promise<unknown>, remote = this.pairing?.remote): Promise<void> {
        let timer: NodeJS.Timeout | undefined;
        const timeout = new Promise((_resolve, reject) => (timer = setTimeout(reject, TV_TIMEOUT_MS)));
        try {
            await Promise.race([step, timeout]);
        } catch (error) {
            // a timeout or a refusal comes without a value
            log.get('tv').error(`no answer: ${LogService.describe(error)}`);
            remote?.stop();
            throw new Error(UNREACHABLE);
        } finally {
            clearTimeout(timer);
        }
    }
}
