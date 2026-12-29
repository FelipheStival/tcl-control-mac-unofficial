import { ControlMode } from '../enums/ControlMode';
import { TvKey } from '../../shared/enums/TvKey';
import type { RemoteDialogProps } from '../interfaces/RemoteDialogProps';
import { Button } from './Button';
import { Card } from './Card';
import { DirectionPad } from './DirectionPad';
import { ErrorMessage } from './ErrorMessage';
import { Icon } from './Icon';
import { KeyButton } from './KeyButton';
import { TouchPad } from './TouchPad';

/** The mousepad or the arrows, with back and home, over the TV screen. */
export function RemoteDialog({ mode, error, onPress, onClose }: RemoteDialogProps) {
    const title = mode === ControlMode.Mouse ? 'Mouse' : 'Controle';

    return (
        <div
            className="overlay"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onKeyDown={(event) => event.key === 'Escape' && onClose()}
            // only the dimmed area around closes it
            onClick={(event) => event.target === event.currentTarget && onClose()}
        >
            <Card className="sheet">
                <header>
                    <h2>{title}</h2>
                    <Button variant="round" aria-label="Fechar controle" title="Fechar" autoFocus onClick={onClose}>
                        <Icon name="close" />
                    </Button>
                </header>
                <ErrorMessage>{error}</ErrorMessage>
                {mode === ControlMode.Mouse ? <TouchPad onPress={onPress} /> : <DirectionPad onPress={onPress} />}
                <div className="keys">
                    <KeyButton tvKey={TvKey.Back} label="Voltar na TV" icon="tvBack" onPress={onPress} />
                    <KeyButton tvKey={TvKey.Home} label="Início" icon="home" onPress={onPress} />
                </div>
            </Card>
        </div>
    );
}
