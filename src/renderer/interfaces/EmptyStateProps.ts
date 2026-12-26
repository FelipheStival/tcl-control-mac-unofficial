import type { ReactNode } from 'react';

export interface EmptyStateProps {
    message: string;
    // an action, such as searching again
    children?: ReactNode;
}
