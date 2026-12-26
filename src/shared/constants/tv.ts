/** Android's key codes for the buttons of the remote. */
export const TV_KEYS = {
    power: 26,
    home: 3,
    back: 4,
    up: 19,
    down: 20,
    left: 21,
    right: 22,
    ok: 23,
    volumeUp: 24,
    volumeDown: 25,
    mute: 164,
} as const;

/** Bonjour type that Android TV and Google TV announce. */
export const TV_SERVICE_TYPE = 'androidtvremote2';

export const TV_DISCOVERY_MS = 3_000;

/** Replies get lost on Wi-Fi, so the question is repeated while searching. */
export const TV_QUERY_MS = 1_000;

/** How long to wait for the TV to answer. */
export const TV_TIMEOUT_MS = 10_000;

/** Name the TV shows while pairing. */
export const TV_CLIENT_NAME = 'TCL Control Mac';
