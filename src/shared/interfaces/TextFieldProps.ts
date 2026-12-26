import type { InputHTMLAttributes, ReactNode } from 'react';
import type { IconName } from '../../renderer/components/Icon';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'children'> {
    icon: IconName;
    label: string;
    value: string;
    onChange: (value: string) => void;
    // extra control at the end of the field
    children?: ReactNode;
}
