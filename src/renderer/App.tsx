import { useEffect } from 'react';
import { Page } from './components/Page';
import { Spinner } from './components/Spinner';
import { Control } from './pages/Control';
import { Devices } from './pages/Devices';
import { Login } from './pages/Login';
import { useAuthStore } from './stores/auth.store';
import { useDeviceStore } from './stores/device.store';

export function App() {
    const { connected, checking, setConnected, restore, logout } = useAuthStore();
    const { selected, select } = useDeviceStore();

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

    return (
        <Page key="devices" from="left">
            <Devices onLogout={logout} />
        </Page>
    );
}
