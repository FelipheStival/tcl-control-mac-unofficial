import { useEffect } from 'react';
import { Devices } from './pages/Devices';
import { Login } from './pages/Login';
import { useAuthStore } from './stores/auth.store';

export function App() {
    const { connected, checking, setConnected, restore, logout } = useAuthStore();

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

    return <Devices onLogout={logout} />;
}
