import { useEffect } from 'react';
import { useDeviceStore } from '../stores/device.store';

export function Devices({ onLogout }: { onLogout: () => void }) {
    const { devices, loading, error, load, select } = useDeviceStore();

    useEffect(() => {
        load();
    }, [load]);

    return (
        <main>
            <h1>Aparelhos</h1>
            {loading && <p>Buscando aparelhos…</p>}
            {!loading && error && (
                <>
                    <p role="alert">{error}</p>
                    <button type="button" onClick={load}>
                        Tentar de novo
                    </button>
                    <button type="button" onClick={onLogout}>
                        Entrar de novo
                    </button>
                </>
            )}
            {!loading && !error && devices.length === 0 && <p>Nenhum ar-condicionado na conta</p>}
            {!loading && !error && (
                <ul>
                    {devices.map((device) => (
                        <li key={device.id}>
                            <button type="button" className="device" onClick={() => select(device)}>
                                <strong>{device.name}</strong>
                                <small>{device.type}</small>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {!loading && !error && (
                <button type="button" onClick={onLogout}>
                    Sair
                </button>
            )}
        </main>
    );
}
