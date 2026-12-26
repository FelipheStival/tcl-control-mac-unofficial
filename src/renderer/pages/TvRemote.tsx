import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Tv } from '../../shared/interfaces/Tv';
import type { TvKey } from '../../shared/interfaces/TvKey';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ErrorMessage } from '../components/ErrorMessage';
import { Icon } from '../components/Icon';
import { Spinner } from '../components/Spinner';
import { TextField } from '../components/TextField';
import '../styles/glass.css';
import '../styles/tv.css';

export function TvRemote({ tv, onBack }: { tv: Tv; onBack: () => void }) {
    const [step, setStep] = useState<'waiting' | 'code' | 'ready' | 'failed'>('waiting');
    const [code, setCode] = useState('');
    const [error, setError] = useState('');

    const open = useCallback(async () => {
        setStep('waiting');
        setError('');
        setCode('');
        const result = await window.tv.open(tv);
        setError(result.error ?? '');
        setStep(!result.ok ? 'failed' : result.needsCode ? 'code' : 'ready');
    }, [tv]);

    useEffect(() => {
        open();
    }, [open]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setStep('waiting');
        const result = await window.tv.confirmCode(code);
        setError(result.error ?? '');
        setStep(result.ok ? 'ready' : 'failed');
    }

    async function press(key: TvKey) {
        const result = await window.tv.sendKey(key);
        setError(result.error ?? '');
    }

    const button = (key: TvKey, label: string, icon: 'volumeDown' | 'mute' | 'volumeUp') => (
        <Button variant="round" aria-label={label} title={label} onClick={() => press(key)}>
            <Icon name={icon} />
        </Button>
    );

    return (
        <main className="screen tv">
            <header>
                <h1>{tv.name}</h1>
                <Button variant="round" aria-label="Voltar" title="Voltar" onClick={onBack}>
                    <Icon name="back" />
                </Button>
            </header>

            <ErrorMessage>{error}</ErrorMessage>
            {step === 'waiting' && <Spinner label="Conectando à TV" />}
            {step === 'failed' && <Button onClick={open}>Tentar de novo</Button>}
            {step === 'code' && (
                <form onSubmit={submit} noValidate>
                    <p>Digite o código que apareceu na TV</p>
                    <Card>
                        <TextField icon="tv" label="Código da TV" value={code} onChange={setCode} maxLength={6} autoFocus />
                    </Card>
                    <Button type="submit">Parear</Button>
                </form>
            )}
            {step === 'ready' && (
                <Card className="volume">
                    {button('volumeDown', 'Diminuir volume', 'volumeDown')}
                    {button('mute', 'Mudo', 'mute')}
                    {button('volumeUp', 'Aumentar volume', 'volumeUp')}
                </Card>
            )}
        </main>
    );
}
