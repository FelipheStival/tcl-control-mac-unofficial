import type { SpinnerProps } from '../../shared/interfaces/SpinnerProps';
import { Icon } from './Icon';

/** Activity indicator; the label is only read by screen readers. */
export function Spinner({ label }: SpinnerProps) {
    return (
        <div className="spinner" role="status" aria-label={label}>
            <Icon name="loading" />
        </div>
    );
}
