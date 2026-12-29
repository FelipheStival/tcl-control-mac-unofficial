export interface TvKeyboardProps {
    // resolves to whether the TV got the text
    onSend: (text: string) => Promise<boolean>;
    // presses Enter on the TV, to confirm what was typed
    onEnter: () => void;
}
