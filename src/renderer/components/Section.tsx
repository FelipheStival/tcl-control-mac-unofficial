import type { SectionProps } from '../../shared/interfaces/SectionProps';
import { Card } from './Card';

/** A title followed by a card with a group of options. */
export function Section({ title, children }: SectionProps) {
    return (
        <div className="section">
            <p>{title}</p>
            <Card className="options" role="group" aria-label={title}>
                {children}
            </Card>
        </div>
    );
}
