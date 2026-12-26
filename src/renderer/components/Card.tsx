import type { CardProps } from '../../shared/interfaces/CardProps';

/** A translucent "glass" block. */
export function Card({ className, ...props }: CardProps) {
    return <div className={['glass', className].filter(Boolean).join(' ')} {...props} />;
}
