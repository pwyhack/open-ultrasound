// Dimensions and explosion offsets are millimetres. The acoustic face is z = 0.
const PI = Math.PI;
const TAU = 2 * PI;
const RAD = PI / 180;
const DIAGONAL = Math.SQRT1_2;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const { abs, min, max, sqrt, sin, cos } = Math;

function smoothMin(a, b, k) {
  const h = max(k - abs(a - b), 0);
  return min(a, b) - h * h / (4 * k);
}

function ring(r, z, inner, outer, front, back) {
  return max(r - outer, inner - r, front - z, z - back);
}

function torus(r, z, major, minor) {
  return sqrt((r - major) ** 2 + z * z) - minor;
}

function roundedRect(x, y, halfWidth, halfHeight, corner) {
  const a = abs(x) - halfWidth + corner;
  const b = abs(y) - halfHeight + corner;
  return sqrt(max(a, 0) ** 2 + max(b, 0) ** 2) + min(max(a, b), 0) - corner;
}

function bezel(x, y, z, r) {
  const side = -smoothMin(23 - r, (17 + z - r) * DIAGONAL, 0.52);
  const skin = max(side, -z, z - 8.5);
  const bore = min(r - 14.15, max(1 - z, r - 16.15), max(5 - z, r - 20));
  return max(skin, -bore);
}

function plate(x, y, z, r) {
  const disc = max(r - 14, (r - z - 13.8) * DIAGONAL, -z);
  return max(min(disc, max(r - 15.5, 1.75 - z)), z - 3.16);
}

function body(x, y, z, r) {
  const shoulder = smoothMin(r - 14, (r + z - 39) * DIAGONAL, 1.65);
  const side = -smoothMin(23 - r, -shoulder, 0.52);
  const outer = min(max(side, 10 - z), max(r - 20, 5 - z, z - 10));
  const bore = max(r - 18.2, min((r + z - 35.2) * DIAGONAL, r - 12));
  let d = max(outer, -bore, z - 58, (r + z - 71.8) * DIAGONAL);
  if (z > 34 && z < 54) {
    const grooveZ = clamp(Math.round((z - 36) / 4), 0, 4) * 4 + 36;
    d = max(d, -torus(r, z - grooveZ, 14, 0.4));
  }
  if (x > 17 && z < 19) {
    const slot = max(abs(y) - 3.95, abs(z - 13.2) - 1.7);
    d = max(d, -min(slot, (slot + 22.8 - r) * DIAGONAL));
  } else if (x < -17 && z < 19) {
    const pocket = roundedRect(y, z - 13.2, 6.3, 3.5, 2);
    const mouth = roundedRect(y, z - 13.2, 4.47, 1.63, 1);
    d = max(d, -min(max(x + 20, pocket), mouth));
  }
  return d;
}

// Wheel coordinates are relative to its translating spindle. The two omitted
// flutes leave a plain land for the radial index mark at local angle zero.
function wheel(x, y, z, r, sliced, angle) {
  const axial = abs(z - 13.2);
  const blank = max(r - 6, axial - 1.5, (r + axial - 7.2) * DIAGONAL);
  if (r < 5.5 || blank > 0.35) return blank;
  const turn = (Math.atan2(y, x) - angle) / TAU;
  const tooth = 36 * (turn - Math.round(turn));
  if (abs(tooth) < 1) return blank;
  const arc = abs(tooth - Math.floor(tooth) - 0.5) * TAU / 6;
  return max(blank, (r - 5.75 - arc) * DIAGONAL);
}

function cap(x, y, z, r) {
  const rim = sqrt(max(r - 10, 0) ** 2 + max(z - 62, 0) ** 2) - 4;
  const head = max(rim, 58 - z, (r - z + 44.2) * DIAGONAL);
  const skirt = max(r - 12, 54 - z, z - 58);
  const bore = max(r - 9.7, z - 64.2);
  const seat = roundedRect(x, y, 4.05, 6.05, 1.55);
  const pocket = max(64.95 - z, min(seat, (seat + 65.75 - z) * DIAGONAL));
  const aperture = roundedRect(x, y, 3.05, 5.1, 0.5);
  return max(min(head, skirt), -min(bore, pocket, aperture));
}

function panel(x, y, z) {
  const glass = max(abs(x - 1.81) - 5.5, abs(y) - 6, 62.95 - z, z - 64.2);
  const foam = max(roundedRect(x, y, 3.6, 5.8, 0.5), 62.35 - z, z - 62.95);
  return min(glass, foam);
}

function windowPane(x, y, z) {
  return max(roundedRect(x, y, 4, 6, 1.5), 65 - z, z - 66);
}

function circuit(x, y, z, r, sliced) {
  const board = max(r - 18, 10 - z, z - 11.6, sliced ? x : -Infinity);
  const qfn = max(abs(x) - 2.5, abs(y) - 2.5, 9.1 - z, z - 10);
  const ferrite = torus(sqrt(x * x + (y - 9) ** 2), z - 13.6, 3.6, 2);
  const choke = max(sqrt(x * x + (y + 9) ** 2) - 3, 11.6 - z, z - 16.1);
  const encoder = max(abs(x - 12) - 2.5, abs(y) - 3, abs(z - 13.1) - 1.5);
  const socket = max(abs(x + 16.325) - 3.675, abs(y) - 4.47, abs(z - 13.23) - 1.63);
  const opening = max(x + 18, roundedRect(y, z - 13.23, 3.95, 1.18, 0.7));
  return min(board, qfn, ferrite, choke, encoder, max(socket, -opening));
}

function cell(x, y, z, r) {
  const can = max(r - 9.15, 18.2 - z, z - 52.5,
    (r - z + 9.55) * DIAGONAL, (r + z - 61.15) * DIAGONAL);
  return min(can, max(r - 3.1, 17.5 - z, z - 18.2));
}

function spring(x, y, z, r) {
  const t = clamp((z - 52.8) / 8.45, 0, 1);
  const major = 2.5 + t * 1.5;
  const pitch = 8.45 / 4;
  const turn = (z - 52.8) / pitch - Math.atan2(y, x) / TAU;
  const dz = (turn - Math.round(turn)) * pitch;
  const helix = max(torus(r, dz, major, 0.33), 52.8 - z, z - 61.25);
  return min(helix, torus(r, z - 52.8, 2.5, 0.3), torus(r, z - 61.25, 4, 0.3));
}

const POLYMER = 0, ALUMINUM = 1, PIEZO = 2, GLASS = 3, BOARD = 4;
const RUBBER = 5, DIAL = 6, BATTERY = 7, STEEL = 8;
const OLED = 13, PMMA = 14, CARRIER = 15;
const PRESETS = [10, 40, 100, 250, 500, 1000];
function snapPrf(value) {
  const hz = clamp(value, PRESETS[0], PRESETS[PRESETS.length-1]);
  return PRESETS.reduce((a, b) => abs(b-hz) < abs(a-hz) ? b : a);
}
const detentAngle = hz => (PRESETS.length - 1 - PRESETS.indexOf(hz)) * 24 * RAD;

// Each bound encloses its part, including details, throughout the entire animation.
const parts = [
  { sdf: bezel, r: 23, lo: 0, hi: 8.5, dz: -46, mat: POLYMER, section: true },
  { sdf: (x,y,z,r) => torus(r, z-1.4, 14.5, 0.5), r: 15, lo: 0.9, hi: 1.9, dz: -38, mat: RUBBER, section: true },
  { sdf: plate, r: 15.5, lo: 0, hi: 3.16, dz: -32, mat: ALUMINUM, section: true, label: '── AL FACEPLATE', anchor: [14,1] },
  { sdf: (x,y,z,r) => max(r-12.5, 3.16-z, z-5.21), r: 12.5, lo: 3.16, hi: 5.21, dz: -24, mat: PIEZO, section: true, label: '── 1MHz PZT-4', anchor: [12.5,4.18] },
  { sdf: (x,y,z,r) => ring(r,z,14,16,3.16,10), r: 16, lo: 3.16, hi: 10, dz: -16, mat: POLYMER, section: true },
  { sdf: (x,y,z,r) => ring(r,z,20,23,8.5,10), r: 23, lo: 8.5, hi: 10, dz: -10, mat: GLASS, section: true },
  { sdf: circuit, r: 20.6, lo: 9.1, hi: 16.1, dz: -6, mat: BOARD, section: true, label: '── CLASS-E PCB', anchor: [18,10.8] },
  { sdf: body, r: 23, lo: 5, hi: 58, dz: 0, mat: POLYMER, section: true, label: '── 3D SHELL', anchor: [14,31] },
  { sdf: wheel, r: 6, lo: 11.7, hi: 14.7, dz: 0, mat: DIAL },
  { sdf: cell, r: 9.15, lo: 17.5, hi: 52.5, dz: 44, mat: BATTERY, label: '── LI-ION 18350', anchor: [9.15,35] },
  { sdf: spring, r: 4.3, lo: 52.5, hi: 61.55, dz: 50, mat: STEEL },
  { sdf: (x,y,z,r) => torus(r,z-56.1,11.5,0.5), r: 12, lo: 55.6, hi: 56.6, dz: 54, mat: RUBBER, section: true },
  { sdf: cap, r: 14, lo: 54, hi: 66, dz: 58, mat: POLYMER, section: true, label: '── OLED CAP', anchor: [14,61] },
  { sdf: (x,y,z,r) => max(r-9.5,61.55-z,z-62.35), r: 9.5, lo: 61.55, hi: 62.35, dz: 54, mat: CARRIER, section: true },
  { sdf: panel, r: 9.5, lo: 62.35, hi: 64.2, dz: 54, mat: OLED, section: true },
  { sdf: windowPane, r: 7.22, lo: 65, hi: 66, dz: 64, mat: PMMA, section: true }
];
const bounds = [...parts, { lo: -30, hi: 0, r: 18, dz: -32 }];

function field(part, sliced, x, y, z, angle) {
  const d = part.sdf(x, y, z, sqrt(x * x + y * y), sliced, angle);
  return sliced && part.mat !== BOARD ? max(d, x) : d;
}

const ramps = ['..::--==++**##', '.:-=+*#%@', '..::--=+', '=+*#%@', ':--=+xX#',
  '...::--', '.:-=+*#%@', ':-=+*#%', ':-=+*#%@'];

function normalAt(part, slice, x, y, z, out, angle) {
  const h = 0.045;
  const a = field(part, slice, x+h, y-h, z-h,angle);
  const b = field(part, slice, x-h, y-h, z+h,angle);
  const c = field(part, slice, x-h, y+h, z-h,angle);
  const d = field(part, slice, x+h, y+h, z+h,angle);
  let nx = a-b-c+d, ny = -a-b+c+d, nz = -a+b-c+d;
  const inv = 1 / (sqrt(nx*nx + ny*ny + nz*nz) || 1);
  out[0] = nx*inv; out[1] = ny*inv; out[2] = nz*inv;
}

const normal = new Float64Array(3);
function shade(part, slice, x, y, z, vx, vy, vz, wave, footprint, angle, explosion, digits) {
  normalAt(part,slice,x,y,z,normal,angle);
  const [nx,ny,nz] = normal;
  // Large camera-left softbox, with a small hard reflection on turned metal.
  const light = max(0, 0.23*nx + 0.71*ny - 0.665*nz);
  const facing = clamp(nx*vx + ny*vy + nz*vz, 0, 1);
  const rim = (1-facing) ** 2;
  let mat = part.mat;
  let tone = 0.23 + 0.59*light + 0.14*rim;
  if (slice && abs(x) < 0.08 && nx > 0.95) {
    return Math.floor((x+y+z)/1.6) % 4 === 0 ? 47 : 43;
  }
  if (part.sdf === cap && z >= 64.17 && z < 65.0 && abs(x) < 4.1 && abs(y) < 6.1) return 46;
  if (mat === ALUMINUM) {
    const r = sqrt(x*x + y*y);
    // Radial anisotropy gives a flat turned face two narrow reflection lobes.
    const lobe = abs((x*(vx+0.23) + y*(vy+0.71)) / (max(0.1,r)*Math.hypot(vx+0.23,vy+0.71) || 1));
    const spec = max(0, 2*light*facing - (0.23*vx + 0.71*vy - 0.665*vz));
    tone = 0.48 + 0.34*light + 0.28*lobe**12*abs(nz) + 0.35*spec**24 + 0.03*cos(r*3);
  } else if (mat === BOARD) {
    if (z > 11.75 || z < 9.95) {
      mat = abs(x) > 12 && x < 0 ? STEEL : RUBBER;
      if (y > 4 && abs(x) < 6) tone += 0.25 * (cos(8*Math.atan2(y-9,x)) > 0.5);
    } else if (abs(nz) > 0.7) {
      tone += Math.floor((x+y)/2.2) % 4 === 0 ? 0.21 : 0;
    }
  } else if (mat === GLASS) {
    tone = wave ? 1 : 0.5 + 0.35*light;
  } else if (mat === PMMA || mat === OLED) {
    const ink = nz > 0.8 && displayInk(mat,x,y,z,vx,vy,vz,explosion,slice,digits,wave);
    return ink === WHITE ? 42 : ink ? 43 : facing > 0.65 ? 46 : 58;
  } else if (mat === DIAL) {
    if (indexDot(x,y,z,angle)) return 64;
    tone += 0.19*light;
  } else if (mat === CARRIER) {
    mat = BOARD;
  } else if (mat === BATTERY) {
    if (z < 19.1 || z > 51.4) mat = STEEL;
    tone += 0.14*max(0, facing)**10;
  } else if (mat === POLYMER && part.sdf === body && z > 34 && z < 54) {
    // Integrate sub-cell groove contrast so all five cuts survive coarse grids.
    const dz = abs(z - 36 - 4*clamp(Math.round((z-36)/4),0,4));
    tone *= 1 - 0.85*clamp((0.4+footprint-dz)/footprint,0,1);
  }
  if (z < 0.25 && (mat === ALUMINUM || part.sdf === bezel)) {
    const gap = abs(sqrt(x*x+y*y)-14.075);
    tone *= 1 - 0.86*clamp((0.075+footprint-gap)/footprint,0,1);
  }
  const ramp = ramps[mat];
  return ramp.charCodeAt(Math.round(clamp(tone,0,1)*(ramp.length-1)));
}

// The display canvas keeps a 2D context. WebGL renders into its own surface so a
// failed link (or context loss) cannot lock the display out of the ImageData path.
const palette = ['d9d7d2','b9bbbd','cec9bc','ecebe7','243830','232528','b9bbbd',
  '44515a','acb1b5','b37550','333535','e8500a','1a1b1d','1b1b1d','1b1b1d','243830','f2f4f5','a8acb0'].map(hex =>
  [0,2,4].map(i => parseInt(hex.slice(i,i+2),16)));
const COPPER = 9, FERRITE = 10, ORANGE = 11, WELL = 12, WHITE = 16, DIM = 17;
// Each octal digit is a row of three pixels, most significant row first.
// The same 15-bit glyphs and pixel placements feed all three rendering paths.
const font = Object.fromEntries(Object.entries({
  '0':'75557', '1':'26227', '2':'71747', '3':'71717', '4':'55711',
  '5':'74717', '6':'74757', '7':'71111', '8':'75757', '9':'75717',
  T:'72222', X:'55255', S:'74317', B:'65656', Y:'55222', C:'74447',
  H:'55755', Z:'71247', M:'57755', '.':'00002', '%':'51245'
}).map(([ch, rows]) => [ch, parseInt(rows, 8)]));
const oledRuns = [
  { x:2, y:2, text:'TX', state:true, ink:0 },
  { x:1, y:2, text:'STBY', state:false, ink:DIM },
  { x:60, y:2, text:'34C', state:true }, { x:60, y:2, text:'31C', state:false },
  { x:10, y:14, text:'####', sx:3, sy:3 }, { x:60, y:24, text:'HZ' },
  { x:1, y:34, text:'1.0M' }, { x:60, y:34, text:'20%' }
];
const oledGlyphs = oledRuns.flatMap(({x,y,text,sx=1,sy=1,state,ink=WHITE}) =>
  Array.from(text, (ch,i) => ({ x:x+i*4*sx, y, sx, sy, state, ink,
    mask:font[ch], digit:ch === '#' ? i : -1 })));
const heroMasks = hz => Array.from(String(hz).padStart(4), ch => font[ch] || 0);

function oledInk(x, y, digits, wave) {
  const u = Math.floor(y/0.128 + 36), v = Math.floor(x/0.128 + 20);
  if (u < 0 || u >= 72 || v < 0 || v >= 40) return 0;
  if (v === 10) return DIM;
  for (const g of oledGlyphs) {
    if (g.state !== undefined && g.state !== wave) continue;
    const col = Math.floor((u-g.x)/g.sx), row = Math.floor((v-g.y)/g.sy);
    if (col < 0 || col >= 3 || row < 0 || row >= 5) continue;
    const mask = g.digit < 0 ? g.mask : digits[g.digit];
    if (Math.floor(mask / 2**(14-3*row-col)) % 2) return g.ink;
  }
  return wave && u <= 11 && v <= 8 ? ORANGE : 0;
}

// Look through the front face of the window to the actual panel plane.
// Checking both faces of the cap ledge keeps the text behind the aperture
// at grazing angles and as the window, cap and panel separate.
function displayInk(mat,x,y,z,vx,vy,vz,explosion,sliced,digits,wave) {
  if (vz <= 0.001) return 0;
  if (mat === PMMA) {
    if (z < 65.97) return 0;
    const dx = vx/vz, dy = vy/vz, under = z-65;
    if (abs(x-dx*under)>2.75 || abs(y-dy*under)>4.8) return 0;
    for (const plane of [64.95,64.2]) {
      const travel = z-plane+6*explosion;
      if (roundedRect(x-dx*travel,y-dy*travel,3.05,5.1,0.5)>0) return 0;
    }
    const travel = z-64.2+10*explosion;
    x -= dx*travel; y -= dy*travel;
  } else if (z < 64.17) return 0;
  return sliced && x>0 ? 0 : oledInk(x,y,digits,wave);
}

function indexDot(x,y,z,angle) {
  return x*cos(angle)+y*sin(angle) > 5.8 &&
    (y*cos(angle)-x*sin(angle))**2 + (z-13.2)**2 < 0.36;
}

const vertexSource = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

// Local coordinates and dimensions mirror the millimetre SDFs above. Bounds,
// materials, section flags and explosion offsets come directly from parts.
const gpuFields = [
  `float side = -smin(23.0-r,(17.0+z-r)*diag,0.52);
   float bore = min(r-14.15,min(max(1.0-z,r-16.15),max(5.0-z,r-20.0)));
   return max(max(side,-bore),max(-z,z-8.5));`,
  'return tor(r,z-1.4,14.5,0.5);',
  `float disc = max(r-14.0,max((r-z-13.8)*diag,-z));
   return max(min(disc,max(r-15.5,1.75-z)),z-3.16);`,
  'return max(r-12.5,max(3.16-z,z-5.21));',
  'return band(r,z,14.0,16.0,3.16,10.0);',
  'return band(r,z,20.0,23.0,8.5,10.0);',
  `float pcb = max(r-18.0,max(10.0-z,z-11.6));
   if (cutaway) pcb = max(pcb,p.x);
   float qfn = max(max(abs(p.x),abs(p.y))-2.5,max(9.1-z,z-10.0));
   float ferrite = tor(length(p.xy-vec2(0,9)),z-13.6,3.6,2.0);
   float choke = max(length(p.xy+vec2(0,9))-3.0,max(11.6-z,z-16.1));
   float encoder = boxMax(p-vec3(12,0,13.1),vec3(2.5,3,1.5));
   float socket = boxMax(p-vec3(-16.325,0,13.23),vec3(3.675,4.47,1.63));
   float opening = max(p.x+18.0,rect(p.yz-vec2(0,13.23),vec2(3.95,1.18),0.7));
   return min(min(pcb,qfn),min(min(ferrite,choke),min(encoder,max(socket,-opening))));`,
  `float shoulder = smin(r-14.0,(r+z-39.0)*diag,1.65);
   float side = -smin(23.0-r,-shoulder,0.52);
   float outerWall = min(max(side,10.0-z),max(r-20.0,max(5.0-z,z-10.0)));
   float bore = max(r-18.2,min((r+z-35.2)*diag,r-12.0));
   float d = max(max(outerWall,-bore),max(z-58.0,(r+z-71.8)*diag));
   if (z>34.0 && z<54.0) {
     float groove = 36.0+4.0*clamp(floor((z-36.0)/4.0+0.5),0.0,4.0);
     d = max(d,-tor(r,z-groove,14.0,0.4));
   }
   if (p.x>17.0 && z<19.0) {
     float slot = max(abs(p.y)-3.95,abs(z-13.2)-1.7);
     d = max(d,-min(slot,(slot+22.8-r)*diag));
   } else if (p.x< -17.0 && z<19.0) {
     vec2 yz = p.yz-vec2(0,13.2);
     d = max(d,-min(max(p.x+20.0,rect(yz,vec2(6.3,3.5),2.0)),rect(yz,vec2(4.47,1.63),1.0)));
   }
   return d;`,
  `float axial = abs(z-13.2);
   float blank = max(max(r-6.0,axial-1.5),(r+axial-7.2)*diag);
   if (r<5.5 || blank>0.35) return blank;
   float turn = (angleOf(p.xy)-dialAngle)/6.283185307;
   float tooth = 36.0*(fract(turn+0.5)-0.5);
   if (abs(tooth)<1.0) return blank;
   float arc = abs(fract(tooth)-0.5)*1.047197551;
   return max(blank,(r-5.75-arc)*diag);`,
  `float can = max(r-9.15,max(18.2-z,z-52.5));
   can = max(can,max(r-z+9.55,r+z-61.15)*diag);
   return min(can,max(r-3.1,max(17.5-z,z-18.2)));`,
  `float major = 2.5+1.5*clamp((z-52.8)/8.45,0.0,1.0);
   float turn = (z-52.8)/2.1125-angleOf(p.xy)/6.283185307;
   float dz = (turn-floor(turn+0.5))*2.1125;
   float helix = max(tor(r,dz,major,0.33),max(52.8-z,z-61.25));
   return min(helix,min(tor(r,z-52.8,2.5,0.3),tor(r,z-61.25,4.0,0.3)));`,
  'return tor(r,z-56.1,11.5,0.5);',
  `float rim = length(max(vec2(r-10.0,z-62.0),0.0))-4.0;
   float head = max(max(rim,58.0-z),(r-z+44.2)*diag);
   float skirt = max(r-12.0,max(54.0-z,z-58.0));
   float bore = max(r-9.7,z-64.2);
   float seat = rect(p.xy,vec2(4.05,6.05),1.55);
   float pocket = max(64.95-z,min(seat,(seat+65.75-z)*diag));
   float aperture = rect(p.xy,vec2(3.05,5.1),0.5);
   return max(min(head,skirt),-min(bore,min(pocket,aperture)));`,
  'return max(r-9.5,max(61.55-z,z-62.35));',
  `float glass = boxMax(p-vec3(1.81,0,63.575),vec3(5.5,6,0.625));
   float foam = max(rect(p.xy,vec2(3.6,5.8),0.5),max(62.35-z,z-62.95));
   return min(glass,foam);`,
  'return max(rect(p.xy,vec2(4,6),1.5),max(65.0-z,z-66.0));'
];
const glFloat = n => Number.isInteger(n) ? n.toFixed(1) : String(n);
const glColor = id => 'vec3('+palette[id].map(glFloat).join(',')+')/255.0';

function fragmentSource() {
  return `
precision highp float;
uniform vec3 rightAxis, upAxis, viewAxis;
uniform vec2 origin, resolution;
uniform float centerZ, scale, explosion, phase, dialAngle, wheelX;
uniform vec4 digits;
uniform bool cutaway, wave;
const float diag = 0.70710678118;
const vec3 orange = ${glColor(ORANGE)};
float angleOf(vec2 v) {
  if (v.x == 0.0 && v.y == 0.0) return 0.0;
  if (v.x == 0.0) return sign(v.y)*1.570796327;
  return atan(v.y,v.x);
}
float smin(float a,float b,float k) {
  float h = max(k-abs(a-b),0.0);
  return min(a,b)-h*h/(4.0*k);
}
float tor(float r,float z,float major,float minor) { return length(vec2(r-major,z))-minor; }
float band(float r,float z,float a,float b,float lo,float hi) { return max(max(r-b,a-r),max(lo-z,z-hi)); }
float rect(vec2 p,vec2 halfSize,float corner) {
  vec2 q = abs(p)-halfSize+corner;
  return length(max(q,0.0))+min(max(q.x,q.y),0.0)-corner;
}
float boxMax(vec3 p,vec3 halfSize) { vec3 q = abs(p)-halfSize; return max(max(q.x,q.y),q.z); }
${gpuFields.map((body,i) => `float part${i}(vec3 p,float z,float r) { ${body} }`).join('\n')}

// A sample carries distance, material and the hit part's local axial coordinate.
vec3 scene(vec3 p) {
  float r = length(p.xy);
  vec3 hit = vec3(400.0,0.0,0.0);
  float z,d;
  vec2 wheelXY = p.xy-vec2(wheelX,0);
  float wheelR = length(wheelXY);
  ${[7,0,2,12,15,14,13,9,3,4,5,6,8,10,1,11].map(i => {
    const part = parts[i];
    const radial = part.mat === DIAL ? 'wheelR' : 'r';
    const xy = part.mat === DIAL ? 'wheelXY' : 'p.xy';
    return `z = p.z - (${glFloat(part.dz)})*explosion;
    if (max(${radial}-${glFloat(part.r)},max(${glFloat(part.lo)}-z,z-${glFloat(part.hi)})) < hit.x) {
      d = part${i}(vec3(${xy},z),z,${radial});
      ${part.section && part.mat !== BOARD ? 'if (cutaway) d = max(d,p.x);' : ''}
      if (d < hit.x) hit = vec3(d,${glFloat(part.mat)},z);
    }`;
  }).join('\n')}
  return hit;
}
// Float masks stay below 32768, exactly representable in fragment highp.
bool glyph(vec2 uv, vec2 originPx, vec2 sizePx, float mask) {
  vec2 cell = floor((uv-originPx)/sizePx);
  if (any(lessThan(cell,vec2(0))) || cell.x>=3.0 || cell.y>=5.0) return false;
  return mod(floor(mask/exp2(14.0-3.0*cell.y-cell.x)),2.0)>0.5;
}
vec3 oledColor(vec2 xy,vec3 glass) {
  vec2 uv = floor(xy.yx/0.128+vec2(36,20));
  if (any(lessThan(uv,vec2(0))) || uv.x>=72.0 || uv.y>=40.0) return glass;
  if (uv.y==10.0) return ${glColor(DIM)};
  ${oledGlyphs.map(g => {
    const state = g.state === undefined ? '' : g.state ? 'wave && ' : '!wave && ';
    const mask = g.digit < 0 ? glFloat(g.mask) : 'digits['+g.digit+']';
    return `if (${state}glyph(uv,vec2(${g.x},${g.y}),vec2(${g.sx},${g.sy}),${mask})) return ${g.ink ? glColor(g.ink) : 'glass'};`;
  }).join('\n')}
  return wave && uv.x<=11.0 && uv.y<=8.0 ? orange : glass;
}
vec3 displayColor(vec3 p,float z,bool windowFace,vec3 glass) {
  if (viewAxis.z<=0.001) return glass;
  vec2 xy = p.xy;
  if (windowFace) {
    if (z<65.97) return glass;
    vec2 slope = viewAxis.xy/viewAxis.z;
    if (any(greaterThan(abs(xy-slope*(z-65.0)),vec2(2.75,4.8)))) return glass;
    vec2 ledge = xy-slope*(z-64.95+6.0*explosion);
    if (rect(ledge,vec2(3.05,5.1),0.5)>0.0 ||
        rect(ledge-0.75*slope,vec2(3.05,5.1),0.5)>0.0) return glass;
    xy -= slope*(z-64.2+10.0*explosion);
  } else if (z<64.17) return glass;
  return cutaway && xy.x>0.0 ? glass : oledColor(xy,glass);
}
vec3 surface(vec3 p,vec3 hit) {
  float e = 0.032;
  vec2 h = vec2(e,-e);
  vec3 g = h.xyy*scene(p+h.xyy).x+h.yyx*scene(p+h.yyx).x+
           h.yxy*scene(p+h.yxy).x+h.xxx*scene(p+h.xxx).x;
  vec3 n = g/max(length(g),0.000001);
  float occlusion = 0.0;
  for (int i=0; i<3; i++) {
    float reach = 0.6*exp2(float(i)*1.5);
    occlusion += max(0.0,1.0-scene(p+n*reach).x/reach)*0.16;
  }
  vec3 key = vec3(0.23,0.71,-0.665);
  vec3 halfDir = normalize(key+viewAxis+vec3(0.00001));
  float facing = clamp(dot(n,viewAxis),0.0,1.0);
  float rim = pow(1.0-facing,3.0);
  float light = 0.38+0.54*max(dot(n,key),0.0)
    +0.20*max(dot(n,vec3(-0.83,0.1,-0.55)),0.0)
    +0.23*max(dot(n,vec3(0.1,0.53,0.84)),0.0)+0.12*rim;
  float mat = hit.y, z = hit.z;
  if (mat == 4.0 && (z>11.75 || z<9.95)) {
    mat = p.x < -12.0 ? 8.0 : 10.0;
    if (p.y>4.0 && abs(p.x)<6.0 && cos(9.0*angleOf(p.xy-vec2(0,9)))>0.3) mat = 9.0;
  }
  if (mat == 7.0 && (z<19.1 || z>51.4)) mat = 8.0;
  vec3 base = ${glColor(POLYMER)};
  ${palette.slice(1,11).map((_,i) => `if (mat == ${glFloat(i+1)}) base = ${glColor(i+1)};`).join('\n')}
  float spec = pow(max(dot(n,halfDir),0.0),32.0);
  if (mat == 0.0) {
    light += 0.016*(fract(sin(dot(floor(vec3(p.xy,z)*4.0),vec3(1.17,5.13,7.31)))*4375.5)-0.5);
  } else if (mat == 1.0) {
    float radial = abs(dot(p.xy,halfDir.xy))/max(0.001,length(p.xy)*length(halfDir.xy));
    light += 0.30*pow(min(radial,1.0),12.0)*abs(n.z)+0.025*cos(length(p.xy)*6.0);
  }
  vec3 color = base*light + vec3(spec*(mat==1.0 || mat==6.0 || mat==8.0 || mat==9.0 ? 0.38 : 0.05));
  color *= 1.0-occlusion;
  if (mat==${glFloat(DIAL)}) {
    vec2 q = p.xy-vec2(wheelX,0);
    vec2 axis = vec2(cos(dialAngle),sin(dialAngle));
    if (dot(q,axis)>5.8 && length(vec2(dot(q,vec2(-axis.y,axis.x)),z-13.2))<0.6) color = orange;
  }
  if (mat==${glFloat(CARRIER)}) color = ${glColor(CARRIER)}*light;
  if (mat==${glFloat(PMMA)} || mat==${glFloat(OLED)}) {
    color = ${glColor(PMMA)}+vec3(0.025*rim+0.19*spec);
    if (n.z>0.8) color = displayColor(p,z,mat==${glFloat(PMMA)},color);
  }
  if (mat==0.0 && z>=64.17 && z<65.0 && abs(p.x)<4.1 && abs(p.y)<6.1)
    color = vec3(0.102)*light;
  if (mat==0.0 && p.x>17.0 && length(p.xy)<22.85 && abs(p.y)<4.1 && abs(z-13.2)<1.85)
    color = vec3(0.102)*light;
  if (mat==3.0 && wave) color = orange*(1.08+0.18*facing);
  if (cutaway && abs(p.x)<0.08 && n.x>0.95 && hit.y!=7.0 && hit.y!=8.0) {
    float hatch = smoothstep(0.65,0.85,cos((p.y+z)*2.6));
    color = mix(base*0.69,orange,0.22+0.65*hatch);
  }
  return color;
}

// Clip to a finite slab before tracing each thin toroidal rim. The solid
// hit limits the interval, including for edge-on rings and the light halo.
float ringCoverage(vec3 o,float limit,float z,float radius,float width) {
  vec3 dir = -viewAxis;
  float t = -160.0, end = limit;
  if (abs(dir.z)>0.00001) {
    float a = (z-width-o.z)/dir.z, b = (z+width-o.z)/dir.z;
    t = max(t,min(a,b)); end = min(end,max(a,b));
  } else if (abs(o.z-z)>width) return 0.0;
  float radial = dot(dir.xy,dir.xy);
  if (radial>0.000001) {
    float b = dot(o.xy,dir.xy);
    float c = dot(o.xy,o.xy)-(radius+width)*(radius+width);
    float disc = b*b-radial*c;
    if (disc<0.0) return 0.0;
    float root = sqrt(disc);
    t = max(t,(-b-root)/radial); end = min(end,(-b+root)/radial);
  }
  float nearest = width;
  for (int i=0; i<36; i++) {
    if (t>end) break;
    vec3 q = o+dir*t;
    float d = length(vec2(length(q.xy)-radius,q.z-z));
    nearest = min(nearest,d);
    if (d<width*0.08 || t==end) break;
    t = min(end,t+max(width*0.12,d*0.8));
  }
  return 1.0-smoothstep(0.0,width,nearest);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y)-0.5;
  vec2 uv = (px-origin)/scale;
  vec3 o = rightAxis*uv.x-upAxis*uv.y+vec3(0,0,centerZ);
  vec2 v = (px+0.5)/resolution-0.5;
  vec3 color = ${glColor(WELL)}+vec3(0.034*exp(-5.0*dot(v,v))-0.014);
  // Conservative box entry/exit in world space; parallel rays stay finite.
  vec3 dir = -viewAxis;
  vec3 safe = vec3(dir.x<0.0?-1.0:1.0,dir.y<0.0?-1.0:1.0,dir.z<0.0?-1.0:1.0)*max(abs(dir),vec3(0.000001));
  vec3 a = (vec3(-23.1,-23.1,-46.0*explosion-0.1)-o)/safe;
  vec3 b = (vec3(max(23.1,wheelX+6.1),23.1,66.1+64.0*explosion)-o)/safe;
  vec3 low = min(a,b), high = max(a,b);
  float t = max(low.x,max(low.y,low.z)), end = min(high.x,min(high.y,high.z));
  float limit = 160.0;
  for (int i=0; i<160; i++) {
    if (t>end) break;
    vec3 p = o+dir*t;
    vec3 hit = scene(p);
    if (hit.x<0.022) { limit=t; color=surface(p,hit); break; }
    t += hit.x;
  }
  if (wave) {
    float glow = ringCoverage(o,limit,9.25-10.0*explosion,23.0,2.8);
    color += orange*0.23*glow*glow;
    for (int i=0; i<4; i++) {
      float age = fract(phase+float(i)*0.25);
      float coverage = ringCoverage(o,limit,-1.1-28.0*age-32.0*explosion,12.8+4.5*age,0.29+0.7/scale);
      color = mix(color,orange,coverage*(0.76-0.49*age));
    }
  }
  gl_FragColor = vec4(color,1.0);
}`;
}

function createStudioGL(surface) {
  const gl = surface?.getContext?.('webgl',{ alpha:false, antialias:false, depth:false, stencil:false });
  if (!gl) return null;
  const shaders = [];
  let program, buffer;
  function destroy() {
    gl.useProgram(null);
    if (buffer) gl.deleteBuffer(buffer);
    if (program) gl.deleteProgram(program);
    for (const shader of shaders) gl.deleteShader(shader);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  try {
    program = gl.createProgram();
    function attach(type,source) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    attach(gl.VERTEX_SHADER,vertexSource);
    attach(gl.FRAGMENT_SHADER,fragmentSource());
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program,'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    const u = {};
    for (const name of ['resolution','origin','rightAxis','upAxis','viewAxis','centerZ','scale','explosion','phase','wave','cutaway','dialAngle','wheelX','digits']) {
      u[name] = gl.getUniformLocation(program,name);
    }
    return { gl, surface, u, destroy };
  } catch {
    destroy();
    return null;
  }
}

const HERO_YAW = 64 * RAD, HERO_PITCH = 19 * RAD;
const validMode = mode => mode === 'assembled' || mode === 'exploded' || mode === 'cutaway';

export function createAsciiDeviceViewer(preElement, options = {}) {
  const pre = preElement;
  const doc = pre?.ownerDocument;
  const win = doc?.defaultView ?? globalThis.window ?? globalThis;
  const raf = win?.requestAnimationFrame?.bind(win);
  const cancel = win?.cancelAnimationFrame?.bind(win);
  const canvas = options.canvasElement, overlay = options.overlayElement;
  const interaction = options.interactionElement ?? pre;
  let renderStyle = canvas && options.renderStyle === 'shaded' ? 'shaded' : 'ascii';
  let display, overlayContext, gpu, gpuTried = false, pixels;
  let dpr = 1, labelSize = 11, labelBand = 0;
  let overlayDirty = true;
  let mode = validMode(options.mode) ? options.mode : 'assembled';
  let wave = !!options.wave, autoRotate = options.autoRotate !== false;
  let prfHz = Number.isFinite(options.prfHz) && options.prfHz > 0 ? snapPrf(options.prfHz) : 1000;
  let digits = heroMasks(prfHz), targetAngle = detentAngle(prfHz), dialAngle = targetAngle;
  let dialPress = 0, pressAge = Infinity, wheelX = 18;
  let cellWidth, cellHeight, downX, downY, downTime, travel;
  let yaw = HERO_YAW, pitch = HERO_PITCH, yawSpeed = 0, pitchSpeed = 0;
  let explosion = +(mode === 'exploded'), phase = 0;
  let pointer = null, lastX = 0, lastY = 0, lastMove = 0;
  let cols = 0, rows = 0, aspect = 0.5, disposed = false, frame = null, lastFrame = null;
  let nextFrameTime = 0;
  let grid = new Uint16Array(0), depth = new Float32Array(0), owner = new Int8Array(0);
  const decoder = typeof TextDecoder === 'function' ? new TextDecoder('utf-16le') : null;
  let rx, ry, rz, ux, uy, uz, vx, vy, vz, cx, cy, scale, centerZ;
  const top = [2, 6, 9], bottom = [3, 7, 12];
  const callX = new Int32Array(parts.length), callY = new Int32Array(parts.length);
  const anchorX = new Int32Array(parts.length), anchorY = new Int32Array(parts.length);
  const anchorScore = new Float64Array(parts.length);
  const labelZ = id => (parts[id].lo + parts[id].hi)/2 + parts[id].dz*explosion - centerZ;

  function notify() {
    options.onStateChange?.({ yawDeg: yaw/RAD, pitchDeg: pitch/RAD, mode, wave, autoRotate, renderStyle, prfHz });
  }

  function camera() {
    const sy = sin(yaw), co = cos(yaw), sp = sin(pitch), cp = cos(pitch);
    vx = sy*cp; vy = sp; vz = -co*cp;
    // Roll the camera slightly so the long axis reads diagonally across the page.
    const roll = 0.27, cr = cos(roll), sr = sin(roll);
    rx = cr*co + sr*sy*sp; ry = -sr*cp; rz = cr*sy - sr*co*sp;
    ux = sr*co - cr*sy*sp; uy = cr*cp; uz = sr*sy + cr*co*sp;
    wheelX = 18 + 14*explosion - 0.85*dialPress;
    centerZ = 33 + 6*explosion;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const radialX = Math.hypot(rx,ry), radialY = Math.hypot(ux,uy);
    const count = wave ? bounds.length : parts.length;
    for (let i = 0; i < count; i++) {
      const p = bounds[i], mid = (p.lo+p.hi)/2+p.dz*explosion-centerZ, half = (p.hi-p.lo)/2;
      const w = half*abs(rz) + p.r*radialX, h = half*abs(uz) + p.r*radialY;
      const x = p.mat === DIAL ? wheelX : 0;
      const px = mid*rz+x*rx, py = mid*uz+x*ux;
      x0 = min(x0,px-w); x1 = max(x1,px+w);
      y0 = min(y0,py-h); y1 = max(y1,py+h);
    }
    const ranks = labelRanks();
    const margin = (renderStyle === 'shaded' ? labelBand : min(rows*0.32, ranks+1.6))*explosion;
    scale = max(0.001,min(max(1,cols-2)*0.96/(x1-x0), max(1,rows-2*margin-1)*0.95/((y1-y0)*aspect)));
    cx = (cols-1)/2 - (x0+x1)*0.5*scale;
    cy = (rows-1)/2 + (y0+y1)*0.5*scale*aspect;
  }

  function tracePart(p,sliced,ox,oy,oz,lo,hi,radius,radial,far) {
    let near = -Infinity;
    if (abs(vz) > 1e-8) {
      const t0 = (oz-lo)/vz, t1 = (oz-hi)/vz;
      near = min(t0,t1); far = min(far,max(t0,t1));
    } else if (oz < lo || oz > hi) return Infinity;
    const c = ox*ox+oy*oy-radius*radius;
    if (radial > 1e-10) {
      const dot = ox*vx+oy*vy, discriminant = dot*dot-radial*c;
      if (discriminant < 0) return Infinity;
      const root = sqrt(discriminant);
      near = max(near,(dot-root)/radial); far = min(far,(dot+root)/radial);
    } else if (c > 0) return Infinity;
    // Clip the ray to the part's finite cylinder before sphere tracing it.
    for (let step = 0, t = near; t < far && step < 120; step++) {
      const d = field(p,sliced,ox-vx*t,oy-vy*t,oz-vz*t,dialAngle);
      if (d < 0.022) return t;
      t += d;
    }
    return Infinity;
  }

  function drawPart(p, id) {
    const offset = p.dz*explosion, lo = p.lo-0.09, hi = p.hi+0.09, radius = p.r+0.09;
    const mid = (lo+hi)/2+offset-centerZ, half = (hi-lo)/2;
    const w = (abs(rz)*half + Math.hypot(rx,ry)*radius)*scale;
    const h = (abs(uz)*half + Math.hypot(ux,uy)*radius)*scale*aspect;
    const x = p.mat === DIAL ? wheelX : 0;
    const px = cx+(rx*x+rz*mid)*scale, py = cy-(ux*x+uz*mid)*scale*aspect;
    const left = max(0,Math.ceil(px-w)), right = min(cols-1,Math.floor(px+w));
    const first = max(0,Math.ceil(py-h)), last = min(rows-1,Math.floor(py+h));
    const radial = vx*vx+vy*vy, sliced = mode === 'cutaway' && p.section;
    const footprint = clamp(0.45/(scale*aspect),0.12,1.35);
    for (let row = first; row <= last; row++) {
      const v = (cy-row)/(scale*aspect), u = (left-cx)/scale;
      let ox = rx*u+ux*v-x, oy = ry*u+uy*v, oz = rz*u+uz*v+centerZ-offset;
      for (let col = left; col <= right; col++,ox+=rx/scale,oy+=ry/scale,oz+=rz/scale) {
        const index = row*(cols+1)+col;
        const t = tracePart(p,sliced,ox,oy,oz,lo,hi,radius,radial,depth[index]);
        if (t === Infinity) continue;
        depth[index] = t; owner[index] = id;
        if (renderStyle === 'ascii') grid[index] = shade(p,sliced,ox-vx*t,oy-vy*t,oz-vz*t,
          vx,vy,vz,wave,footprint,dialAngle,explosion,digits);
      }
    }
  }

  function waves() {
    // Thin propagating rims are sampled in screen space and share the solid depth buffer.
    const segments = clamp(Math.ceil(scale*90),32,420);
    for (let k = 0; k < 4; k++) {
      const age = ((phase+k/4)%1), z = -1.1-28*age-32*explosion-centerZ;
      const radius = 12.8+4.5*age, ink = age < 0.32 ? 43 : age < 0.68 ? 58 : 46;
      for (let i = 0; i < segments; i++) {
        const angle = TAU*i/segments, x = radius*cos(angle), y = radius*sin(angle);
        const col = Math.round(cx+scale*(rx*x+ry*y+rz*z));
        const row = Math.round(cy-scale*aspect*(ux*x+uy*y+uz*z));
        if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
        const index = row*(cols+1)+col, t = -(vx*x+vy*y+vz*z);
        if (t < depth[index]) { grid[index] = ink; depth[index] = t; }
      }
    }
  }

  function labelRanks() {
    return cols >= 54 ? 1 : cols >= 35 ? 2 : 3;
  }

  function placeLabels(ids, above) {
    const ranks = labelRanks(), slots = Math.ceil(3/ranks);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[rz < 0 ? ids.length-1-i : i], length = parts[id].label.length;
      const rank = i % ranks, slot = Math.floor(i/ranks);
      const start = Math.floor(slot*cols/slots), end = Math.floor((slot+1)*cols/slots);
      if (end-start < length || rows < ranks*2+2) { callX[id] = -1; continue; }
      const axialX = Math.round(cx+rz*labelZ(id)*scale);
      callX[id] = clamp(axialX-2,start,end-length);
      callY[id] = above ? ranks-1-rank : rows-ranks+rank;
      anchorX[id] = clamp(axialX,0,cols-1);
      anchorY[id] = clamp(Math.round(cy-uz*labelZ(id)*scale*aspect),ranks,rows-1-ranks);
    }
  }

  function leaders(ids) {
    for (const id of ids) {
      const col = callX[id], row = callY[id];
      if (col < 0) continue;
      const dx = col-anchorX[id], dy = row-anchorY[id];
      const steps = max(abs(dx),abs(dy));
      for (let i = 1; i < steps; i++) {
        const x = Math.round(anchorX[id]+dx*i/steps), y = Math.round(anchorY[id]+dy*i/steps);
        const index = y*(cols+1)+x;
        if (grid[index] === 32) grid[index] = abs(dx) > 2*abs(dy) ? 9472 : abs(dy) > 2*abs(dx) ? 9474 : dx*dy > 0 ? 9586 : 9585;
      }
    }
  }

  function labels() {
    placeLabels(top,true); placeLabels(bottom,false);
    anchorScore.fill(Infinity);
    // Attach to a visible pixel of each actual component, including at oblique angles.
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const id = owner[row*(cols+1)+col];
        if (id < 0 || !parts[id].label || callX[id] < 0) continue;
        const score = (col-callX[id])**2 + ((row-callY[id])/aspect)**2;
        if (score < anchorScore[id]) {
          anchorScore[id] = score; anchorX[id] = col; anchorY[id] = row;
        }
      }
    }
    leaders(top); leaders(bottom);
    for (let id = 0; id < parts.length; id++) {
      const label = parts[id].label;
      if (!label || callX[id] < 0) continue;
      const index = callY[id]*(cols+1)+callX[id];
      for (let i = 0; i < label.length; i++) grid[index+i] = label.charCodeAt(i);
    }
  }

  function clearOverlay() {
    if (overlayContext && overlayDirty) {
      overlayContext.clearRect(0,0,overlay.width,overlay.height);
      overlayDirty = false;
    }
  }

  function drawOverlay() {
    clearOverlay();
    if (!overlayContext || mode !== 'exploded' || explosion <= 0.93) return;
    const ctx = overlayContext;
    // Each attachment is on the component's near cylindrical wall. Project it
    // with the same transform as the rays, including the animated world offset.
    const radial = Math.hypot(vx,vy) || 1;
    function projectAnchor(id) {
      const [r,z] = parts[id].anchor;
      const x = r*vx/radial, y = r*vy/radial, mid = z+parts[id].dz*explosion-centerZ;
      return { text:parts[id].label.slice(3), x:cx+0.5+scale*(rx*x+ry*y+rz*mid),
        y:cy+0.5-scale*(ux*x+uy*y+uz*mid) };
    }
    ctx.font = labelSize+'px "Berkeley Mono", monospace';
    ctx.lineWidth = dpr;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const slot = cols/3;
    for (const above of [true,false]) {
      const group = (above ? top : bottom).map(projectAnchor).sort((a,b) => a.x-b.x);
      group.forEach((anchor,i) => {
        const x = (i+0.5)*slot;
        const y = above ? labelSize : rows-labelSize;
        const end = y+(above ? 0.68 : -0.68)*labelSize;
        ctx.strokeStyle = 'rgba(217,215,210,0.62)';
        ctx.beginPath();
        ctx.moveTo(anchor.x,anchor.y);
        ctx.lineTo(x,end);
        ctx.stroke();
        ctx.fillStyle = '#E8500A';
        ctx.fillRect(anchor.x-dpr,anchor.y-dpr,2*dpr,2*dpr);
        ctx.fillStyle = '#D9D7D2';
        ctx.fillText(anchor.text,x,y,slot*0.94);
      });
    }
    overlayDirty = true;
  }

  function prepareStudio() {
    display ??= canvas.getContext('2d',{ alpha:false });
    if (!gpuTried) {
      gpuTried = true;
      try { gpu = createStudioGL(doc?.createElement?.('canvas')); }
      catch { gpu = null; } // Some browsers throw when WebGL is disabled.
    }
    if (gpu && gpu.gl.isContextLost()) {
      gpu.destroy();
      gpu = null;
    }
  }

  function drawShaded() {
    prepareStudio();
    if (!display) return;
    if (!gpu) { drawSoftware(); return; }
    const { gl, surface, u } = gpu;
    if (surface.width !== cols) surface.width = cols;
    if (surface.height !== rows) surface.height = rows;
    gl.viewport(0,0,cols,rows);
    gl.uniform2f(u.resolution,cols,rows);
    gl.uniform2f(u.origin,cx,cy);
    gl.uniform3f(u.rightAxis,rx,ry,rz);
    gl.uniform3f(u.upAxis,ux,uy,uz);
    gl.uniform3f(u.viewAxis,vx,vy,vz);
    gl.uniform1f(u.centerZ,centerZ);
    gl.uniform1f(u.scale,scale);
    gl.uniform1f(u.explosion,explosion);
    gl.uniform1f(u.phase,phase);
    gl.uniform1f(u.dialAngle,dialAngle);
    gl.uniform1f(u.wheelX,wheelX);
    gl.uniform4f(u.digits,...digits);
    gl.uniform1i(u.wave,+wave);
    gl.uniform1i(u.cutaway,+(mode === 'cutaway'));
    gl.drawArrays(gl.TRIANGLES,0,3);
    display.drawImage(surface,0,0);
  }

  function occlusionAt(x,y,z,nx,ny,nz) {
    let occlusion = 0;
    for (const reach of [0.75,3.5]) {
      const px = x+nx*reach, py = y+ny*reach, pz = z+nz*reach, r = sqrt(px*px+py*py);
      let nearest = reach;
      for (const part of parts) {
        const localZ = pz-part.dz*explosion;
        const localX = part.mat === DIAL ? px-wheelX : px;
        const radial = part.mat === DIAL ? Math.hypot(localX,py) : r;
        if (max(radial-part.r,part.lo-localZ,localZ-part.hi) >= nearest) continue;
        nearest = min(nearest,field(part,mode === 'cutaway' && part.section,localX,py,localZ,dialAngle));
      }
      occlusion += 0.2*clamp(1-nearest/reach,0,1);
    }
    return 1-occlusion;
  }

  function paintSurface(part,x,y,z,index,hx,hy,hz) {
    const sliced = mode === 'cutaway' && part.section;
    normalAt(part,sliced,x,y,z,normal,dialAngle);
    const nx = normal[0], ny = normal[1], nz = normal[2];
    let mat = part.mat;
    if (mat === BOARD && (z>11.75 || z<9.95)) {
      mat = x < -12 ? STEEL : FERRITE;
      if (y>4 && abs(x)<6 && cos(9*Math.atan2(y-9,x))>0.3) mat = COPPER;
    }
    if (mat === BATTERY && (z<19.1 || z>51.4)) mat = STEEL;
    const facing = clamp(nx*vx+ny*vy+nz*vz,0,1);
    let light = 0.38+0.54*max(0,0.23*nx+0.71*ny-0.665*nz)
      +0.20*max(0,-0.83*nx+0.1*ny-0.55*nz)+0.23*max(0,0.1*nx+0.53*ny+0.84*nz)
      +0.12*(1-facing)**3;
    if (mat === POLYMER) {
      const noise = sin(Math.floor(x*4)*1.17+Math.floor(y*4)*5.13+Math.floor(z*4)*7.31)*4375.5;
      light += 0.016*(noise-Math.floor(noise)-0.5);
    } else if (mat === ALUMINUM) {
      const r = Math.hypot(x,y);
      const radial = abs(x*hx+y*hy)/max(0.001,r*Math.hypot(hx,hy));
      light += 0.30*radial**12*abs(nz)+0.025*cos(r*6);
    }
    const ao = occlusionAt(part.mat === DIAL ? x+wheelX : x,y,z+part.dz*explosion,nx,ny,nz);
    const metal = mat === ALUMINUM || mat === DIAL || mat === STEEL || mat === COPPER;
    const spec = 255*(metal ? 0.38 : 0.05)*max(0,nx*hx+ny*hy+nz*hz)**32;
    const section = sliced && abs(x)<0.08 && nx>0.95;
    const hatch = section ? 0.22+0.65*clamp((cos((y+z)*2.6)-0.65)/0.2,0,1) : 0;
    const screen = mat === OLED || mat === PMMA;
    const ink = screen && nz > 0.8 && displayInk(mat,x,y,z,vx,vy,vz,explosion,sliced,digits,wave);
    const dot = mat === DIAL && indexDot(x,y,z,dialAngle);
    const pocket = part.sdf === cap && z>=64.17 && z<65 && abs(x)<4.1 && abs(y)<6.1;
    const slot = part.sdf === body && x>17 && Math.hypot(x,y)<22.85 && abs(y)<4.1 && abs(z-13.2)<1.85;
    for (let ch=0; ch<3; ch++) {
      const base = palette[mat][ch], orange = palette[ORANGE][ch];
      let color = (base*light+spec)*ao;
      if (wave && mat === GLASS) color = orange*(1.08+0.18*facing);
      if (slot || pocket) color = 26*light;
      if (dot) color = orange;
      if (screen) color = ink ? palette[ink][ch] : base + 6.375*(1-facing)**3 + 48.45*max(0,nx*hx+ny*hy+nz*hz)**32;
      if (section) color = base*0.69*(1-hatch)+orange*hatch;
      pixels.data[index+ch] = color;
    }
  }

  // Rasterize a projected circular stroke into the software color buffer.
  // Interpolate camera depth per segment, with coverage in backing pixels.
  function softwareRing(z,radius,width,opacity,halo) {
    const segments = clamp(Math.ceil(radius*scale*1.7),32,720);
    const stroke = max(0.75,width*scale);
    let ax,ay,at;
    for (let i=0; i<=segments; i++) {
      const angle = TAU*i/segments, x = radius*cos(angle), y = radius*sin(angle);
      const bx = cx+scale*(rx*x+ry*y+rz*z), by = cy-scale*(ux*x+uy*y+uz*z);
      const bt = -(vx*x+vy*y+vz*z);
      if (i) {
        const dx = bx-ax, dy = by-ay, len2 = dx*dx+dy*dy || 1;
        const left = max(0,Math.ceil(min(ax,bx)-stroke)), right = min(cols-1,Math.floor(max(ax,bx)+stroke));
        const first = max(0,Math.ceil(min(ay,by)-stroke)), last = min(rows-1,Math.floor(max(ay,by)+stroke));
        for (let row=first; row<=last; row++) for (let col=left; col<=right; col++) {
          const u = clamp(((col-ax)*dx+(row-ay)*dy)/len2,0,1);
          const depthIndex = row*(cols+1)+col;
          if (at+(bt-at)*u > depth[depthIndex]+(halo ? width : 0)) continue;
          const distance = Math.hypot(col-ax-u*dx,row-ay-u*dy);
          if (distance >= stroke) continue;
          const coverage = opacity*(1-distance/stroke)**(halo ? 2 : 1);
          const index = row*cols+col;
          ringMask[index] = max(ringMask[index],coverage);
        }
      }
      ax=bx; ay=by; at=bt;
    }
    // Resolve once so joints and overlapping segments have uniform opacity.
    for (let i=0; i<ringMask.length; i++) {
      const coverage = ringMask[i];
      if (!coverage) continue;
      for (let ch=0; ch<3; ch++) {
        const j = i*4+ch;
        pixels.data[j] += coverage*(palette[ORANGE][ch]-(halo ? 0 : pixels.data[j]));
      }
      ringMask[i] = 0;
    }
  }

  let ringMask;
  function drawSoftware() {
    if (pixels?.width !== cols || pixels?.height !== rows) {
      pixels = display.createImageData(cols,rows);
      const length = (cols+1)*rows;
      depth = new Float32Array(length);
      owner = new Int8Array(length);
      ringMask = null;
    }
    depth.fill(Infinity); owner.fill(-1);
    drawPart(parts[7],7);
    for (let i=0; i<parts.length; i++) if (i!==7) drawPart(parts[i],i);
    const h = Math.hypot(vx+0.23,vy+0.71,vz-0.665) || 1;
    const hx = (vx+0.23)/h, hy = (vy+0.71)/h, hz = (vz-0.665)/h;
    for (let row=0; row<rows; row++) {
      const v = (cy-row)/scale, bgY = ((row+0.5)/rows-0.5)**2;
      for (let col=0; col<cols; col++) {
        const j = row*(cols+1)+col, i = (row*cols+col)*4;
        if (owner[j]<0) {
          const d = ((col+0.5)/cols-0.5)**2+bgY;
          const tone = 255*(0.034*Math.exp(-5*d)-0.014);
          for (let ch=0; ch<3; ch++) pixels.data[i+ch] = palette[WELL][ch]+tone;
        } else {
          const u = (col-cx)/scale, t = depth[j], p = parts[owner[j]];
          paintSurface(p,rx*u+ux*v-vx*t-(p.mat === DIAL ? wheelX : 0),ry*u+uy*v-vy*t,
            rz*u+uz*v+centerZ-vz*t-p.dz*explosion,i,hx,hy,hz);
        }
        pixels.data[i+3] = 255;
      }
    }
    if (wave) {
      ringMask ??= new Float32Array(rows*cols);
      softwareRing(9.25-10*explosion-centerZ,23,2.8,0.23,true);
      for (let k=0; k<4; k++) {
        const age = (phase+k/4)%1;
        softwareRing(-1.1-28*age-32*explosion-centerZ,12.8+4.5*age,0.29+0.7/scale,0.76-0.49*age,false);
      }
    }
    display.putImageData(pixels,0,0);
  }

  function render() {
    if (!pre || !cols || !rows || disposed) return;
    camera();
    if (renderStyle === 'shaded') {
      drawShaded();
      drawOverlay();
      return;
    }
    grid.fill(32); depth.fill(Infinity); owner.fill(-1);
    // Body first provides early depth rejection for the internal stack.
    drawPart(parts[7],7);
    for (let i = 0; i < parts.length; i++) if (i !== 7) drawPart(parts[i],i);
    if (wave) waves();
    if (mode === 'exploded' && explosion > 0.93) labels();
    for (let i = cols; i < grid.length; i += cols+1) grid[i] = 10;
    if (decoder) pre.textContent = decoder.decode(grid);
    else {
      let out = '';
      for (let i = 0; i < grid.length; i += 4096) out += String.fromCharCode(...grid.subarray(i,i+4096));
      pre.textContent = out;
    }
  }

  function active() {
    return (pointer === null && (autoRotate || yawSpeed !== 0 || pitchSpeed !== 0)) || wave ||
      explosion !== +(mode === 'exploded') || dialAngle !== targetAngle || pressAge !== Infinity;
  }

  function schedule() {
    if (!disposed && cols && rows && raf && frame === null) frame = raf(tick);
  }

  function tick(now) {
    frame = null;
    if (disposed || !cols || !rows) return;
    const interval = 1000/(renderStyle === 'shaded' ? 60 : 32);
    if (lastFrame === null || now-nextFrameTime >= interval) nextFrameTime = now;
    if (now+0.5 < nextFrameTime) { schedule(); return; }
    const dt = clamp((lastFrame === null ? interval : now-lastFrame)/1000,0,0.08);
    nextFrameTime += interval;
    lastFrame = now;
    let moved = false;
    if (pointer === null && (yawSpeed || pitchSpeed || autoRotate)) {
      yaw += dt*(yawSpeed + (autoRotate ? 0.085 : 0));
      pitch = clamp(pitch+dt*pitchSpeed,-1.44,1.44);
      yawSpeed *= Math.exp(-4.8*dt); pitchSpeed *= Math.exp(-4.8*dt);
      if (abs(yawSpeed) < 0.004) yawSpeed = 0;
      if (abs(pitchSpeed) < 0.004) pitchSpeed = 0;
      moved = true;
    }
    const goal = +(mode === 'exploded');
    explosion += (goal-explosion)*(1-Math.exp(-7.5*dt));
    if (abs(goal-explosion) < 0.003) explosion = goal;
    dialAngle += (targetAngle-dialAngle)*(1-Math.exp(-16*dt));
    if (abs(targetAngle-dialAngle) < 0.001) dialAngle = targetAngle;
    if (pressAge !== Infinity) {
      pressAge += dt;
      const rebound = max(0,pressAge-0.05);
      dialPress = pressAge < 0.05 ? sin(pressAge/0.05*PI/2) : Math.exp(-24*rebound)*cos(26*rebound);
      if (pressAge >= 0.32) { dialPress = 0; pressAge = Infinity; }
    }
    if (wave) phase = (phase+dt*(0.39+0.065*Math.log10(prfHz/10)))%1;
    render();
    if (moved) notify();
    if (active()) schedule(); else lastFrame = null;
  }

  function redraw() {
    if (raf) schedule(); else render();
  }

  function styleOf(element) {
    if (!element || (win.Element && !(element instanceof win.Element))) return null;
    return win.getComputedStyle?.(element);
  }

  function space(el, axis, computed) {
    if (!el) return undefined;
    const horizontal = axis === 'width';
    const client = el[horizontal ? 'clientWidth' : 'clientHeight'];
    const rect = el.getBoundingClientRect?.();
    const size = client > 0 ? client : rect?.[axis] ?? client;
    if (!Number.isFinite(size)) return undefined;
    const start = horizontal ? 'Left' : 'Top', end = horizontal ? 'Right' : 'Bottom';
    const padding = (parseFloat(computed?.['padding'+start]) || 0) + (parseFloat(computed?.['padding'+end]) || 0);
    return max(0,size-padding);
  }

  let usedParentHeight = false, previousTextHeight = 0;
  const intrinsicStyles = [];
  function targetSpace(axis,element) {
    for (const candidate of [interaction, element?.parentElement, pre?.parentElement]) {
      if (!candidate || candidate === element) continue;
      const size = space(candidate,axis,styleOf(candidate));
      if (size) return size;
    }
  }

  function sizeCanvas(element,w,h) {
    if (!element || (element.width === w && element.height === h)) return;
    // A bare canvas takes its CSS size from its backing store. Pin only axes
    // that actually follow the bitmap, so DPR resizing cannot feed back into layout.
    const oldW = element.clientWidth, oldH = element.clientHeight;
    const style = styleOf(element), cssW = style?.width, cssH = style?.height;
    if (element.width !== w) element.width = w;
    if (element.height !== h) element.height = h;
    for (const [axis,before,after,css] of [
      ['width',oldW,element.clientWidth,cssW], ['height',oldH,element.clientHeight,cssH]
    ]) {
      if (before > 0 && after !== before && css && element.style) {
        intrinsicStyles.push([element,axis,element.style[axis],css]);
        element.style[axis] = css;
      }
    }
  }

  function resize() {
    if (disposed || !pre) return;
    overlayContext ??= overlay?.getContext('2d');
    if (renderStyle === 'ascii') clearOverlay();
    if (canvas) {
      const shaded = renderStyle === 'shaded';
      pre.hidden = shaded;
      canvas.hidden = !shaded;
      if (overlay) overlay.hidden = !shaded;
      pre.setAttribute?.('aria-hidden',String(shaded));
      canvas.setAttribute?.('aria-hidden',String(!shaded));
      if (shaded) {
        const style = styleOf(canvas);
        const w = space(canvas,'width',style) || targetSpace('width',canvas) || 0;
        const h = space(canvas,'height',style) || targetSpace('height',canvas) || 0;
        dpr = min(win.devicePixelRatio || 1,2);
        cols = Math.round(w*dpr); rows = Math.round(h*dpr); aspect = 1;
        sizeCanvas(canvas,cols,rows);
        sizeCanvas(overlay,cols,rows);
        labelSize = min(11*dpr,cols/24,rows/9);
        labelBand = overlayContext ? 2.4*labelSize : 0;
        if (cols && rows) { render(); if (active()) schedule(); }
        else { clearOverlay(); lastFrame = null; }
        return;
      }
    }
    const style = styleOf(pre);
    const font = parseFloat(style?.fontSize) || 14;
    let height = parseFloat(style?.lineHeight) || font*1.2;
    let width = height*0.5;
    if (doc?.createElement && pre.appendChild) {
      const probe = doc.createElement('span');
      if (probe.style) {
        probe.style.cssText = 'position:absolute!important;display:inline-block!important;visibility:hidden!important;pointer-events:none!important;white-space:pre!important;width:max-content!important;height:auto!important;padding:0!important;border:0!important;margin:0!important;font:inherit!important;letter-spacing:inherit!important;';
        probe.textContent = 'MMMMMMMMMMMMMMMM\nMMMMMMMMMMMMMMMM';
        pre.appendChild(probe);
        const rect = probe.getBoundingClientRect?.();
        if (rect?.width > 0 && rect.height > 0) { width = rect.width/16; height = rect.height/2; }
        if (probe.remove) probe.remove(); else pre.removeChild?.(probe);
      }
    }
    const w = space(pre,'width',style), h = space(pre,'height',style);
    const pw = targetSpace('width',pre), ph = targetSpace('height',pre);
    // A bare pre with auto height can initially be only one line tall.
    const availableW = (w || pw) ?? w ?? width*80;
    const followsTextHeight = usedParentHeight && abs(h-previousTextHeight) < 1;
    usedParentHeight = !!ph && (h == null || h <= height*1.1 || followsTextHeight);
    const availableH = (usedParentHeight ? ph : h) ?? height*30;
    const nc = clamp(Math.floor(availableW/width),0,420), nr = clamp(Math.floor(availableH/height),0,180);
    previousTextHeight = nr*height;
    cellWidth = width; cellHeight = height;
    aspect = width/height;
    if (nc !== cols || nr !== rows || pixels || grid.length !== max(0,(nc+1)*nr-1)) {
      pixels = ringMask = null;
      cols = nc; rows = nr;
      const n = max(0,(cols+1)*rows-1);
      grid = new Uint16Array(n); depth = new Float32Array(n); owner = new Int8Array(n);
    }
    if (cols && rows) { render(); if (active()) schedule(); }
    else { pre.textContent = ''; lastFrame = null; }
  }

  function setMode(value) {
    if (disposed || !validMode(value) || value === mode) return;
    mode = value;
    if (mode !== 'exploded') clearOverlay();
    if (!raf) explosion = +(mode === 'exploded');
    redraw(); notify();
  }
  function setRenderStyle(value) {
    if (disposed || value === renderStyle || (value !== 'ascii' && !(value === 'shaded' && canvas))) return;
    renderStyle = value;
    lastFrame = null;
    resize(); notify();
  }
  function setWave(value) {
    if (disposed || !!value === wave) return;
    wave = !!value; phase = 0;
    redraw(); notify();
  }
  function setPrf(value) {
    if (disposed || !Number.isFinite(value) || value <= 0) return;
    const hz = snapPrf(value);
    if (hz === prfHz) return;
    prfHz = hz; digits = heroMasks(hz); targetAngle = detentAngle(hz);
    if (!raf) dialAngle = targetAngle;
    redraw(); notify();
  }
  function clickDial() {
    if (disposed) return;
    if (raf) pressAge = 0;
    setWave(!wave);
  }
  function setAutoRotate(value) {
    if (disposed || !!value === autoRotate) return;
    autoRotate = !!value;
    redraw(); notify();
  }
  function resetView() {
    if (disposed) return;
    yaw = HERO_YAW; pitch = HERO_PITCH; yawSpeed = pitchSpeed = 0;
    redraw(); notify();
  }

  function hitsDial(clientX,clientY) {
    if (!cols || !rows) return false;
    const ascii = renderStyle === 'ascii', element = ascii ? pre : canvas;
    const rect = element.getBoundingClientRect?.() ?? interaction?.getBoundingClientRect?.();
    if (!rect?.width || !rect.height) return false;
    const style = styleOf(element);
    // Undo CSS scaling and border/padding before mapping into the backing grid.
    function coordinate(client,start,size,axis,border,padding,cell) {
      const cssSize = element[axis] || size;
      const local = (client-start)*cssSize/size - (element[border] || 0) - (parseFloat(style?.[padding]) || 0);
      return local/cell-0.5;
    }
    const col = coordinate(clientX,rect.left,rect.width,'offsetWidth','clientLeft','paddingLeft',
      ascii ? cellWidth : (space(element,'width',style) || rect.width)/cols);
    const row = coordinate(clientY,rect.top,rect.height,'offsetHeight','clientTop','paddingTop',
      ascii ? cellHeight : (space(element,'height',style) || rect.height)/rows);
    if (col < -0.5 || row < -0.5 || col >= cols-0.5 || row >= rows-0.5) return false;
    const u = (col-cx)/scale, v = (cy-row)/(scale*aspect);
    const ox = rx*u+ux*v, oy = ry*u+uy*v, oz = rz*u+uz*v+centerZ;
    let nearest = Infinity, hit;
    for (const p of parts) {
      const t = tracePart(p,mode === 'cutaway' && p.section,ox-(p.mat === DIAL ? wheelX : 0),oy,
        oz-p.dz*explosion,p.lo-0.09,p.hi+0.09,p.r+0.09,vx*vx+vy*vy,nearest);
      if (t < nearest) { nearest = t; hit = p; }
    }
    if (hit?.mat === DIAL) return true;
    // A narrow strip of the slot lip is also clickable, but only on a first
    // surface hit beside the exposed crest. Other parts still occlude it.
    if (hit?.sdf !== body) return false;
    const x = ox-vx*nearest-wheelX, y = oy-vy*nearest, z = oz-vz*nearest;
    return x > 4 && abs(Math.hypot(x,y)-6) < 1.5 && abs(z-13.2) < 2.7;
  }

  const eventTime = e => Number.isFinite(e.timeStamp) ? e.timeStamp : Date.now();
  function down(e) {
    if (pointer !== null || e.isPrimary === false || (e.button != null && e.button !== 0)) return;
    pointer = e.pointerId ?? 1;
    downX = lastX = e.clientX; downY = lastY = e.clientY;
    downTime = lastMove = eventTime(e); travel = 0;
    yawSpeed = pitchSpeed = 0;
    try { interaction.setPointerCapture?.(pointer); } catch { /* Window listeners cover missing capture. */ }
  }
  function move(e) {
    if (pointer !== (e.pointerId ?? 1)) return;
    let dx = e.clientX-lastX, dy = e.clientY-lastY;
    if (!(dx || dy)) return;
    const previous = travel;
    travel += Math.hypot(dx,dy);
    lastX = e.clientX; lastY = e.clientY;
    if (travel < 5) return;
    if (previous < 5) { dx = lastX-downX; dy = lastY-downY; }
    const now = eventTime(e), dt = clamp((now-lastMove)/1000,0.008,0.08);
    const ax = -dx*0.009, ay = dy*0.009;
    yaw += ax; pitch = clamp(pitch+ay,-1.44,1.44);
    yawSpeed = clamp(0.35*yawSpeed+0.65*ax/dt,-4,4);
    pitchSpeed = clamp(0.35*pitchSpeed+0.65*ay/dt,-3,3);
    lastMove = now;
    redraw(); notify();
  }
  function up(e) {
    if (pointer !== (e.pointerId ?? 1)) return;
    const id = pointer; pointer = null;
    const clicked = e.type === 'pointerup' && e.button === 0 && eventTime(e)-downTime < 500 &&
      travel+Math.hypot(e.clientX-lastX,e.clientY-lastY) < 5 && hitsDial(e.clientX,e.clientY);
    if (e.type !== 'pointerup' || eventTime(e)-lastMove > 120) yawSpeed = pitchSpeed = 0;
    try { interaction.releasePointerCapture?.(id); } catch { /* Capture may already be lost. */ }
    if (clicked) clickDial();
    if (active()) schedule();
  }
  const listeners = [];
  function listen(target, type, fn) {
    if (!target?.addEventListener) return;
    target.addEventListener(type,fn);
    listeners.push([target,type,fn]);
  }
  const oldTouch = interaction?.style?.touchAction;
  if (interaction?.style) interaction.style.touchAction = 'none';
  listen(interaction,'pointerdown',down); listen(interaction,'dblclick',resetView);
  listen(interaction,'lostpointercapture',up);
  for (const target of interaction === win ? [interaction] : [interaction,win]) {
    listen(target,'pointermove',move); listen(target,'pointerup',up); listen(target,'pointercancel',up);
  }
  listen(win,'resize',resize);
  const Observer = win?.ResizeObserver ?? globalThis.ResizeObserver;
  const observer = Observer && pre?.nodeType === 1 ? new Observer(resize) : null;
  if (observer) {
    for (const el of new Set([pre, pre.parentElement, interaction, canvas])) {
      if (el?.nodeType === 1) observer.observe(el);
    }
  }
  listen(doc?.fonts,'loadingdone',resize);
  doc?.fonts?.ready?.then(resize);
  resize(); notify();

  function destroy() {
    if (disposed) return;
    disposed = true;
    if (frame !== null) cancel?.(frame);
    observer?.disconnect();
    for (const [target,type,fn] of listeners) target.removeEventListener?.(type,fn);
    if (pointer !== null) {
      try { interaction.releasePointerCapture?.(pointer); } catch { /* Already released. */ }
    }
    if (interaction?.style) interaction.style.touchAction = oldTouch ?? '';
    for (const [el,axis,previous,applied] of intrinsicStyles.reverse()) {
      if (el.style[axis] === applied) el.style[axis] = previous;
    }
    gpu?.destroy();
    clearOverlay();
    grid = depth = owner = pixels = ringMask = gpu = display = overlayContext = null;
  }
  return { setMode, setWave, setPrf, clickDial, setAutoRotate, setRenderStyle, resetView, resize, destroy };
}
