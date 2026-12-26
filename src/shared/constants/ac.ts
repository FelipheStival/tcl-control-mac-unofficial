export const MIN_TEMPERATURE = 16;

export const MAX_TEMPERATURE = 31;

/** Position is the value of TCL's workMode. */
export const MODE_NAMES = ['Auto', 'Frio', 'Secar', 'Ventilar', 'Quente'];

export const FAN_NAMES = ['Auto', 'Mudo', 'Baixo', 'Médio-', 'Médio', 'Médio+', 'Alto', 'Turbo'];

/** For units with seven fan gears; position is the value of windSpeed7Gear. */
export const GEAR_NAMES = ['Auto', '1', '2', '3', '4', '5', '6', 'Turbo'];

/** How often the open panel reads the device again. */
export const REFRESH_MS = 60_000;

/** How long to wait, after the last change, before sending the temperature. */
export const TEMPERATURE_DEBOUNCE_MS = 800;
