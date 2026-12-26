import { useCallback, useEffect, useRef, useState } from 'react';
import { FAN_NAMES, GEAR_NAMES, MAX_TEMPERATURE, MIN_TEMPERATURE, MODE_NAMES, REFRESH_MS } from '../../shared/constants/ac';
import type { AcChanges } from '../../shared/interfaces/AcChanges';
import type { AcState } from '../../shared/interfaces/AcState';
import type { AcStateResult } from '../../shared/interfaces/AcStateResult';
import type { Device } from '../../shared/interfaces/Device';
import { FanRow } from '../components/FanRow';
import { Icon, type IconName } from '../components/Icon';
import { Thermostat } from '../components/Thermostat';
import '../styles/control.css';

// same order as TCL's workMode
const MODE_ICONS: IconName[] = ['auto', 'cool', 'dry', 'wind', 'heat'];
const HEAT = 4;
// same order as FAN_NAMES and GEAR_NAMES
const FAN_ICONS: IconName[] = ['auto', 'mute', 'level1', 'level2', 'level3', 'level4', 'level5', 'turbo'];
const GEAR_ICONS: IconName[] = ['auto', 'level1', 'level2', 'level3', 'level4', 'level5', 'level6', 'turbo'];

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

    const names = state?.sevenGears ? GEAR_NAMES : FAN_NAMES;
    const icons = state?.sevenGears ? GEAR_ICONS : FAN_ICONS;

    return (
        <main className={`control ${state?.mode === HEAT ? 'heating' : ''}`}>
            <section className="card">
                <header>
                    <span className={state?.power ? 'status on' : 'status'} />
                    <h1>{device.name}</h1>
                    {state && (
                        <button
                            type="button"
                            className="pill primary"
                            disabled={busy}
                            aria-pressed={state.power}
                            onClick={() => send({ power: !state.power })}
                        >
                            <Icon name="power" />
                            {state.power ? 'Desligar' : 'Ligar'}
                        </button>
                    )}
                </header>

                {error && <p role="alert">{error}</p>}
                {!state && busy && <p className="hint">Lendo o aparelho…</p>}

                {state && temperature !== undefined && (
                    <div className="thermostat">
                        <div className="row">
                            <button
                                type="button"
                                className="round"
                                aria-label="Diminuir temperatura"
                                disabled={busy || temperature <= MIN_TEMPERATURE}
                                onClick={() => send({ temperature: temperature - 1 })}
                            >
                                −
                            </button>
                            <Thermostat
                                value={temperature}
                                active={state.power === true}
                                disabled={busy}
                                onChange={(temperature) => send({ temperature })}
                            />
                            <button
                                type="button"
                                className="round"
                                aria-label="Aumentar temperatura"
                                disabled={busy || temperature >= MAX_TEMPERATURE}
                                onClick={() => send({ temperature: temperature + 1 })}
                            >
                                +
                            </button>
                        </div>
                        {state.roomTemperature !== undefined && (
                            <p className="room">
                                <Icon name="thermometer" />
                                <span>Ambiente {state.roomTemperature}°</span>
                            </p>
                        )}
                    </div>
                )}

                {state?.mode !== undefined && (
                    <div className="section">
                        <p>Modo</p>
                        <div className="glass options" role="group" aria-label="Modo">
                            {MODE_NAMES.map((name, mode) => (
                                <button
                                    key={name}
                                    type="button"
                                    disabled={busy}
                                    aria-pressed={state.mode === mode}
                                    onClick={() => send({ mode })}
                                >
                                    <Icon name={MODE_ICONS[mode]!} />
                                    {name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {state?.fan !== undefined && (
                    <div className="section">
                        <p>Ventilação</p>
                        <div className="glass options" role="group" aria-label="Ventilação">
                            <FanRow selected={state.fan}>
                                {names.map((name, fan) => (
                                    <button
                                        key={name}
                                        type="button"
                                        disabled={busy}
                                        aria-pressed={state.fan === fan}
                                        onClick={() => send({ fan })}
                                    >
                                        <Icon name={icons[fan]!} />
                                        {name}
                                    </button>
                                ))}
                            </FanRow>
                        </div>
                    </div>
                )}

                <footer>
                    <button type="button" className="pill" onClick={onBack}>
                        Voltar
                    </button>
                    <button type="button" className="pill primary" onClick={() => load()} disabled={busy}>
                        Atualizar
                    </button>
                </footer>
            </section>
        </main>
    );
}
