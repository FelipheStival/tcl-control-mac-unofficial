import { useAuthStore } from '../stores/auth.store';
import { Button } from './Button';
import { Icon } from './Icon';

/** Fills the rest of the screen when TCL no longer accepts the sign-in. */
export function SessionExpired() {
    const expire = useAuthStore((state) => state.expire);

    return (
        <div className="state">
            <Icon name="lock" />
            <p role="alert">Sua sessão expirou</p>
            <Button onClick={expire}>Entrar de novo</Button>
        </div>
    );
}
