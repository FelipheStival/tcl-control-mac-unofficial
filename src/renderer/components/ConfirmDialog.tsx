import type { ConfirmDialogProps } from '../../shared/interfaces/ConfirmDialogProps';
import { Button } from './Button';
import { Card } from './Card';

/** Asks before doing something; drawn inside the panel so it keeps the focus. */
export function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
    return (
        <div
            className="overlay"
            role="alertdialog"
            aria-modal="true"
            aria-label={title}
            onKeyDown={(event) => event.key === 'Escape' && onCancel()}
        >
            <Card className="dialog">
                <h2>{title}</h2>
                <p>{message}</p>
                <div className="actions">
                    <Button autoFocus onClick={onCancel}>
                        Cancelar
                    </Button>
                    <Button className="confirm" onClick={onConfirm}>
                        {confirmLabel}
                    </Button>
                </div>
            </Card>
        </div>
    );
}
