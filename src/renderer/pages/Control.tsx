import { useCallback, useEffect, useRef, useState } from 'react';
import { REFRESH_MS } from '../../shared/constants/ac';
import type { AcChanges } from '../../shared/interfaces/AcChanges';
import type { AcState } from '../../shared/interfaces/AcState';
import type { AcStateResult } from '../../shared/interfaces/AcStateResult';
import type { Device } from '../../shared/interfaces/Device';
import { Button } from '../components/Button';
import { ErrorMessage } from '../components/ErrorMessage';
import { FanSelector } from '../components/FanSelector';
import { Icon } from '../components/Icon';
import { ModeSelector } from '../components/ModeSelector';
import { TemperatureControl } from '../components/TemperatureControl';
import '../styles/control.css';

const HEAT = 4;

export function Control({ device, onBack }: { device: Device; onBack: () => void }) {
    const [state, setState] = useState<AcState>();
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(true);

    // only the answer to the latest request is shown
    const latest = useRef(0);
    const sending = useRef(false);

    // quiet requests do not block the screen; a failed one keeps the last known state
    const run = useCallback(async (request: () => Promise<AcStateResult>, quiet = false) => {
        const id = ++latest.current;
        if (!quiet) {
            sending.current = true;
            setBusy(true);
            setError('');
        }
        const result = await request().catch(() => ({ ok: false, state: undefined, error: undefined }));
        if (id !== latest.current) return;
        sending.current = false;
        if (result.state) setState(result.state);
        setError(result.ok ? '' : (result.error ?? 'Não foi possível falar com o aparelho'));
        setBusy(false);
    }, []);

    const load = useCallback(
        (quiet = false) => run(() => window.ac.readDevice(device.id), quiet),
        [run, device.id],
    );
    const send = (changes: AcChanges) => run(() => window.ac.sendDevice(device.id, changes));

    useEffect(() => {
        load();

        // picks up changes made with the remote control or the TCL app
        const refresh = () => {
            if (document.visibilityState === 'visible' && !sending.current) load(true);
        };
        document.addEventListener('visibilitychange', refresh);
        const timer = setInterval(refresh, REFRESH_MS);
        return () => {
            document.removeEventListener('visibilitychange', refresh);
            clearInterval(timer);
        };
    }, [load]);

    const power = state?.power ? 'Desligar' : 'Ligar';

    return (
        <main className={`control ${state?.mode === HEAT ? 'heating' : ''}`}>
            <section className="card">
                <header>
                    {state && (
                        <Button
                            variant="round"
                            className="power"
                            aria-label={power}
                            title={power}
                            disabled={busy}
                            aria-pressed={state.power}
                            onClick={() => send({ power: !state.power })}
                        >
                            <Icon name="power" />
                        </Button>
                    )}
                </header>

                <ErrorMessage>{error}</ErrorMessage>
                {!state && busy && <p className="hint">Lendo o aparelho…</p>}

                {state?.temperature !== undefined && (
                    <TemperatureControl
                        temperature={state.temperature}
                        roomTemperature={state.roomTemperature}
                        active={state.power === true}
                        disabled={busy}
                        onChange={(temperature) => send({ temperature })}
                    />
                )}

                {state?.mode !== undefined && (
                    <ModeSelector mode={state.mode} disabled={busy} onChange={(mode) => send({ mode })} />
                )}

                {state?.fan !== undefined && (
                    <FanSelector
                        fan={state.fan}
                        sevenGears={state.sevenGears === true}
                        disabled={busy}
                        onChange={(fan) => send({ fan })}
                    />
                )}

                <footer>
                    <Button variant="pill" onClick={onBack}>
                        Voltar
                    </Button>
                    <Button variant="primary" onClick={() => load()} disabled={busy}>
                        Atualizar
                    </Button>
                </footer>
            </section>
        </main>
    );
}
