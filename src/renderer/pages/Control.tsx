import { useCallback, useEffect, useRef, useState } from 'react';
import { FAN_NAMES, GEAR_NAMES, MAX_TEMPERATURE, MIN_TEMPERATURE, MODE_NAMES, REFRESH_MS } from '../../shared/constants/ac';
import type { AcChanges } from '../../shared/interfaces/AcChanges';
import type { AcState } from '../../shared/interfaces/AcState';
import type { AcStateResult } from '../../shared/interfaces/AcStateResult';
import type { Device } from '../../shared/interfaces/Device';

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

    const temperature = state?.temperature;

    return (
        <main>
            <h1>{device.name}</h1>
            {error && <p role="alert">{error}</p>}
            {!state && busy && <p>Lendo o aparelho…</p>}
            {state && (
                <fieldset disabled={busy}>
                    <button type="button" aria-pressed={state.power} onClick={() => send({ power: !state.power })}>
                        {state.power ? 'Desligar' : 'Ligar'}
                    </button>

                    {temperature !== undefined && (
                        <div className="row">
                            <button
                                type="button"
                                aria-label="Diminuir temperatura"
                                disabled={temperature <= MIN_TEMPERATURE}
                                onClick={() => send({ temperature: temperature - 1 })}
                            >
                                −
                            </button>
                            <p className="temperature">{temperature}°</p>
                            <button
                                type="button"
                                aria-label="Aumentar temperatura"
                                disabled={temperature >= MAX_TEMPERATURE}
                                onClick={() => send({ temperature: temperature + 1 })}
                            >
                                +
                            </button>
                        </div>
                    )}
                    {state.roomTemperature !== undefined && <p>Ambiente {state.roomTemperature}°</p>}

                    {state.mode !== undefined && (
                        <div className="row">
                            {MODE_NAMES.map((name, mode) => (
                                <button
                                    key={name}
                                    type="button"
                                    className="mode"
                                    aria-pressed={state.mode === mode}
                                    onClick={() => send({ mode })}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                    )}

                    {state.fan !== undefined && (
                        <label>
                            Ventilação
                            <select value={state.fan} onChange={(e) => send({ fan: Number(e.target.value) })}>
                                {(state.sevenGears ? GEAR_NAMES : FAN_NAMES).map((name, fan) => (
                                    <option key={name} value={fan}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                </fieldset>
            )}
            <button type="button" onClick={onBack}>
                Voltar
            </button>
            <button type="button" onClick={() => load()} disabled={busy}>
                Atualizar
            </button>
        </main>
    );
}
