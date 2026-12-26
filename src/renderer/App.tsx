import { Login } from './pages/Login';
import { useAuthStore } from './stores/auth.store';

export function App() {
    const connected = useAuthStore((state) => state.connected);
    const setConnected = useAuthStore((state) => state.setConnected);

    if (!connected) {
        return <Login onSuccess={() => setConnected(true)} />;
    }

    return (
        <main>
            <h1>Conectado</h1>
            <p>A lista de aparelhos vem a seguir.</p>
        </main>
    );
}
