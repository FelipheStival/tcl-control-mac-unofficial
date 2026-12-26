import type { PageProps } from '../interfaces/PageProps';

/** Wraps a screen so it animates in; give each screen its own key. */
export function Page({ from, children }: PageProps) {
    return <div className={from ? `page from-${from}` : 'page'}>{children}</div>;
}
