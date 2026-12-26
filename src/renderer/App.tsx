import { useState } from 'react';
import { Login } from './pages/Login';

export function App() {
    const [connected, setConnected] = useState(false);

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
