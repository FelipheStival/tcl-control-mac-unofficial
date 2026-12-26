import { Devices } from './pages/Devices';
import { Login } from './pages/Login';
import { useAuthStore } from './stores/auth.store';

export function App() {
    const connected = useAuthStore((state) => state.connected);
    const setConnected = useAuthStore((state) => state.setConnected);

    if (!connected) {
        return <Login onSuccess={() => setConnected(true)} />;
    }

    return <Devices onLogin={() => setConnected(false)} />;
}
