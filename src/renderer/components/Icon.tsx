import {
    AirVent,
    ArrowLeft,
    ChevronDown,
    Gamepad2,
    Mouse,
    CornerDownLeft,
    SendHorizontal,
    X,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    House,
    Undo2,
    Eye,
    EyeOff,
    LoaderCircle,
    Lock,
    Mail,
    LogOut,
    CircleGauge,
    Droplet,
    Fan,
    Plus,
    Power,
    SearchX,
    Signal,
    SignalHigh,
    SignalLow,
    SignalMedium,
    SignalZero,
    Snowflake,
    Sun,
    Thermometer,
    Trash2,
    Tv,
    User,
    Volume1,
    Volume2,
    VolumeX,
    WifiOff,
    Wind,
    Zap,
} from 'lucide-react';

const ICONS = {
    back: ArrowLeft,
    device: AirVent,
    next: ChevronRight,
    up: ChevronUp,
    down: ChevronDown,
    left: ChevronLeft,
    home: House,
    tvBack: Undo2,
    signOut: LogOut,
    loading: LoaderCircle,
    mail: Mail,
    user: User,
    lock: Lock,
    eye: Eye,
    eyeOff: EyeOff,
    power: Power,
    add: Plus,
    remove: Trash2,
    auto: CircleGauge,
    cool: Snowflake,
    dry: Droplet,
    wind: Wind,
    heat: Sun,
    fan: Fan,
    thermometer: Thermometer,
    mute: VolumeX,
    offline: WifiOff,
    empty: SearchX,
    tv: Tv,
    volumeDown: Volume1,
    volumeUp: Volume2,
    remote: Gamepad2,
    mouse: Mouse,
    close: X,
    send: SendHorizontal,
    enter: CornerDownLeft,
    turbo: Zap,
    level1: SignalZero,
    level2: SignalLow,
    level3: SignalMedium,
    level4: SignalHigh,
    level5: Signal,
    // Lucide has no sixth step; only units with seven gears use it
    level6: Signal,
};

export type IconName = keyof typeof ICONS;

export function Icon({ name }: { name: IconName }) {
    const Glyph = ICONS[name];
    if (!name.startsWith('level')) {
        return <Glyph className="icon" />;
    }
    // the faded bars keep the low levels centred and show how far they go
    return (
        <span className="levels">
            <Signal className="icon faded" />
            <Glyph className="icon" />
        </span>
    );
}
