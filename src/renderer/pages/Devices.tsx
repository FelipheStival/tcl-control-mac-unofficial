import { useEffect, useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DeviceItem } from '../components/DeviceItem';
import { ErrorMessage } from '../components/ErrorMessage';
import { Icon } from '../components/Icon';
import { Spinner } from '../components/Spinner';
import { TvItem } from '../components/TvItem';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { useDeviceStore } from '../stores/device.store';
import { useTvStore } from '../stores/tv.store';
import '../styles/glass.css';
import '../styles/devices.css';

export function Devices({ onLogout }: { onLogout: () => void }) {
    const { devices, loading, error, load, loadPower, power, select } = useDeviceStore();
    const ready = !loading && !error;
    const [leaving, setLeaving] = useState(false);

    useEffect(() => {
        load();
    }, [load]);
    useAutoRefresh(loadPower);

    const { tvs, discover, select: selectTv } = useTvStore();
    useEffect(() => {
        discover();
    }, [discover]);

    return (
        <main className="screen devices">
            <header>
                <h1>Aparelhos</h1>
                {ready && (
                    <Button variant="round" aria-label="Sair" title="Sair" onClick={() => setLeaving(true)}>
                        <Icon name="signOut" />
                    </Button>
                )}
            </header>

            {loading && (
                <Spinner label="Buscando aparelhos" />
            )}
            {!loading && error && (
                <Card className="notice">
                    <ErrorMessage>{error}</ErrorMessage>
                    <Button onClick={load}>Tentar de novo</Button>
                    <Button onClick={onLogout}>Entrar de novo</Button>
                </Card>
            )}
            {ready && devices.length === 0 && (
                <Card className="notice">
                    <p>Nenhum ar-condicionado na conta</p>
                </Card>
            )}
            {ready && (
                <ul>
                    {devices.map((device) => (
                        <DeviceItem key={device.id} device={device} on={power[device.id]} onSelect={select} />
                    ))}
                    {tvs.map((tv) => (
                        <TvItem key={tv.id} tv={tv} onSelect={selectTv} />
                    ))}
                </ul>
            )}

            {leaving && (
                <ConfirmDialog
                    title="Sair da conta?"
                    message="Você terá que entrar de novo com e-mail e senha."
                    confirmLabel="Sair"
                    onConfirm={onLogout}
                    onCancel={() => setLeaving(false)}
                />
            )}
        </main>
    );
}
