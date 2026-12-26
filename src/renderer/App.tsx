import { useEffect } from 'react';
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
                <p>Carregando…</p>
            </main>
        );
    }

    if (!connected) {
        return <Login onSuccess={() => setConnected(true)} />;
    }

    if (selected) {
        return <Control device={selected} onBack={() => select(null)} />;
    }

    return <Devices onLogout={logout} />;
}
