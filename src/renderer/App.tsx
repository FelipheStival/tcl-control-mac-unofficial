import { useEffect, useState } from 'react';
import { Page } from './components/Page';
import { Spinner } from './components/Spinner';
import { AddDevice } from './pages/AddDevice';
import { Control } from './pages/Control';
import { Devices } from './pages/Devices';
import { Login } from './pages/Login';
import { TvRemote } from './pages/TvRemote';
import { useAuthStore } from './stores/auth.store';
import { useDeviceStore } from './stores/device.store';
import { useTvStore } from './stores/tv.store';

export function App() {
    const { connected, checking, setConnected, restore, logout } = useAuthStore();
    const { selected, select } = useDeviceStore();

    const { selected: tv, select: selectTv } = useTvStore();

    const [adding, setAdding] = useState(false);

    useEffect(() => {
        restore();
    }, [restore]);

    // avoids showing the login for an instant when there is a saved session
    if (checking) {
        return (
            <main>
                <Spinner label="Carregando" />
            </main>
        );
    }

    if (!connected) {
        return (
            <Page key="login">
                <Login onSuccess={() => setConnected(true)} />
            </Page>
        );
    }

    if (selected) {
        return (
            <Page key="control" from="right">
                <Control device={selected} onBack={() => select(null)} />
            </Page>
        );
    }

    if (tv) {
        return (
            <Page key="tv" from="right">
                <TvRemote tv={tv} onBack={() => selectTv(null)} />
            </Page>
        );
    }

    if (adding) {
        return (
            <Page key="add" from="right">
                <AddDevice onBack={() => setAdding(false)} />
            </Page>
        );
    }

    return (
        <Page key="devices" from="left">
            <Devices onLogout={logout} onAdd={() => setAdding(true)} />
        </Page>
    );
}
