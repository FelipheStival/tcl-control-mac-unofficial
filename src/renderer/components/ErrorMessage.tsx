/** Shows nothing when there is no message. */
export function ErrorMessage({ children }: { children?: string }) {
    return children ? <p role="alert">{children}</p> : null;
}
