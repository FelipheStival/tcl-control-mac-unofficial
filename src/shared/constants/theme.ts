/** App colours. The reds approximate TCL's brand; they are not an official palette. */
export const THEME = {
    /** buttons and selected options */
    primary: '#d2475a',
    /** neutral details: what is off or inactive */
    secondary: '#8a8f98b3',
    /** the air blown by the unit, except in heating mode */
    wind: '#38bdf8',
    /** replaces primary in heating mode */
    heating: '#f97316',
    /** the unit is on */
    success: '#22c55e',
    /** error messages */
    danger: '#ff5a5f',
    /** text and icons in the light theme only */
    textLight: '#363e4d',
    /** secondary text in the light theme only */
    mutedLight: '#5d6676',
};

/** Standard distances between elements, used in CSS as --space-small and so on. */
export const SPACING = {
    /** between an icon and its text, or buttons side by side in a row of options */
    xsmall: '4px',
    /** between pieces of the same block: a title and its options */
    small: '10px',
    /** inside a block: the unit, the temperature and the room */
    medium: '14px',
    /** between blocks: the unit, the mode and the fan */
    large: '24px',
};
