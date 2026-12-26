import { useCallback, useEffect, useState } from 'react';
import type { Device } from '../../shared/interfaces/Device';
import type { Tv } from '../../shared/interfaces/Tv';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DeviceItem } from '../components/DeviceItem';
import { ErrorMessage } from '../components/ErrorMessage';
import { Icon } from '../components/Icon';
import { Spinner } from '../components/Spinner';
import { TvItem } from '../components/TvItem';
import '../styles/glass.css';
import '../styles/devices.css';

export function AddDevice({ onBack }: { onBack: () => void }) {
    const [devices, setDevices] = useState<Device[]>([]);
    const [tvs, setTvs] = useState<Tv[]>([]);
    const [error, setError] = useState('');
    const [searching, setSearching] = useState(true);
    const [chosen, setChosen] = useState<{ name: string; add: () => Promise<void> }>();

    const search = useCallback(async () => {
        setSearching(true);
        setError('');
        // each one shows as soon as it answers: the network takes longer than the cloud
        await Promise.allSettled([
            window.ac.searchDevices().then((result) => {
                setDevices(result.devices);
                setError(result.error ?? '');
            }),
            window.tv.discover().then(setTvs),
        ]);
        setSearching(false);
    }, []);

    useEffect(() => {
        search();
    }, [search]);

    async function confirm() {
        try {
            await chosen!.add();
            onBack();
        } catch {
            setChosen(undefined);
            setError('Não foi possível adicionar o aparelho');
        }
    }

    return (
        <main className="screen devices">
            <header>
                <h1>Adicionar</h1>
                <Button variant="round" aria-label="Voltar" title="Voltar" onClick={onBack}>
                    <Icon name="back" />
                </Button>
            </header>

            <ErrorMessage>{error}</ErrorMessage>
            <ul>
                {devices.map((device) => (
                    <DeviceItem
                        key={device.id}
                        device={device}
                        onSelect={() => setChosen({ name: device.name, add: () => window.ac.addDevice(device) })}
                    />
                ))}
                {tvs.map((tv) => (
                    <TvItem key={tv.id} tv={tv} onSelect={() => setChosen({ name: tv.name, add: () => window.tv.add(tv) })} />
                ))}
            </ul>

            {searching && <Spinner label="Procurando aparelhos" />}
            {!searching && !error && devices.length === 0 && tvs.length === 0 && (
                <Card className="notice">
                    <p>Nenhum aparelho novo encontrado</p>
                </Card>
            )}
            {!searching && (
                <Button className="again" onClick={search}>
                    Buscar de novo
                </Button>
            )}

            {chosen && (
                <ConfirmDialog
                    title="Deseja adicionar o aparelho à lista?"
                    message={chosen.name}
                    confirmLabel="Adicionar"
                    onConfirm={confirm}
                    onCancel={() => setChosen(undefined)}
                />
            )}
        </main>
    );
}
