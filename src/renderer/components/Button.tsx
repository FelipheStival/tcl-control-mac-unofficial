import type { ButtonProps } from '../../shared/interfaces/ButtonProps';

const CLASSES = { pill: 'pill', primary: 'pill primary', round: 'round' };

export function Button({ variant, className, type = 'button', ...props }: ButtonProps) {
    const classes = [variant && CLASSES[variant], className].filter(Boolean).join(' ');
    return <button type={type} className={classes || undefined} {...props} />;
}
