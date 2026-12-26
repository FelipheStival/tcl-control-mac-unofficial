import { useState, type FormEvent } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ErrorMessage } from '../components/ErrorMessage';
import { Icon } from '../components/Icon';
import { PasswordField } from '../components/PasswordField';
import { TextField } from '../components/TextField';
import '../styles/glass.css';
import '../styles/login.css';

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
        <main className="screen login">
            <div className="content">
                <div className="brand">
                    <Icon name="user" />
                </div>
                <h1>Entrar na TCL Home</h1>
                <p className="subtitle">Use a mesma conta do aplicativo</p>

                <form onSubmit={submit} noValidate>
                    <Card className="fields">
                        <TextField icon="mail" label="E-mail" type="email" value={email} onChange={setEmail} autoFocus />
                        <PasswordField label="Senha" value={password} onChange={setPassword} />
                    </Card>

                    <ErrorMessage>{error}</ErrorMessage>

                    <Button type="submit" className="enter" disabled={loading}>
                        {loading && <Icon name="loading" />}
                        {loading ? 'Entrando…' : 'Entrar'}
                    </Button>
                </form>
            </div>

            <footer className="note">App não oficial, sem vínculo com a TCL. Sua senha não é guardada.</footer>
        </main>
    );
}
