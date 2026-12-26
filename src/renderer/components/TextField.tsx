import type { TextFieldProps } from '../../shared/interfaces/TextFieldProps';
import { Icon } from './Icon';

/** An input with an icon; the label is also shown as the placeholder. */
export function TextField({ icon, label, onChange, children, ...props }: TextFieldProps) {
    return (
        <div className="field">
            <Icon name={icon} />
            <input aria-label={label} placeholder={label} onChange={(e) => onChange(e.target.value)} {...props} />
            {children}
        </div>
    );
}
