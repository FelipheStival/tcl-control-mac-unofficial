import { TvKey } from '../../shared/enums/TvKey';
import { TvStep } from '../enums/TvStep';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Tv } from '../../shared/interfaces/Tv';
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
    const [step, setStep] = useState(TvStep.Waiting);
    const [code, setCode] = useState('');
    const [error, setError] = useState('');

    const open = useCallback(async () => {
        setStep(TvStep.Waiting);
        setError('');
        setCode('');
        const result = await window.tv.open(tv);
        setError(result.error ?? '');
        setStep(!result.ok ? TvStep.Failed : result.needsCode ? TvStep.Code : TvStep.Ready);
    }, [tv]);

    useEffect(() => {
        open();
    }, [open]);

    async function submit(event: FormEvent) {
        event.preventDefault();
        setStep(TvStep.Waiting);
        const result = await window.tv.confirmCode(code);
        setError(result.error ?? '');
        setStep(result.ok ? TvStep.Ready : TvStep.Failed);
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
                    {step === TvStep.Ready && (
                        <KeyButton tvKey={TvKey.Power} label="Ligar ou desligar a TV" icon="power" onPress={press} />
                    )}
                </div>
            </header>

            {step !== TvStep.Failed && <ErrorMessage>{error}</ErrorMessage>}
            {step === TvStep.Waiting && <Spinner label="Conectando à TV" />}
            {step === TvStep.Failed && <ConnectionError message={error} onRetry={open} />}
            {step === TvStep.Code && (
                <form onSubmit={submit} noValidate>
                    <p>Digite o código que apareceu na TV</p>
                    <Card>
                        <TextField icon="tv" label="Código da TV" value={code} onChange={setCode} maxLength={6} autoFocus />
                    </Card>
                    <Button type="submit">Parear</Button>
                </form>
            )}
            {step === TvStep.Ready && (
                <>
                    <DirectionPad onPress={press} />
                    <div className="keys">
                        <KeyButton tvKey={TvKey.Back} label="Voltar na TV" icon="tvBack" onPress={press} />
                        <KeyButton tvKey={TvKey.Home} label="Início" icon="home" onPress={press} />
                    </div>
                    <Card className="volume">
                        <KeyButton tvKey={TvKey.VolumeDown} label="Diminuir volume" icon="volumeDown" onPress={press} />
                        <KeyButton tvKey={TvKey.Mute} label="Mudo" icon="mute" onPress={press} />
                        <KeyButton tvKey={TvKey.VolumeUp} label="Aumentar volume" icon="volumeUp" onPress={press} />
                    </Card>
                </>
            )}
        </main>
    );
}
