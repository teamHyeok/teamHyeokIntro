/** sky.js — the light of the voyage: one set of colours for each hour. */
import { hex, V } from './geom.js';
const dir = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return V.norm([Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]); };
export const PALETTES = {
    dusk: { night: 1, lanternY: 0, lamps: 1, top: hex('#090f3c'), mid: hex('#373697'), low: hex('#b3588b'), horF: hex('#ffa773'), horB: hex('#6b57b8'), moon: hex('#fff1cf'), L: dir(-10, 17), moonR: .165, fog: .0016, sea: 1, seaA: hex('#071b49'), seaB: hex('#154581'), seaC: hex('#62e0df'), shade: [.42, .4, .72], sun: [1.02, .9, .9], ink: hex('#0b0a26') },
    night: { night: 1.2, lanternY: 0, lamps: 1, top: hex('#050a2c'), mid: hex('#12246b'), low: hex('#2f5fa8'), horF: hex('#9fdce6'), horB: hex('#2c4a94'), moon: hex('#eef8ff'), L: dir(-10, 17), moonR: .165, fog: .0015, sea: .9, seaA: hex('#07123f'), seaB: hex('#0a4179'), seaC: hex('#5fe4e3'), shade: [.34, .42, .74], sun: [.86, .98, 1.06], ink: hex('#050820') },
    day: { night: 0, lanternY: 400, lamps: .4, top: hex('#1559c4'), mid: hex('#3f9be8'), low: hex('#8fd0f2'), horF: hex('#fdf0d2'), horB: hex('#c9ecf5'), moon: hex('#fffbe6'), L: dir(-10, 24), moonR: .06, fog: .0011, sea: 1, seaA: hex('#0f56a8'), seaB: hex('#1f86cf'), seaC: hex('#7fe0e6'), shade: [.6, .68, .92], sun: [1.12, 1.08, 1], ink: hex('#122046') }
};
