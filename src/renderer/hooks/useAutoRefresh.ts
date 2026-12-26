import { useEffect } from 'react';
import { REFRESH_MS } from '../../shared/constants/ac';

/** Calls refresh when the panel reappears and every minute while it is visible. */
export function useAutoRefresh(refresh: () => void) {
    useEffect(() => {
        const whenVisible = () => {
            if (document.visibilityState === 'visible') refresh();
        };
        document.addEventListener('visibilitychange', whenVisible);
        const timer = setInterval(whenVisible, REFRESH_MS);
        return () => {
            document.removeEventListener('visibilitychange', whenVisible);
            clearInterval(timer);
        };
    }, [refresh]);
}
