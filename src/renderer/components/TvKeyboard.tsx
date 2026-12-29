import { useState, type FormEvent } from 'react';
import type { TvKeyboardProps } from '../interfaces/TvKeyboardProps';
import { Button } from './Button';
import { Card } from './Card';
import { Icon } from './Icon';

/** Types on the TV with the Mac's keyboard, with a button for the TV's Enter. */
export function TvKeyboard({ onSend, onEnter }: TvKeyboardProps) {
    const [text, setText] = useState('');

    async function submit(event: FormEvent) {
        event.preventDefault();
        // what failed stays in the field, to be sent again
        if (text.trim() && (await onSend(text))) setText('');
    }

    return (
        <div className="section">
            <p>Digitar na TV</p>
            <Card>
                <form className="keyboard" onSubmit={submit}>
                    <input
                        type="text"
                        aria-label="Digitar na TV"
                        placeholder="Escreva aqui"
                        maxLength={200}
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                    />
                    <Button type="submit" variant="round" aria-label="Enviar texto" title="Enviar">
                        <Icon name="send" />
                    </Button>
                    <Button variant="round" aria-label="Enter na TV" title="Enter" onClick={onEnter}>
                        <Icon name="enter" />
                    </Button>
                </form>
            </Card>
        </div>
    );
}
