import { useCallback, useEffect, useState } from 'react';
import { FAN_NAMES, GEAR_NAMES, MODE_NAMES } from '../../shared/constants/ac';
import type { AcStateResult } from '../../shared/interfaces/AcStateResult';
import type { Device } from '../../shared/interfaces/Device';

export function Control({ device, onBack }: { device: Device; onBack: () => void }) {
    // undefined while reading
    const [result, setResult] = useState<AcStateResult>();

    const load = useCallback(async () => {
        setResult(undefined);
        setResult(
            await window.ac
                .readDevice(device.id)
                .catch(() => ({ ok: false, error: 'Não foi possível ler o aparelho' })),
        );
    }, [device.id]);

    useEffect(() => {
        load();
    }, [load]);

    const state = result?.state;

    return (
        <main>
            <h1>{device.name}</h1>
            {!result && <p>Lendo o aparelho…</p>}
            {result?.error && <p role="alert">{result.error}</p>}
            {state && (
                <>
                    <p>{state.power ? 'Ligado' : 'Desligado'}</p>
                    {state.temperature !== undefined && <p className="temperature">{state.temperature}°</p>}
                    {state.roomTemperature !== undefined && <p>Ambiente {state.roomTemperature}°</p>}
                    {state.mode !== undefined && <p>{MODE_NAMES[state.mode]}</p>}
                    {state.fan !== undefined && <p>Ventilação {(state.sevenGears ? GEAR_NAMES : FAN_NAMES)[state.fan]}</p>}
                </>
            )}
            <button type="button" onClick={onBack}>
                Voltar
            </button>
            <button type="button" onClick={load} disabled={!result}>
                Atualizar
            </button>
        </main>
    );
}
