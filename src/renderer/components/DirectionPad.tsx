import type { DirectionPadProps } from '../../shared/interfaces/DirectionPadProps';
import { Button } from './Button';
import { KeyButton } from './KeyButton';

/** The arrows and the OK button. */
export function DirectionPad({ onPress }: DirectionPadProps) {
    return (
        <div className="glass pad">
            <KeyButton className="up" tvKey="up" label="Cima" icon="up" onPress={onPress} />
            <KeyButton className="left" tvKey="left" label="Esquerda" icon="left" onPress={onPress} />
            <Button variant="round" className="ok" onClick={() => onPress('ok')}>
                OK
            </Button>
            <KeyButton className="right" tvKey="right" label="Direita" icon="next" onPress={onPress} />
            <KeyButton className="down" tvKey="down" label="Baixo" icon="down" onPress={onPress} />
        </div>
    );
}
