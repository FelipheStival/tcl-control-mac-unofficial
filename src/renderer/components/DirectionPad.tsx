import { TvKey } from '../../shared/enums/TvKey';
import type { DirectionPadProps } from '../interfaces/DirectionPadProps';
import { Button } from './Button';
import { KeyButton } from './KeyButton';

/** The arrows and the OK button. */
export function DirectionPad({ onPress }: DirectionPadProps) {
    return (
        <div className="glass pad">
            <KeyButton className="up" tvKey={TvKey.Up} label="Cima" icon="up" onPress={onPress} />
            <KeyButton className="left" tvKey={TvKey.Left} label="Esquerda" icon="left" onPress={onPress} />
            <Button variant="round" className="ok" onClick={() => onPress(TvKey.Ok)}>
                OK
            </Button>
            <KeyButton className="right" tvKey={TvKey.Right} label="Direita" icon="next" onPress={onPress} />
            <KeyButton className="down" tvKey={TvKey.Down} label="Baixo" icon="down" onPress={onPress} />
        </div>
    );
}
