import type { ConnectionErrorProps } from '../../shared/interfaces/ConnectionErrorProps';
import { Button } from './Button';
import { Icon } from './Icon';

/** Fills the rest of the screen when a device cannot be reached. */
export function ConnectionError({ message, onRetry }: ConnectionErrorProps) {
    return (
        <div className="connection">
            <Icon name="offline" />
            <p role="alert">{message}</p>
            <Button onClick={onRetry}>Tentar de novo</Button>
        </div>
    );
}
