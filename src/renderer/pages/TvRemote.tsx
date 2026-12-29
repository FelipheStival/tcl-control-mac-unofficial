import { TV_APPS, TV_POWER_MS } from '../../shared/constants/tv';
import type { TvApp } from '../../shared/enums/TvApp';
import { TvKey } from '../../shared/enums/TvKey';
import { ControlMode } from '../enums/ControlMode';
import { TvStep } from '../enums/TvStep';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Tv } from '../../shared/interfaces/Tv';
import { BrandLogo } from '../components/BrandLogo';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { ConnectionError } from '../components/ConnectionError';
import { ErrorMessage } from '../components/ErrorMessage';
import { Icon } from '../components/Icon';
import { KeyButton } from '../components/KeyButton';
import { OptionButton } from '../components/OptionButton';
import { RemoteDialog } from '../components/RemoteDialog';
import { Section } from '../components/Section';
import { Spinner } from '../components/Spinner';
import { Television } from '../components/Television';
import { TextField } from '../components/TextField';
import '../styles/glass.css';
import '../styles/tv.css';

export function TvRemote({ tv, onBack }: { tv: Tv; onBack: () => void }) {
    const [step, setStep] = useState(TvStep.Waiting);
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [powered, setPowered] = useState<boolean>();
    // the dialog open over the screen, if any
    const [control, setControl] = useState<ControlMode>();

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

    // the TV tells the main process when it goes on or off; the screen asks for it
    useEffect(() => {
        if (step !== TvStep.Ready) return;
        const read = () => window.tv.powered().then(setPowered, () => {});
        read();
        const timer = setInterval(read, TV_POWER_MS);
        return () => clearInterval(timer);
    }, [step]);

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

    async function openApp(app: TvApp) {
        const result = await window.tv.openApp(app);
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

            {step !== TvStep.Failed && control === undefined && <ErrorMessage>{error}</ErrorMessage>}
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
                    {/* same places as the unit and the temperature on the air conditioner */}
                    <div className="volume-control">
                        <Television on={powered !== false} />
                        <div className="row">
                            <Button variant="round" aria-label="Diminuir volume" onClick={() => press(TvKey.VolumeDown)}>
                                −
                            </Button>
                            <Button className="mute" aria-label="Mudo" title="Mudo" onClick={() => press(TvKey.Mute)}>
                                <Icon name="mute" />
                                Mudo
                            </Button>
                            <Button variant="round" aria-label="Aumentar volume" onClick={() => press(TvKey.VolumeUp)}>
                                +
                            </Button>
                        </div>
                    </div>
                    <Section title="Modo de controle">
                        <OptionButton icon="mouse" label="Mouse" onClick={() => setControl(ControlMode.Mouse)} />
                        <OptionButton icon="remote" label="Controle" onClick={() => setControl(ControlMode.Pad)} />
                    </Section>
                    <Section title="Atalhos">
                        {TV_APPS.map(({ name }, app) => (
                            <OptionButton key={name} icon={<BrandLogo app={app} />} label={name} onClick={() => openApp(app)} />
                        ))}
                    </Section>
                    {control !== undefined && (
                        <RemoteDialog mode={control} error={error} onPress={press} onClose={() => setControl(undefined)} />
                    )}
                </>
            )}
        </main>
    );
}
