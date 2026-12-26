import { useEffect, useState } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DeviceItem } from '../components/DeviceItem';
import { Icon } from '../components/Icon';
import { Spinner } from '../components/Spinner';
import { TvItem } from '../components/TvItem';
import { useAutoRefresh } from '../hooks/useAutoRefresh';
import { useDeviceStore } from '../stores/device.store';
import { useTvStore } from '../stores/tv.store';
import '../styles/glass.css';
import '../styles/devices.css';

export function Devices({ onLogout, onAdd }: { onLogout: () => void; onAdd: () => void }) {
    const { devices, loading, load, loadPower, power, select, remove } = useDeviceStore();
    const [leaving, setLeaving] = useState(false);

    useEffect(() => {
        load();
    }, [load]);
    useAutoRefresh(loadPower);

    const { tvs, discover, select: selectTv, remove: removeTv } = useTvStore();
    const [removing, setRemoving] = useState<{ name: string; remove: () => Promise<void> }>();
    useEffect(() => {
        discover();
    }, [discover]);

    return (
        <main className="screen devices">
            <header>
                <h1>Aparelhos</h1>
                <div className="actions">
                    <Button variant="round" aria-label="Adicionar aparelho" title="Adicionar aparelho" onClick={onAdd}>
                        <Icon name="add" />
                    </Button>
                    <Button variant="round" aria-label="Sair" title="Sair" onClick={() => setLeaving(true)}>
                        <Icon name="signOut" />
                    </Button>
                </div>
            </header>

            {loading && <Spinner label="Buscando aparelhos" />}
            {!loading && devices.length === 0 && tvs.length === 0 && (
                <Card className="notice">
                    <p>Nenhum aparelho na lista. Toque em + para adicionar</p>
                </Card>
            )}
            {!loading && (
                <ul>
                    {devices.map((device) => (
                        <DeviceItem
                            key={device.id}
                            device={device}
                            on={power[device.id]}
                            onSelect={select}
                            onRemove={() => setRemoving({ name: device.name, remove: () => remove(device.id) })}
                        />
                    ))}
                    {tvs.map((tv) => (
                        <TvItem
                            key={tv.id}
                            tv={tv}
                            onSelect={selectTv}
                            onRemove={() => setRemoving({ name: tv.name, remove: () => removeTv(tv.id) })}
                        />
                    ))}
                </ul>
            )}

            {removing && (
                <ConfirmDialog
                    title="Deseja remover o aparelho da lista?"
                    message={removing.name}
                    confirmLabel="Remover"
                    onConfirm={() => {
                        setRemoving(undefined);
                        removing.remove();
                    }}
                    onCancel={() => setRemoving(undefined)}
                />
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
