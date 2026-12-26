import { useEffect } from 'react';
import { Button } from '../components/Button';
import { DeviceItem } from '../components/DeviceItem';
import { ErrorMessage } from '../components/ErrorMessage';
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
                    <ErrorMessage>{error}</ErrorMessage>
                    <Button onClick={load}>
                        Tentar de novo
                    </Button>
                    <Button onClick={onLogout}>
                        Entrar de novo
                    </Button>
                </>
            )}
            {!loading && !error && devices.length === 0 && <p>Nenhum ar-condicionado na conta</p>}
            {!loading && !error && (
                <ul>
                    {devices.map((device) => (
                        <DeviceItem key={device.id} device={device} onSelect={select} />
                    ))}
                </ul>
            )}
            {!loading && !error && (
                <Button onClick={onLogout}>
                    Sair
                </Button>
            )}
        </main>
    );
}
