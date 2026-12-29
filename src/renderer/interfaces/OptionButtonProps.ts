import type { ReactElement } from 'react';
import type { IconName } from '../components/Icon';

export interface OptionButtonProps {
    // an icon of the app, or a drawing such as a brand logo
    icon: IconName | ReactElement;
    label: string;
    // the accessible name, when the short label does not say it all
    name?: string;
    // left out by buttons that only send a command
    selected?: boolean;
    disabled?: boolean;
    onClick: () => void;
}
