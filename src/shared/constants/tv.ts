/** Bonjour type that Android TV and Google TV announce. */
export const TV_SERVICE_TYPE = 'androidtvremote2';

export const TV_DISCOVERY_MS = 3_000;

/** Replies get lost on Wi-Fi, so the question is repeated while searching. */
export const TV_QUERY_MS = 1_000;

/** How long to wait for the TV to answer. */
export const TV_TIMEOUT_MS = 10_000;

/** Name the TV shows while pairing. */
export const TV_CLIENT_NAME = 'TCL Control Mac';

/** Position is the value of TvApp; the link is what makes the TV open the app. */
export const TV_APPS = [
    { name: 'YouTube', link: 'https://www.youtube.com' },
    { name: 'Netflix', link: 'netflix://' },
    { name: 'Prime', link: 'https://app.primevideo.com' },
    { name: 'Disney+', link: 'https://www.disneyplus.com' },
];

/** How often the remote screen asks whether the TV is on. */
export const TV_POWER_MS = 1_000;
