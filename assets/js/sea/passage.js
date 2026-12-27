// One wave, seen from the stern. Keep the chart and course untouched:
// water travels past the hull even at the horizon's exclusion radius.
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
export const passageSeconds = 6.6;
export function crossing(t, still = false) {
    const elapsed = Math.max(0, t);
    const range = 76 - 26 * Math.min(4, elapsed);
    const breaker = still ? 0 : smooth(elapsed / .95) * smooth((4.5 - elapsed) / 1.35);
    const swell = offset => 5.8 * breaker * Math.exp(-(((range - offset) / 8) ** 2));
    // Integrate bow, centre and stern on the same projected swell as the shader.
    const lift = (swell(8) + 2 * swell(0) + swell(-8)) / 4;
    const trim = Math.atan2(swell(8) - swell(-8), 16);
    const flight = still ? 0 : smooth(elapsed / 1.6);
    return {
        range, breaker, lift, trim, flight,
        trail: flight * smooth((passageSeconds - elapsed) / 1.65),
        cloth: still ? 1 : .11 + .89 * smooth(elapsed / 1.3),
        done: elapsed >= (still ? 1.1 : passageSeconds)
    };
}

export function sternView(boat, frame, portrait) {
    const {flight, trim, lift} = frame;
    const arm = (portrait ? 72 : 59) + 11 * flight;
    const side = (portrait ? 5 : 14) * (1.25 - .75 * flight);
    const h = boat.heading, x = Math.sin(h), z = -Math.cos(h);
    const height = (portrait ? 22 : 18) + flight * 6 + lift * .43;
    const angle = h + Math.atan2(side, arm + 27);
    const pitch = (portrait ? -.05 : -.08) + trim * .11;
    return {
        eye:[boat.x-x*arm+z*side, height, boat.z-z*arm-x*side],
        dir:[Math.sin(angle)*Math.cos(pitch), Math.sin(pitch), -Math.cos(angle)*Math.cos(pitch)],
        fov:portrait ? 1.15 : 1.04
    };
}
