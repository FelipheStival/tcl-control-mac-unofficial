import type { ControlMode } from '../enums/ControlMode';
import type { TvKey } from '../../shared/enums/TvKey';

export interface RemoteDialogProps {
    mode: ControlMode;
    // shown here because the dialog covers the screen behind
    error: string;
    onPress: (key: TvKey) => void;
    onClose: () => void;
}
