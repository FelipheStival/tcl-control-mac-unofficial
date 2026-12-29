import { useCallback, useEffect, useRef, useState } from 'react';
import { AcMode } from '../../shared/enums/AcMode';
import type { AcChanges } from '../../shared/interfaces/AcChanges';
import type { AcState } from '../../shared/interfaces/AcState';
import type { AcStateResult } from '../../shared/interfaces/AcStateResult';
import type { Device } from '../../shared/interfaces/Device';
import { Button } from '../components/Button';
import { ConnectionError } from '../components/ConnectionError';
import { ErrorMessage } from '../components/ErrorMessage';
import { FanSelector } from '../components/FanSelector';
import { Icon } from '../components/Icon';
import { ModeSelector } from '../components/ModeSelector';
import { SessionExpired } from '../components/SessionExpired';
import { Spinner } from '../components/Spinner';
import { TemperatureControl } from '../components/TemperatureControl';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import '../styles/glass.css';
import '../styles/control.css';

export function Control({ device, onBack }: { device: Device; onBack: () => void }) {
    const [state, setState] = useState<AcState>();
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(true);
    const [expired, setExpired] = useState(false);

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
        const result: AcStateResult = await request().catch(() => ({ ok: false }));
        if (id !== latest.current) return;
        sending.current = false;
        if (result.state) setState(result.state);
        setExpired(result.expired === true);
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
    }, [load]);

    // picks up changes made with the remote control or the TCL app
    useAutoRefresh(
        useCallback(() => {
            if (!sending.current) load(true);
        }, [load]),
    );

    const power = state?.power ? 'Desligar' : 'Ligar';

    return (
        <main className={`screen control ${state?.mode === AcMode.Heat ? 'heating' : ''}`}>
            <section className="card">
                <header>
                    <h1>{device.name}</h1>
                    <div className="actions">
                        <Button variant="round" aria-label="Voltar" title="Voltar" onClick={onBack}>
                            <Icon name="back" />
                        </Button>
                        {state && (
                            <Button
                                variant="round"
                                aria-label={power}
                                title={power}
                                disabled={busy}
                                aria-pressed={state.power}
                                onClick={() => send({ power: !state.power })}
                            >
                                <Icon name="power" />
                            </Button>
                        )}
                    </div>
                </header>

                {expired ? (
                    <SessionExpired />
                ) : (
                    <>
                        {/* with nothing read yet there is only the warning; later errors stay above the controls */}
                        {state ? (
                            <ErrorMessage>{error}</ErrorMessage>
                        ) : (
                            error && !busy && <ConnectionError message={error} onRetry={() => load()} />
                        )}
                        {!state && busy && <Spinner label="Lendo o aparelho" />}

                        {state?.temperature !== undefined && (
                            <TemperatureControl
                                temperature={state.temperature}
                                roomTemperature={state.roomTemperature}
                                mode={state.mode}
                                fan={state.fan}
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
                    </>
                )}
            </section>
        </main>
    );
}
