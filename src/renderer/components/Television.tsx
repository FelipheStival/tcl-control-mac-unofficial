/** The drawing of the TV: plugged into the wall while on, pulled out while off. */
export function Television({ on }: { on: boolean }) {
    return (
        <svg className={`television ${on ? 'on' : 'off'}`} viewBox="10 0 240 100" aria-hidden="true">
            <defs>
                <linearGradient id="tv-picture" x1="0" y1="0" x2="1" y2="1">
                    <stop className="shine" offset="0" />
                    <stop className="shade" offset="1" />
                </linearGradient>
            </defs>

            <rect className="stand" x="86" y="78" width="12" height="9" />
            <rect className="stand" x="62" y="86" width="60" height="4" rx="2" />
            <rect className="body" x="28" y="8" width="128" height="72" rx="8" />
            {on && <rect className="picture" x="33" y="13" width="118" height="62" rx="4" />}

            {/* the cable is drawn by the style, so that it follows the plug */}
            <path className="cable" />
            {on && <path className="current" pathLength="100" />}

            <g className="plug">
                <path className="prongs" d="M 204 59 h 10 M 204 69 h 10" />
                <rect x="192" y="54" width="14" height="20" rx="4" />
            </g>
            {/* over the plug, to hide the prongs that are inside */}
            <g className="outlet">
                <rect x="209" y="45" width="24" height="38" rx="6" />
                <path d="M 216 59 h 5 M 216 69 h 5" />
            </g>
        </svg>
    );
}
