// @ts-expect-error: node-forge, which the library uses, comes without types
import forge from 'node-forge';
import protobuf from 'protobufjs';
import { join } from 'node:path';
import { createServer, type Server, type TLSSocket } from 'node:tls';
import { createAndroidRemote } from '@kud/androidtv-remote';
import { afterEach, expect, test, vi } from 'vitest';

// the library's own description of the messages; the fake TV speaks it over TLS
const folder = 'node_modules/@kud/androidtv-remote/dist';
const Message = protobuf.loadSync(join(folder, 'remotemessage.proto')).lookupType('remote.RemoteMessage');

function certificate() {
    const keys = forge.pki.rsa.generateKeyPair(2048);
    const cert = forge.pki.createCertificate();
    cert.publicKey = keys.publicKey;
    cert.validity.notBefore = new Date(Date.now() - 1000);
    cert.validity.notAfter = new Date(Date.now() + 60_000);
    cert.sign(keys.privateKey, forge.md.sha256.create());
    return { key: forge.pki.privateKeyToPem(keys.privateKey), cert: forge.pki.certificateToPem(cert) };
}

let server: Server | undefined;
afterEach(() => void server?.close());

async function connect() {
    const pem = certificate();
    const received: any[] = [];
    let socket!: TLSSocket;
    server = createServer(pem, (client) => {
        socket = client;
        // the app's messages are short, each arrives whole
        client.on('data', (data) => received.push(Message.decodeDelimited(data as Buffer).toJSON()));
        client.on('error', () => {});
        send({ remoteConfigure: { code1: 622 } });
    });
    const send = (message: object) => socket.write(Message.encodeDelimited(Message.create(message)).finish());
    const port = await new Promise<number>((resolve) =>
        server!.listen(0, '127.0.0.1', () => resolve((server!.address() as { port: number }).port)),
    );
    const remote = createAndroidRemote('127.0.0.1', { cert: pem, remote_port: port });
    remote.on('error', () => {});
    const ready = new Promise<void>((resolve) => remote.on('ready', () => resolve()));
    await remote.start();
    await ready;

    async function typed(text: string) {
        // lets what the TV just said arrive
        await new Promise((resolve) => setTimeout(resolve, 100));
        received.length = 0;
        remote.sendText(text);
        await vi.waitFor(() => expect(received.some((m) => m.remoteImeBatchEdit)).toBe(true));
        return received.find((m) => m.remoteImeBatchEdit).remoteImeBatchEdit;
    }

    const together = (...messages: object[]) =>
        socket.write(Buffer.concat(messages.map((message) => Message.encodeDelimited(Message.create(message)).finish())));

    return { send, together, typed, stop: () => remote.stop() };
}

test('digita com os contadores do campo selecionado na TV, senão ela ignora o texto', async () => {
    const tv = await connect();
    tv.send({ remoteImeKeyInject: { appInfo: { counter: 4, appPackage: 'youtube' }, textFieldStatus: { counterField: 161 } } });
    // TVs also send this one, with values they do not accept back
    tv.send({ remoteImeBatchEdit: { imeCounter: 1, fieldCounter: 1 } });

    await expect(tv.typed('dark')).resolves.toMatchObject({ imeCounter: 4, fieldCounter: 161 });

    // the field changes after each edit
    tv.send({ remoteImeShowRequest: { remoteTextFieldStatus: { counterField: 162 } } });

    await expect(tv.typed('dark')).resolves.toMatchObject({ imeCounter: 4, fieldCounter: 162 });
    tv.stop();
});

test('sem os contadores do campo, usa os da edição', async () => {
    const tv = await connect();
    tv.send({ remoteImeBatchEdit: { imeCounter: 2, fieldCounter: 3 } });

    await expect(tv.typed('oi')).resolves.toMatchObject({ imeCounter: 2, fieldCounter: 3 });
    tv.stop();
});

// a real TV sends the hint and what is in the field, so the message passes 127 bytes
const longField = {
    remoteImeKeyInject: {
        appInfo: { counter: 7, appPackage: 'com.google.android.youtube.tv' },
        textFieldStatus: { counterField: 90, value: 'x'.repeat(200), label: 'Pesquisar no YouTube' },
    },
};

test('lê mensagens grandes e várias de uma vez, como a TV manda', async () => {
    const tv = await connect();

    tv.send(longField);
    await expect(tv.typed('dark')).resolves.toMatchObject({ imeCounter: 7, fieldCounter: 90 });

    tv.together(
        { remoteImeShowRequest: { remoteTextFieldStatus: { counterField: 91 } } },
        { remoteImeBatchEdit: { imeCounter: 1, fieldCounter: 1 } },
    );
    await expect(tv.typed('dark')).resolves.toMatchObject({ imeCounter: 7, fieldCounter: 91 });
    tv.stop();
});
