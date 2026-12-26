import { useState, type FormEvent } from 'react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ErrorMessage } from '../components/ErrorMessage';
import { Icon } from '../components/Icon';
import '../styles/glass.css';
import '../styles/login.css';

export function Login({ onSuccess }: { onSuccess: () => void }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [visible, setVisible] = useState(false);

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
            <div className="brand">
                <Icon name="device" />
            </div>
            <h1>Entrar na TCL Home</h1>
            <p className="subtitle">Use a mesma conta do aplicativo</p>

            <form onSubmit={submit} noValidate>
                <Card className="fields">
                    <div className="field">
                        <Icon name="mail" />
                        <input
                            type="email"
                            aria-label="E-mail"
                            placeholder="E-mail"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="field">
                        <Icon name="lock" />
                        <input
                            type={visible ? 'text' : 'password'}
                            aria-label="Senha"
                            placeholder="Senha"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <Button
                            className="eye"
                            aria-label={visible ? 'Esconder senha' : 'Mostrar senha'}
                            onClick={() => setVisible(!visible)}
                        >
                            <Icon name={visible ? 'eyeOff' : 'eye'} />
                        </Button>
                    </div>
                </Card>

                <ErrorMessage>{error}</ErrorMessage>

                <Button type="submit" className="enter" disabled={loading}>
                    {loading && <Icon name="loading" />}
                    {loading ? 'Entrando…' : 'Entrar'}
                </Button>
            </form>

            <p className="note">App não oficial, sem vínculo com a TCL. Sua senha não é guardada.</p>
        </main>
    );
}
