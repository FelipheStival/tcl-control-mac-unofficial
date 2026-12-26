import type { ReactNode } from 'react';

export interface PageProps {
    from?: 'left' | 'right';
    children: ReactNode;
}
