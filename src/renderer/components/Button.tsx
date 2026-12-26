import type { ButtonProps } from '../../shared/interfaces/ButtonProps';

export function Button({ variant, className, type = 'button', ...props }: ButtonProps) {
    const classes = [variant, className].filter(Boolean).join(' ');
    return <button type={type} className={classes || undefined} {...props} />;
}
