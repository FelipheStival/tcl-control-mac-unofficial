import { useState } from 'react';
import type { PasswordFieldProps } from '../../shared/interfaces/PasswordFieldProps';
import { Button } from './Button';
import { Icon } from './Icon';
import { TextField } from './TextField';

/** A password input with a button that shows or hides what was typed. */
export function PasswordField({ label, value, onChange }: PasswordFieldProps) {
    const [visible, setVisible] = useState(false);

    return (
        <TextField icon="lock" label={label} type={visible ? 'text' : 'password'} value={value} onChange={onChange}>
            <Button
                className="eye"
                aria-label={visible ? 'Esconder senha' : 'Mostrar senha'}
                onClick={() => setVisible(!visible)}
            >
                <Icon name={visible ? 'eyeOff' : 'eye'} />
            </Button>
        </TextField>
    );
}
