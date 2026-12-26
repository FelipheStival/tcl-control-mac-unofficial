export interface AuthState {
    connected: boolean;
    checking: boolean;
    setConnected(connected: boolean): void;
    restore(): Promise<void>;
    logout(): Promise<void>;
    // back to the sign-in, keeping what was saved
    expire(): void;
}
