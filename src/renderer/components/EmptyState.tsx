import type { EmptyStateProps } from '../../shared/interfaces/EmptyStateProps';
import { Icon } from './Icon';

/** Fills the rest of the screen when there is no device to show. */
export function EmptyState({ message, children }: EmptyStateProps) {
    return (
        <div className="state">
            <Icon name="empty" />
            <p>{message}</p>
            {children}
        </div>
    );
}
