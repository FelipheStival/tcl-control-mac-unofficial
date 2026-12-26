import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Tv } from '../../shared/interfaces/Tv';
import type { TvKey } from '../../shared/interfaces/TvKey';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConnectionError } from '../components/ConnectionError';
import { DirectionPad } from '../components/DirectionPad';
import { ErrorMessage } from '../components/ErrorMessage';
import { Icon } from '../components/Icon';
import { KeyButton } from '../components/KeyButton';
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

    return (
        <main className="screen tv">
            <header>
                <h1>{tv.name}</h1>
                <div className="actions">
                    <Button variant="round" aria-label="Voltar" title="Voltar" onClick={onBack}>
                        <Icon name="back" />
                    </Button>
                    {step === 'ready' && (
                        <KeyButton tvKey="power" label="Ligar ou desligar a TV" icon="power" onPress={press} />
                    )}
                </div>
            </header>

            {step !== 'failed' && <ErrorMessage>{error}</ErrorMessage>}
            {step === 'waiting' && <Spinner label="Conectando à TV" />}
            {step === 'failed' && <ConnectionError message={error} onRetry={open} />}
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
                <>
                    <DirectionPad onPress={press} />
                    <div className="keys">
                        <KeyButton tvKey="back" label="Voltar na TV" icon="tvBack" onPress={press} />
                        <KeyButton tvKey="home" label="Início" icon="home" onPress={press} />
                    </div>
                    <Card className="volume">
                        <KeyButton tvKey="volumeDown" label="Diminuir volume" icon="volumeDown" onPress={press} />
                        <KeyButton tvKey="mute" label="Mudo" icon="mute" onPress={press} />
                        <KeyButton tvKey="volumeUp" label="Aumentar volume" icon="volumeUp" onPress={press} />
                    </Card>
                </>
            )}
        </main>
    );
}
