import { useState, type FormEvent } from 'react';
import { Button } from '../components/Button';
import { ErrorMessage } from '../components/ErrorMessage';

export function Login({ onSuccess }: { onSuccess: () => void }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function submit(event: FormEvent) {
        event.preventDefault();
        if (loading) return;
        setLoading(true);
        setError('');

        const result = await window.ac
            .login({ email: email.trim(), password })
            .catch(() => ({ ok: false, error: undefined }));

        setLoading(false);
        if (result.ok) {
            setPassword('');
            onSuccess();
        } else {
            setError(result.error ?? 'Não foi possível entrar');
        }
    }

    return (
        <form onSubmit={submit} noValidate>
            <h1>Entrar na TCL Home</h1>
            <label>
                E-mail
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            </label>
            <label>
                Senha
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <ErrorMessage>{error}</ErrorMessage>
            <Button type="submit" disabled={loading}>
                {loading ? 'Entrando…' : 'Entrar'}
            </Button>
        </form>
    );
}
