export interface TvResult {
    ok: boolean;
    error?: string;
    // the TV is showing a code that must be typed
    needsCode?: boolean;
}
