// U28-MAIN-REVB • Orthographic board data, mm, viewed from the front.
// Both copper layers share these axes. Mirror once when viewing the rear.
// w/h bound the populated footprint (body plus lands). Pad rectangles are
// board-aligned, including those inside rotated LED bodies. Costs are USD
// engineering allowances per fitted part at the two build quantities.
export const PCB_SPEC = { rev: "REV B", boardId: "U28-MAIN-REVB", diameterMm: 36.0, radiusMm: 18.0, thicknessMm: 1.6, layers: 2, copperOz: 1, finish: "ENIG", minTraceMm: 0.15, minSpaceMm: 0.15, viaDrillMm: 0.3, viaAnnularMm: 0.6, housingRadiusMm: 23.0 };

export const NETS = [];
function net(id, label, group, voltage, notes) { NETS.push({id, label, group, voltage, notes}); }
const power = 'Power', rf = 'RF', sense = 'Sense', ui = 'Interface', lock = 'Interlock';
net('GND','Circuit and faceplate return',power,'0 V','Cell negative, logic reference and grounded front electrode.');
net('VBUS_5V','USB input',power,'5 V','Sink only, with a separate Rd on each CC contact.');
net('VBAT','Protected 18350',power,'3.0–4.2 V','Protected cell assembly required. Charger terminates at 4.20 V.');
net('3V3','Logic rail',power,'3.3 V nominal','AP2112 output follows the cell below regulator headroom.');
net('RF_VDD','Switched cell',rf,'0 V or VBAT','Feeds the RF choke and driver bias converter.');
net('RF_INHIBIT','Hardware inhibit',lock,'0 V or VBAT','High opens Q2 and asserts the inverting input of U5.');
net('GATE_1MHZ','Burst carrier',rf,'0–3.3 V','PA8 / TIM1_CH1, external pulldown sets standby.');
net('SW_NODE','Class-E drain',rf,'Pulsed RF','Keep drain copper compact. Verify drain peak with the bonded load.');
net('PZT_HV','Rear electrode',rf,'40–80 Vpp target','Secondary voltage relative to the aluminum faceplate during bursts.');
net('SERIES','Series resonator',rf,'RF','C2 to series inductor L2.');
net('I_SENSE','Secondary current pickup',sense,'Bipolar about 0 V','Kelvin pickup at secondary cold end of 0.47 ohm shunt.');
net('NTC_SENSE','Faceplate thermistor',sense,'0–3.3 V','10k B3950 to ground. Voltage falls as the face heats.');
net('I2C_OLED','OLED bus',ui,'3.3 V logic','Logical group for the separately routed SDA and SCL nets.');
net('ENC_UI','Encoder contacts',ui,'3.3 V logic','Logical group for the three independently read dry contacts.');
net('LED_RING','Ring current sink',ui,'0–3.3 V','PA4 sinks six independently ballasted LED branches.');
for (const [id, label, voltage, group] of [
  ['CC1','Type-C configuration CC1','Rd to ground',power],['CC2','Type-C configuration CC2','Rd to ground',power],
  ['CHG_STAT','Charger status','0–5 V',power],['CHG_LED','Charge LED anode','Current limited',power],['PROG','Charge current set','~1 V in charge',power],
  ['TEMP_OK','Temperature permissive','0–3.3 V',lock],['PLUG_LOOP','Plug contact feed','0–3.3 V',lock],
  ['RF_PERMIT','Hardwired RF permit','0–3.3 V',lock],['TEMP_REF','Trip reference','0.3413 × 3V3',lock],
  ['OPEN_REF','Open-probe threshold','0.91 × 3V3',lock],['PROBE_OPEN','Open sensor fault','0–3.3 V',lock],
  ['DRV_BIAS','Doubled gate supply','~5.7–8.4 V enabled',rf],['FLY_P','Flying capacitor +','Switched',rf],['FLY_N','Flying capacitor -','Switched',rf],
  ['DRV_OUT','Driver output','0–DRV_BIAS',rf],['MOS_GATE','Gate after stopper','0–DRV_BIAS',rf],['MATCH','Primary series feed','RF',rf],
  ['VMID','Detector AC reference','0.5 × 3V3',sense],['I_AC','AC-coupled shunt','VMID + RF',sense],['I_INV','Amplifier feedback','Near VMID',sense],
  ['I_AMP','Amplified shunt','VMID + 11 × RF',sense],['V_AC','Blocked secondary pickup','RF',sense],['V_SENSE','Attenuated secondary','VMID + RF/34',sense],
  ['V_PHASE','Voltage crossing','0–3.3 V',sense],['I_PHASE','Current crossing','0–3.3 V',sense],
  ['I2C_SDA','PB7 / SDA','Open drain',ui],['I2C_SCL','PB6 / SCL','Open drain',ui],
  ['ENC_A','Encoder A','Pull-up to 3V3',ui],['ENC_B','Encoder B','Pull-up to 3V3',ui],['ENC_BTN','Encoder click','Pull-up to 3V3',ui],
  ['SWDIO','PA13 / SWD data','3.3 V',ui],['SWCLK','PA14 / SWD clock','3.3 V',ui],['NRST','Reset (internal pull-up)','Active low',ui]
]) net(id,label,group,voltage,label);
for (let i=1;i<=6;i++) net('LED_A'+i,'LED '+i+' anode',ui,'Current limited','Independent series resistor.');
function nc(name) { const id='NC_'+name; net(id,'Unconnected '+name,'NC','Floating','Intentionally isolated terminal.'); return id; }

export const COMPONENTS = [];
const F='front', B='back';
const mm = n => Math.round(n * 1e6) / 1e6;
function part(ref,mpn,value,spec,footprint,subsystem,side,x,y,w,h,pads,costQty10,costQty100,notes,extra={}) {
  COMPONENTS.push({ref,mpn,value,spec,footprint,subsystem,side,x,y,w,h,rotDeg:0,shape:'rect',...extra,
    pads:pads.map(([num,dx,dy,pw,ph,net,drill])=>({num:String(num),x:mm(x+dx),y:mm(y+dy),w:pw,h:ph,net,...(drill?{drill}:{})})),
    costQty10,costQty100,notes});
}
function sot(ref,mpn,value,group,side,x,y,nets,notes,price,small=false) {
  const [dx,pitch,pw,ph] = small ? [1,0.65,0.65,0.4] : [1.25,0.95,0.9,0.58];
  const s=side===B?-1:1; // Pin 1 is at upper left when viewed from component side.
  const pos=nets.length===3?[[-dx,pitch],[-dx,-pitch],[dx,0]]:[[-dx,pitch],[-dx,0],[-dx,-pitch],[dx,-pitch],[dx,pitch]];
  part(ref,mpn,value,notes,small?'SC70-5':'SOT-23-'+nets.length,group,side,x,y,small?2.7:3.5,small?2.1:3.0,
    pos.map(([u,v],i)=>[i+1,u*s,v,pw,ph,nets[i]]),...price,notes);
}
function chip(ref,mpn,value,group,side,x,y,n1,n2,size,notes,c10,c100) {
  const [w,h,pitch,pw,ph] = { '0402':[1.6,0.65,0.96,0.62,0.6], '0603':[2.4,1.05,1.5,0.85,0.95], '0805':[3.05,1.45,2,1,1.35] }[size];
  part(ref,mpn,value,notes,size,group,side,x,y,w,h,[[1,-pitch/2,0,pw,ph,n1],[2,pitch/2,0,pw,ph,n2]],c10,c100,notes);
}
function R(ref,val,group,side,x,y,a,b,notes='1%, thick film.') {
  const code=val.endsWith('k')?val.slice(0,-1).replace('.','K')+(val.includes('.')?'':'K'):val.replace('.','R');
  const mpn=val==='19.3k'?'RT0402BRD0719K3L':'RC0402FR-07'+code+'L';
  chip(ref,mpn,val+' ohm',group,side,x,y,a,b,'0402',notes,0.02,0.006);
}
const caps={
  '100n':['GRM155R71C104KA88','0402','100 nF X7R 16 V'], '1u':['GRM188R61A105KA61','0603','1 uF X5R 10 V'],
  '4u7':['GRM188R61A475KE15','0603','4.7 uF X5R 10 V'], '10u':['GRM21BR61C106KE15','0805','10 uF X5R 16 V'],
  '1n':['GRM1885C2A102JA01','0603','1 nF C0G 100 V'], '2n2':['GRM21A5C2A222JA01','0805','2.2 nF C0G 100 V'],
  '220p':['GRM1885C2A221JA01','0603','220 pF C0G 100 V'], '10n':['GRM155R71H103KA88','0402','10 nF X7R 50 V']
};
function C(ref,key,group,side,x,y,a,b,note='Local supply bypass.') {
  const [mpn,size,value]=caps[key]; chip(ref,mpn,value,group,side,x,y,a,b,size,note,0.09,0.035);
}
function lands(ref,name,g,side,x,y,w,h,pads,notes,extra={}) {
  part(ref,'U28-'+ref+'-LAND',name,notes,'Custom ENIG contact',g,side,x,y,w,h,pads,0,0,notes,extra);
}

// Front. Datasheet DS12992, Fig. 6: UFQFPN28, 4 mm body, 0.5 mm pitch.
const pins=[nc('PC14'),nc('PC15'),'3V3','GND','NRST','NTC_SENSE','I_AMP','I_PHASE','V_PHASE','LED_RING','V_SENSE',nc('PA6'),nc('PA7'),nc('PB0'),nc('PB1'),'GATE_1MHZ',nc('PC6'),nc('PA11'),nc('PA12'),'SWDIO','SWCLK',nc('PA15'),'ENC_A','ENC_BTN','ENC_B','I2C_SCL','I2C_SDA',nc('PB8')];
const qfn=pins.map((n,i)=>{
  const k=(i%7-3)*0.5, [x,y]=[[-2.1,-k],[k,-2.1],[2.1,k],[-k,2.1]][Math.floor(i/7)];
  return [i+1,x,y,i%14<7?0.6:0.25,i%14<7?0.25:0.6,n];
});
part('U1','STM32G031G8U6','64 KB Cortex-M0+','4 × 4 mm UFQFPN28; 0.50 mm pitch.','UFQFPN28 4x4, 5x5 land envelope',ui,F,0,0,5,5,qfn,1.85,1.24,'Internal HSI/PLL. TIM1 generates bursts; PA2/PA3 capture phase on TIM2. SWD fixture on J7.');
C('C4','100n',power,F,-3.65,2.0,'GND','3V3'); C('C5','1u',power,F,-4.85,0.55,'3V3','GND');
const deg=a=>a*Math.PI/180;
for(let i=0;i<6;i++){
  const theta=30+60*i, rot=theta-90, x=mm(17.2*Math.cos(deg(theta))), y=mm(17.2*Math.sin(deg(theta)));
  const pads=[-1,1].map((s,k)=>[k?'K':'A',s*0.49*Math.cos(deg(rot)),s*0.49*Math.sin(deg(rot)),0.38,0.38,k?'LED_RING':'LED_A'+(i+1)]);
  part('D'+(i+1),'WE-SP192UHD','Signal Orange','615 nm nominal, 1.6 × 0.8 × 0.6 mm side emitter. Confirm inset lands against solder-end tolerances.','1608 side-view',ui,F,x,y,1.6,0.8,pads,0.14,0.075,'Local +Y optical axis points radially outward at '+theta+' degrees.',{rotDeg:rot,emissionDeg:theta});
  R('R_LED'+(i+1),'1k',ui,F,mm(12.55*Math.cos(deg(theta))),mm(12.55*Math.sin(deg(theta))),'3V3','LED_A'+(i+1),'Individual ballast, about 1.3 mA per LED.');
}
lands('J2','34 AWG rear electrode',rf,F,-11,0,1.6,1.6,[[1,0,0,1.4,1.4,'PZT_HV']],'Strain-relieve lead at carrier; keep the air gap open.');
lands('J2G','Faceplate ground',rf,F,-10,2.6,1.65,1.6,[[1,0,0,1.4,1.4,'GND']],'Separate tinned lead to unanodized faceplate flange.');
lands('J3','Faceplate NTC pair',sense,F,13.25,0,1.35,2.3,[[1,0,0.65,1.05,0.8,'NTC_SENSE'],[2,0,-0.65,1.05,0.8,'GND']],'Remote 10k at 25 C, B25/85 = 3950 K; two insulated conductors.');
lands('J4','Cap OLED flex',ui,F,-11.55,-2.8,1.45,3.0,['3V3','I2C_SDA','I2C_SCL','GND'].map((n,i)=>[i+1,0,(1.5-i)*0.78,1.1,0.48,n]),'Four solder fingers on the board end; three skirt pogos and cell-negative return at the cap.');
lands('J7','SWD fixture',ui,F,3.75,5.3,5.8,1,['3V3','SWDIO','SWCLK','GND'].map((n,i)=>[i+1,([-2,-1,0,2][i])*1.15,0,0.75,0.75,n]),'Unpopulated programming pads on a 1.15 mm grid. Use power-cycle attach; PF2-NRST uses its internal pull-up.');
R('R_SDA','4.7k',ui,F,-5.4,-3.0,'3V3','I2C_SDA'); 
R('R_PWM','100k',rf,F,4.0,-1.5,'GATE_1MHZ','GND');

// Rear. J1 is a specified housing-retained contact carrier. Its solder
// tails fold under the shell. A catalog through-stake shell has a different
// land pattern and cannot be substituted at this board-edge overhang.
const usbPins=[
  ['A1','GND'],['A4','VBUS_5V'],['A5','CC1'],['A6',nc('A6')],['A7',nc('A7')],['A8',nc('A8')],['A9','VBUS_5V'],['A12','GND'],
  ['B12','GND'],['B9','VBUS_5V'],['B8',nc('B8')],['B7',nc('B7')],['B6',nc('B6')],['B5','CC2'],['B4','VBUS_5V'],['B1','GND']
];
part('J1','U28-USB16-EDGE','USB-C charge inlet','16 contacts; custom captured top-mount shell, 3.26 mm high.','USB16 folded-tail interface',power,B,-16.325,0,7.35,8.94,
  [...usbPins.map(([p,n],i)=>[p,i<8?3.05:1.85,(3.5-i%8)*0.8,0.75,0.45,n]),...[-1,1].map((s,i)=>['SH'+(i+1),0.85,s*3.85,1.3,0.75,'GND'])],
  1.2,0.7,'Mouth x=-20.00. Housing shoulder carries insertion loads. Coordinates specify the custom tail, pending supplier drawing and mating sample.');
part('SW1','U28-JOG-Z15','EVQWGD001-class clickable jog','15 detents, quadrature plus NO click, custom planar mechanism.','Z-axis side-actuated contact carrier',ui,B,13.75,0,5.4,6.4,
  ['ENC_A','GND','ENC_B','ENC_BTN','GND'].map((n,i)=>[i+1,-1.95,(2-i)*1.15,0.85,0.70,n]),1.1,0.60,
  'Wheel axis at (18,0), crest r=24.0 mm, z=11.7..14.7, 0.6 mm inward travel. The custom carrier requires a dimensioned sample before tooling.');
lands('J6','USB plug NC loop',lock,B,-12.8,5.5,2.8,1.5,[[1,-0.7,0,0.95,1,'PLUG_LOOP'],[2,0.7,0,0.95,1,'RF_PERMIT']],
  'Two wires to a normally closed housing leaf physically opened by the plug shell before seating. Broken loop inhibits RF. Verify sequencing with an unpowered plug.');
lands('J5','18350 positive button spring',power,B,0,0,3.0,3.0,[['B+',0,0,2.1,2.1,'VBAT']],'Insulated central spring reaches the positive button at z=17.5. Cell protection is in the pack.',{shape:'circle',outerR:1.5});
lands('J5G','Battery negative return',power,B,4.8,2.6,1.7,2.2,[['B-',0,0,1.35,1.8,'GND']],'Lead from cap spring / insulated battery return strip.');
part('T1','FT37-43 / Fair-Rite 5943000201, custom winding','4:12 turns initial','43 material ferrite; proposed 1:3 ratio, primary dot at MATCH.','Bonded toroid, four dressed SMT wire ends',rf,B,0,9,9.6,9.6,
  [['P1',-2,-2.25,1.15,0.9,'MATCH'],['P2',0,-3.25,1.15,0.9,'GND'],['S1',-2.0,2.75,1.15,0.9,'PZT_HV'],['S2',2.4,1.9,1.15,0.9,'I_SENSE']],
  1.6,1.0,'Nominal ID model uses 4.8/2.4 mm radii. A 9.70 mm maximum core with one 0.20 mm insulated wire layer reaches 10.10 mm OD. Inspect wound OD and height. Secure with insulating adhesive. Tune at the measured loaded impedance.',{shape:'toroid',outerR:4.8,innerR:2.4});
part('L1','U28-DRUM-22U','22 uH DC feed','Shielded drum; >=1 A saturation, SRF >5 MHz, DCR <0.25 ohm.','6 mm round inset termination',rf,B,0,-9,6,6,
  [[1,0,-2,1.65,1.1,'RF_VDD'],[2,0,2,1.65,1.1,'SW_NODE']],0.55,0.35,'Custom shielded drum envelope; winding height limit 4.5 mm.',{shape:'circle',outerR:3});
sot('Q1','FDN86246','150 V N-MOS',rf,B,-5.55,-7.1,['MOS_GATE','GND','SW_NODE'],'Low gate charge, SuperSOT-3; confirm drain loss during loaded burst.',[0.46,0.29]);
sot('U5','UCC27517DBVR','4 A gate driver',rf,B,-7.6,-3.6,['DRV_BIAS','GND','GATE_1MHZ','RF_INHIBIT','DRV_OUT'],'DBV pin 4 high holds OUT low. Driver takes boosted bias.',[0.82,0.52]);
part('R_GATE','RC0402FR-072R2L','2.2 ohm','RF gate damping.','0402 vertical',rf,B,-7.95,-6.9,0.65,1.6,[[1,0,-0.48,0.6,0.62,'DRV_OUT'],[2,0,0.48,0.6,0.62,'MOS_GATE']],0.02,0.006,'Located between the driver output and transistor gate.');
R('R_GS','100k',rf,F,-6.75,-5.6,'MOS_GATE','GND');
C('C1','1n',rf,B,-4.25,-4.8,'SW_NODE','GND','Drain shunt; include Q1 Coss in the Class-E tune.');
C('C2','2n2',rf,B,-6.1,0.45,'SW_NODE','SERIES','Series blocking/tuning capacitor, 100 V.');
part('L2','U28-LS-10U','10 uH initial','RF series inductance; SRF >10 MHz, >=0.5 A.','4x4 shielded SMD',rf,B,-6.8,3.9,4,4,
  [[1,0,-1.35,1.9,0.85,'SERIES'],[2,0,1.35,1.9,0.85,'MATCH']],0.54,0.34,'Series tuning element: impedance sweep includes leakage and reflected PZT reactance.');
C('C3','220p',rf,B,-4.9,13.35,'PZT_HV','I_SENSE','Secondary trim across winding; begin at 220 pF, select under water load.');
sot('Q2','AO3401A','RF high-side disconnect',lock,B,5.2,-8.45,['RF_INHIBIT','VBAT','RF_VDD'],'Source at cell; gate is pulled up to source to disconnect RF.',[0.12,0.075]);
sot('U3','2N7002K','Permit transistor',lock,B,9.05,-6.75,['RF_PERMIT','GND','RF_INHIBIT'],'Discharges Q2 gate only while the cold, unplugged permit is high.',[0.09,0.045]);
sot('Q3','2N7002K','VBUS veto',lock,B,-11.8,-6.45,['VBUS_5V','GND','RF_PERMIT'],'Powered plug independently clamps U3 gate low.',[0.09,0.045]);
R('R_OFF','4.7k',lock,B,3.2,-11.75,'VBAT','RF_INHIBIT');
R('R_SAFE','100k',lock,B,6.2,-6.15,'RF_PERMIT','GND'); R('R_LOOP','2.2k',lock,F,-8.7,4.1,'TEMP_OK','PLUG_LOOP');
R('R_VBUS','100k',lock,F,-9.4,-4.95,'VBUS_5V','GND');
R('R_CC1','5.1k',power,F,-10.4,-7.25,'CC1','GND'); R('R_CC2','5.1k',power,F,-9.4,-8.35,'CC2','GND');
sot('U2','MCP73831T-2ACI/OT','4.20 V Li-ion charger',power,B,-9.8,-0.2,['CHG_STAT','GND','VBAT','VBUS_5V','PROG'],'10k PROG sets nominal 100 mA. Check termination with cap display asleep.',[0.62,0.39]);
R('R_PROG','10k',power,B,-10.1,3.4,'PROG','GND');


C('C6','4u7',power,B,-11,-3.9,'VBUS_5V','GND'); C('C7','4u7',power,B,-10.4,2.2,'VBAT','GND');
sot('U4','AP2112K-3.3TRG1','3.3 V LDO',power,B,7.9,0.1,['VBAT','GND','VBAT',nc('U4_4'),'3V3'],'EN tied to cell. Logic rail tracks VBAT in dropout.',[0.29,0.19]);
C('C8','1u',power,B,7.5,2.5,'VBAT','GND'); C('C9','1u',power,B,6.4,-2.25,'3V3','GND');
sot('U8','LM2767M5/NOPB','Driver voltage doubler',rf,B,-4.85,-11.75,['DRV_BIAS','GND','FLY_N','RF_VDD','FLY_P'],'D8 provides startup path. DC load limited to driver and gate charge.',[0.84,0.54]);
C('C10','10u',rf,B,-5.5,-14.4,'FLY_N','FLY_P','Flying capacitor, nonpolar.');
C('C11','10u',rf,B,-8.4,-9.75,'DRV_BIAS','GND','Gate-bias reservoir.');
C('C12','10u',rf,B,1.4,-13.25,'RF_VDD','GND','Local RF feed reservoir.');
chip('D8','RB521S-30','Startup Schottky',rf,B,-1.65,-14.4,'RF_VDD','DRV_BIAS','0603','SOD-523 land envelope; anode on switched input, cathode on boosted output.',0.10,0.06);
C('C13','100n',rf,B,-11,-8.7,'DRV_BIAS','GND');
R('R_BLEED','10k',rf,B,-1.8,-12.45,'RF_VDD','GND','Discharges switched rail after hardware inhibit.');

// Detector: current is taken at the secondary return, not the MOSFET source.
// Both crossing comparators share a bypassed reference. Calibrate winding
// polarity and the analog channel delay with a resistive dummy load.
chip('R_SHUNT','ERJ-6RQFR47V','0.47 ohm',sense,B,7.15,8.1,'I_SENSE','GND','0805','0805 low-ohmic shunt. Kelvin pickup at transformer end.',0.18,0.1);
sot('U6','TLV3201AIDCKR','Shunt zero crossing',sense,B,7.1,5.35,['I_PHASE','GND','I_AMP','VMID','3V3'],'To PA2, TIM2_CH3 timestamp.',[0.74,0.47],true);
sot('U9','TLV3201AIDCKR','Voltage zero crossing',sense,B,-7.35,9.6,['V_PHASE','GND','V_SENSE','VMID','3V3'],'To PA3, TIM2_CH4 timestamp.',[0.74,0.47],true);
sot('U10','OPA365AIDBVR','Shunt preamplifier',sense,F,5.15,8.6,['I_AMP','GND','I_AC','I_INV','3V3'],'Noninverting AC gain 11 about VMID; MCU samples output as well.',[1.35,0.88]);
C('C14','100n',sense,F,5.5,10.7,'3V3','GND'); C('C15','100n',sense,B,9.5,3.75,'3V3','GND');
C('C16','100n',sense,B,-7.4,11.25,'3V3','GND');
C('C17','100n',sense,F,3.2,11.0,'I_SENSE','I_AC','Secondary current DC block.');
R('R_IB','10k',sense,F,2.2,9.85,'VMID','I_AC'); R('R_IF','10k',sense,F,8.1,8.55,'I_INV','I_AMP'); R('R_IG','1k',sense,F,8.1,7.4,'I_INV','VMID');
C('C18','1n',sense,F,-4.0,10.45,'V_AC','PZT_HV','100 V DC block for voltage channel.');
chip('R_VH','RC0603FR-0733KL','33k ohm',sense,F,-5.8,8.95,'V_AC','V_SENSE','0603','Voltage pickup rated for 75 V working.',0.025,0.008);
R('R_VL','1k',sense,F,-5.8,7.6,'V_SENSE','VMID');
R('R_MT','1k',sense,F,-1.55,7.7,'3V3','VMID'); R('R_MB','1k',sense,F,-1.55,6.6,'VMID','GND'); C('C19','1u',sense,F,-1.4,8.9,'VMID','GND','RF reference bypass.');
// Trip on a falling sense voltage. In the cool state R_HYS parallels
// the 10k pull-up. 19.3k/10k sets the heating threshold near 41 C.
sot('U7','TLV3201AIDCKR','Thermal permissive',lock,B,9.35,-3.9,['TEMP_OK','GND','NTC_SENSE','TEMP_REF','3V3'],'Push-pull high when cool, low when hot. R_HYS adds positive feedback.',[0.74,0.47],true);
sot('U11','TLV3201AIDCKR','Open thermistor detector',lock,B,9.85,-10.05,['PROBE_OPEN','GND','NTC_SENSE','OPEN_REF','3V3'],'Sense above 0.91 of logic rail vetoes the permit.',[0.74,0.47],true);
sot('Q4','2N7002K','Open-probe veto',lock,B,6.25,-12.45,['PROBE_OPEN','GND','RF_PERMIT'],'Clamps permit on open sensor. Shorted NTC trips U7.',[0.09,0.045]);
R('R_NTC','10k',lock,F,10.65,1.15,'3V3','NTC_SENSE'); R('R_HYS','680k',lock,F,10.65,-0.2,'TEMP_OK','NTC_SENSE');
R('R_TH','19.3k',lock,F,8,-3.3,'3V3','TEMP_REF'); R('R_TL','10k',lock,F,8,-4.5,'TEMP_REF','GND');
R('R_OH','10k',lock,F,8,-6.0,'3V3','OPEN_REF'); R('R_OL','100k',lock,F,8,-7.2,'OPEN_REF','GND');
C('C20','100n',lock,B,6.75,-4.55,'3V3','GND'); C('C21','100n',lock,B,11.9,-8.4,'3V3','GND');
C('C22','10n',lock,F,10.55,-1.65,'NTC_SENSE','GND','RF filtering at faceplate lead.');
for(const [i,n] of ['ENC_A','ENC_B','ENC_BTN'].entries()) R('R_EN'+(i+1),'10k',ui,F,9.1,2.6+i*1.15,'3V3',n,'External pull-up. Debounce A, B and click in firmware.');

export const KEEPOUTS = [
  ...[45,135,225,315].map(theta=>({id:'LEDGE_'+theta,side:B,layer:'B.Cu',shape:'sector',x:0,y:0,innerR:16.5,outerR:18,thetaDeg:theta,startDeg:theta-10,endDeg:theta+10,notes:'Housing bearing surface at z=11.6..13.6. Keep parts, holes and exposed copper clear.'})),
  {id:'AIR_BACKING',side:F,layer:'F.Cu',shape:'circle',x:0,y:0,innerR:0,outerR:14,zMinMm:5.21,zMaxMm:10,notes:'Height-controlled acoustic cavity. Only low-profile board-mounted items at the PCB ceiling; preserve air to the PZT. No potting, posts or adhesive bridge.'},
  {id:'HV_T1',side:B,layer:'B.Cu',shape:'circle',x:0,y:9,outerR:5.15,allowedNets:['MATCH','GND','PZT_HV','I_SENSE'],notes:'Transformer and winding landing zone. Exclude unrelated back copper and all unrelated vias. Adjacent secondary copper has 0.5 mm spacing to logic.'},
  {id:'HV_Q1',side:B,layer:'B.Cu',shape:'rect',x:-5.55,y:-7.1,w:3.8,h:3.3,allowedNets:['MOS_GATE','GND','SW_NODE'],notes:'Drain switching loop. Exclude unrelated copper. Primary is common-ground; these are RF separation rules.'}
];
export const TEST_POINTS = [
  ['VBUS_5V',-12.1,-7.4,'5 V with powered USB; 0 V unplugged','Current-limit source. Also exercise interlock with an unpowered cable.'],
  ['VBAT',-6.6,-6.8,'3.0–4.2 V at protected cell','Use current-limited cell emulator for initial bring-up.'],
  ['RF_VDD',-3.1,-10.75,'Near VBAT when permitted; decays to 0 V when inhibited','Check with powered plug, unpowered plug, open and short NTC.'],
  ['RF_INHIBIT',-4.25,-7.35,'VBAT inhibited; near 0 V permitted','Check Q2 gate and U5 inhibit with PWM disabled.'],
  ['3V3',3.25,2.15,'3.3 V with sufficient cell headroom','Reference with faceplate/circuit ground.'],
  ['GATE_1MHZ',3.45,-3.1,'0 V standby; 0–3V3 at 1 MHz during a burst','Probe MCU logic signal before the driver.'],
  ['PZT_HV',-8.25,6.75,'40–80 Vpp design target under characterized load','Use a low-capacitance rated differential probe across TP7 and J2G.'],
  ['NTC_SENSE',11.75,-3.65,'~1.66 V at 25 C; ~1.13 V at trip with 3.3 V logic','Substitute precision resistors, then verify on the assembled heated faceplate.']
].map(([net,x,y,expected,notes],i)=>({ref:'TP'+(i+1),net,side:F,x,y,diameterMm:0.8,expected,notes}));

export const SCHEMATIC_SUBCIRCUITS = [
  {id:'A',title:'Power, Li-ion charger & USB-C hardware fire interlock',diagram:` J1 VBUS ----> U2 MCP73831 ---- VBAT --+--> U4 LDO --> 3V3
   |           STAT sinks D7           +-- S Q2 P-FET D -- RF_VDD
   |           PROG -- 10k -- GND      |       G
   +--> Q3 gate                       4k7      |
 CC1, CC2 each -- 5k1 -- GND           +-------+-- RF_INHIBIT
                                               |
 U7 TEMP_OK -- 2k2 -- J6 NC leaf --+--> G U3   D
                                    |      S -- GND
                        100k / Q3 / Q4 sink to GND`,
    notes:'Opening J6 removes gate drive from U3. Q3 independently vetoes powered VBUS; Q4 vetoes an open probe. Pull-up to cell switches Q2 off. Charge path bypasses Q2. J5 and J5G terminate the protected cell.'},
  {id:'B',title:'1 MHz Class-E stage & FT37-43 match',diagram:` RF_VDD -- L1 22u --+-- C2 -- L2 -- P1 )) T1 (( S1 ---+--- J2
                    |                P2 ))    (( S2    | PZT_HV
                    +-- C1 -- GND     |           |   C3
                    |                GND          +----+
                    D Q1                          |
 U5 OUT -- 2R2 ---- G                         R_SHUNT
                    S -- GND                      |
 RF_VDD --> U8 doubler --> U5 VDD                GND --- J2G
 TIM1 --> U5 IN+       RF_INHIBIT --> U5 IN-`,
    notes:'C1 includes the drain capacitance in the shunt tune; C2/L2 and transformer leakage set the series match. Winding ratio and fitted reactances are bench starting values. J2G grounds the opposite electrode.'},
  {id:'C',title:'V/I phase, sensor faults & 41 °C cutoff',diagram:` J2 -- C18 -- 33k --+--> U9 (+) -- V_PHASE --> TIM2 CH4
                    1k
                    +-- VMID -----------------> U9/U6 (-)
 T1 S2 --+-- 0R47 -- GND
         +-- C17 --> U10 (gain 11) --> U6 (+) --> TIM2 CH3
 3V3 -- 10k --+-- J3, 10k NTC -- GND
              +--> U7 (+)    U7 (-) <-- 19k3/10k divider
              +<-- 680k <-- TEMP_OK --> plug loop in block A
              +--> U11 (+)   U11 (-) <-- 10k/100k divider
                             U11 OUT --> Q4 permit clamp`,
    notes:'R_IB biases the AC input to VMID. TIM2 timestamps both rising edges. Record the sign and fixed analog delay using a resistive reference; use ADC amplitude and phase to characterize coupling. U7 hysteresis is ratiometric.'},
  {id:'D',title:'MCU, PRF thumbwheel, OLED & light ring',diagram:` SW1 A/B/click ---- PB3/PB5/PB4      U1 STM32G031G8U6
      |                                  | PA8 TIM1 --> U5
   3 x 10k to 3V3                        | PA0     <-- NTC
   commons to GND                        | PA1/PA5 <-- I/V
                                         |
 J4.1 -- 3V3     J4.2 SDA -- PB7     J7 -- SWDIO/SWCLK
 J4.4 -- GND     J4.3 SCL -- PB6           target 3V3 and GND
                 SDA and SCL each pull up to 3V3 through 4k7.
 3V3 -- [1k + orange LED] x 6 parallel -- PA4 (LED_RING)`,
    notes:'Separate dry contacts support roll and radial click. Keep timer output low through reset and until armed. J4 feeds the cap carrier through the body flex. The display-side SSD1306 support circuitry belongs on the cap carrier.'}
];
part('R_CHG','RC0402FR-072K2L','2.2k ohm','1%, thick film.','0402',power,F,-9.4,-0.7,0.65,1.6,
  [['1',0.0,-0.48,0.6,0.62,'VBUS_5V'],['2',0.0,0.48,0.6,0.62,'CHG_LED']],.02,.006,'1%, thick film.');
part('D7','LTST-C190KFKT','Orange charge indicator','Cathode to charger STAT, anode to resistor.','0603',power,F,-8.2,0.5,1.05,2.4,
  [['K',0.0,0.75,0.95,0.85,'CHG_STAT'],['A',0.0,-0.75,0.95,0.85,'CHG_LED']],.07,.04,'Cathode to charger STAT, anode to resistor.');
part('R_SCL','RC0402FR-074K7L','4.7k ohm','1%, thick film.','0402',ui,F,-5.9,1.7,1.6,0.65,
  [['1',0.48,0.0,0.62,0.6,'3V3'],['2',-0.48,0.0,0.62,0.6,'I2C_SCL']],.02,.006,'1%, thick film.');

// Zero-ohm crossover links. Both leads retain the board-level signal name.
part('W1','RC0603JR-070RL','0 ohm crossover','Fitted metal link carrying VBAT.','0603 jumper','Routing link',F,-5.1,-1.2,2.4,0.85,
  [[1,0.9,0.0,0.5,0.5,'VBAT'],[2,-0.9,0.0,0.5,0.5,'VBAT']],0.02,0.006,'Insulated body bridges same-layer copper.',{rotDeg:0,internalLinks:[['1','2']]});
part('W2','RC0603JR-070RL','0 ohm crossover','Fitted metal link carrying VBAT.','0603 jumper','Routing link',B,3.5,-1.0,2.4,0.85,
  [[1,0.9,0.0,0.5,0.5,'VBAT'],[2,-0.9,0.0,0.5,0.5,'VBAT']],0.02,0.006,'Insulated body bridges same-layer copper.',{rotDeg:0,internalLinks:[['1','2']]});
part('W3','RC0603JR-070RL','0 ohm crossover','Fitted metal link carrying 3V3.','0603 jumper','Routing link',F,9.0,-0.2,0.85,2.4,
  [[1,0.0,0.9,0.5,0.5,'3V3'],[2,0.0,-0.9,0.5,0.5,'3V3']],0.02,0.006,'Insulated body bridges same-layer copper.',{rotDeg:0,internalLinks:[['1','2']]});
part('W4','RC0603JR-070RL','0 ohm crossover','Fitted metal link carrying 3V3.','0603 jumper','Routing link',F,-0.3,4.1,2.4,0.85,
  [[1,-0.9,0.0,0.5,0.5,'3V3'],[2,0.9,0.0,0.5,0.5,'3V3']],0.02,0.006,'Insulated body bridges same-layer copper.',{rotDeg:0,internalLinks:[['1','2']]});
part('W5','RC0603JR-070RL','0 ohm crossover','Fitted metal link carrying NTC_SENSE.','0603 jumper','Routing link',F,-0.4,-4.7,0.85,2.4,
  [[1,0.0,-0.9,0.5,0.5,'NTC_SENSE'],[2,0.0,0.9,0.5,0.5,'NTC_SENSE']],0.02,0.006,'Insulated body bridges same-layer copper.',{rotDeg:0,internalLinks:[['1','2']]});
part('W6','RC0603JR-070RL','0 ohm crossover','Fitted metal link carrying DRV_BIAS.','0603 jumper','Routing link',F,-7.7,-3.9,2.4,0.85,
  [[1,0.9,0.0,0.5,0.5,'DRV_BIAS'],[2,-0.9,0.0,0.5,0.5,'DRV_BIAS']],0.02,0.006,'Insulated body bridges same-layer copper.',{rotDeg:0,internalLinks:[['1','2']]});
part('W7','RC0603JR-070RL','0 ohm crossover','Fitted metal link carrying VMID.','0603 jumper','Routing link',F,-2.3,5.4,2.4,0.85,
  [[1,-0.9,0.0,0.5,0.5,'VMID'],[2,0.9,0.0,0.5,0.5,'VMID']],0.02,0.006,'Insulated body bridges same-layer copper.',{rotDeg:0,internalLinks:[['1','2']]});
part('W8','RC0603JR-070RL','0 ohm crossover','Fitted metal link carrying I_AMP.','0603 jumper','Routing link',F,4.4,1.5,0.85,2.4,
  [[1,0.0,0.9,0.5,0.5,'I_AMP'],[2,0.0,-0.9,0.5,0.5,'I_AMP']],0.02,0.006,'Insulated body bridges same-layer copper.',{rotDeg:0,internalLinks:[['1','2']]});

// Finished copper; coordinates are shared by both views.
export const TRACES = [
  {net:'GND', layer:'front', widthMm:0.24, points:[[-14.8,6.4], [-14.8,6.7], [-14.3,7.2], [-13.5,7.2], [-5.6,15.1], [-4.3,15.1], [-3.1,13.9], [-1.2,13.9]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-11.6,-4], [-11.4,-4.2], [-10.6,-4.2], [-10.5,-4.1], [-10.3,-4.1], [-10.1,-4.3], [-9.4,-4.3], [-8.9,-4.8], [-8.9,-5.1], [-9.4,-5.6], [-9.4,-6.4], [-9.8,-6.8], [-9.8,-7.3]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-10.1,-7.3], [-9.8,-7.3]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-10,2.6], [-9.8,2.6]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-9.8,-7.3], [-8.9,-8.2], [-8.9,-8.6], [-9.6,-9.3], [-9.6,-10.6], [-7.3,-12.9]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-7.3,-12.9], [-7.1,-13.1], [-7,-13.1]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-7.3,-12.9], [-6.2,-11.8], [-3.4,-11.8], [-2.1,-13.1], [-2.1,-13.6], [-1.4,-14.3]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-6.4,-5.6], [-6.3,-5.6], [-6.3,-5.7], [-5.5,-6.5], [-3.4,-6.5]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-3.2,2.9], [-3.4,2.9], [-4.1,2.2], [-4.1,0.6], [-3.3,0.6], [-2.7,0], [-2.1,0]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-1.4,-14.3], [0,-15.7], [0,-15.8]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-1.4,-14.3], [-0.6,-13.5], [-0.6,-13.4]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-1.2,13.9], [-1.2,13], [-1.5,12.7], [-1.5,10.3], [-0.7,9.5], [-0.7,8.9], [-0.4,8.6], [-0.4,7.2], [-0.5,7.1], [-0.5,7], [-0.9,6.6], [-1.1,6.6]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[-1.2,13.9], [0,15.1], [0,15.4]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[2.6,-6.2], [3.4,-6.2], [4.1,-5.5], [6,-5.5], [6.6,-6.1]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[3.9,8.6], [4.2,8.6], [5,7.8]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[4.5,-1.5], [5.6,-2.6]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[4.9,4.4], [5.3,4.4], [6.1,5.2], [6.1,5.3]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[5.6,-3.2], [5.6,-2.6]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[5.6,-2.6], [6.3,-2.6], [6.6,-2.3]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[8.4,-2.3], [8.6,-2.3], [9.2,-2.9], [9.2,-3.8], [8.5,-4.5], [8.5,-4.9], [9.2,-5.6], [9.2,-6.5]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[8.5,-7.2], [9.2,-6.5]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[9.2,-6.5], [10.3,-7.6], [10.3,-7.7]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[10.4,3.3], [10.6,3.1], [11.6,3.1], [11.7,3.2]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[11,-1.7], [11.3,-2], [12,-2], [13.3,-0.7]]},
  {net:'GND', layer:'front', widthMm:0.24, points:[[14,-4.1], [14.5,-4.6], [14.5,-6.2]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-15.5,-3.9], [-14.8,-3.2], [-14.8,-2.8]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-14.8,-2.8], [-15.3,-2.3], [-15.3,2.3], [-14.6,3]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-14.8,-2.8], [-13.3,-2.8]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-14.8,6.4], [-14.8,4.8], [-15.5,4.1], [-15.5,3.9], [-14.6,3]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-14.6,3], [-14.5,2.9], [-14.5,2.8], [-12.3,2.8], [-11,4.1], [-10.1,4.1], [-9.6,3.6], [-9.6,2.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-10.5,-8.7], [-10.6,-8.6], [-10.6,-7.4], [-10.5,-7.3], [-10.1,-7.3]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-10.3,-4.1], [-10.3,-3.9]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-9.8,2.6], [-9.6,2.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-9.6,2.6], [-9.6,2.3], [-9.7,2.2], [-9.7,0.6], [-8.9,-0.2], [-8.6,-0.2]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-7.4,-9.8], [-7.1,-10.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-7.1,-10.1], [-7,-10.2], [-7,-13.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-7.1,-10.1], [-5.1,-8.1], [-4.3,-8.1], [-4.3,-7.4], [-3.5,-6.6], [-3.5,-6.5]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-7,13.7], [-7,11.4], [-6.9,11.3], [-6.9,10.8]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-6.9,10.8], [-7.1,10.6], [-7.1,9.9], [-6.8,9.6], [-6.4,9.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-6.9,10.8], [-4.5,10.8], [-0.1,6.4], [-0.1,5.8]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-6.4,-5.6], [-6.6,-5.6], [-7.3,-4.9], [-7.3,-4.1], [-6.8,-3.6], [-6.4,-3.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-3.5,-6.5], [-3.5,-5.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-3.5,-6.5], [-3.4,-6.5]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-3.5,-5.1], [-3.5,-4.8]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-3.5,-5.1], [-0.4,-5.1], [0.6,-6.1], [2.5,-6.1], [2.6,-6.2]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-3.2,2.9], [-3,2.9], [-0.1,5.8]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-1.3,-12.5], [-1.2,-12.5], [-0.6,-13.1], [-0.6,-13.4]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[-0.1,5.8], [0,5.8], [0,5.7], [0.2,5.5], [0.2,5.4], [1.5,4.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[0,-15.8], [0.7,-15.1], [0.7,-15], [2.4,-13.3], [4.2,-13.3], [4.5,-13.6], [7.3,-13.6], [7.5,-13.4], [9.3,-13.4], [11.3,-11.4], [11.4,-11.4], [11.7,-11.1], [11.7,-10.5], [11.3,-10.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[0,15.4], [0.8,15.4], [2.2,14], [6,14], [7.6,12.4]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[1.5,4.1], [1.3,3.9], [1.9,3.3]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[1.5,4.1], [1.6,4.1], [2.7,5.2], [3.9,5.2], [4,5.3], [4.2,5.3]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[4.2,5.3], [4.2,7], [5,7.8]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[4.2,5.3], [4.6,4.9], [4.7,4.9], [4.8,4.8], [4.8,4.4]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[4.8,2.6], [4.8,4.4]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[4.8,4.4], [4.9,4.4]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[5.6,-3.2], [5.6,-5], [6,-5.4], [6.6,-5.4]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[6,10.7], [7.6,12.3], [7.6,12.4]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[6.6,-5.4], [6.6,-6.1], [6.7,-6.2]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[6.6,-5.4], [7.2,-4.8], [7.2,-4.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[6.6,-2.3], [8.4,-2.3]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[7.6,12.4], [9.8,10.2], [9.8,9.5], [10.1,9.2], [9.8,8.9], [9.8,8.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[8.1,5.4], [8.6,5.4], [8.8,5.6], [8.8,6.4], [8.7,6.5], [8.7,8.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[8.2,8.1], [8.7,8.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[8.3,2.5], [8.9,2.5], [9,2.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[8.7,8.1], [9.1,8.1], [9.5,8.5], [9.6,8.5], [9.7,8.6], [9.8,8.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[9,2.6], [10,1.6], [10,0.6], [9.5,0.1], [9.2,0.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[9,2.6], [10,3.6], [10,3.7]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[9.8,8.6], [10.1,8.3], [10.1,8], [10.2,7.9], [10.4,7.9], [10.9,7.4], [10.9,7], [11.8,6.1], [14.5,6.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[10,3.7], [10,3.8]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[10,3.7], [10.4,3.3]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[10.4,-3.9], [10.8,-3.9], [12.1,-2.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[10.9,-10.1], [11.3,-10.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[11.3,-10.1], [12.4,-9], [12.4,-8], [14.2,-6.2], [14.5,-6.2]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[11.3,-2], [11.6,-2.3], [11.8,-2.3], [11.9,-2.4]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[11.7,3.2], [12.3,3.2], [13.2,2.3]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[11.8,1.2], [11.9,1.2], [12,1.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[11.9,-2.4], [12.1,-2.6]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[11.9,-2.4], [12.6,-1.7], [12.6,0.5], [12,1.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[12,1.1], [13.2,2.3]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[12.1,-2.6], [13,-3.5], [13.4,-3.5], [14,-4.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[13.2,2.3], [14.5,3.6], [14.5,6.1]]},
  {net:'GND', layer:'back', widthMm:0.24, points:[[14.5,6.1], [14.5,6.2]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-14.9,-4.7], [-14.3,-4.7], [-14.2,-4.8], [-13.8,-4.8]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-14.5,-2], [-12.9,-2], [-12.6,-2.3]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-14.5,2], [-13.3,2]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-13.8,-4.8], [-13.8,-5], [-13.7,-5.1], [-13.7,-5.5], [-14.1,-5.9], [-14.1,-6.6], [-13.9,-6.8], [-13.9,-6.9], [-13.6,-7.2], [-13.3,-7.2], [-13.2,-7.3], [-13,-7.3]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-13.8,-4.8], [-13.8,-4.4], [-13.4,-4], [-12.4,-4]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-12.6,-2.3], [-12.4,-2.5], [-12.4,-4]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-12.6,-2.3], [-11.5,-1.2], [-11.1,-1.2]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-12.4,-4], [-11.9,-4]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-11.9,-4], [-11.9,-4.2], [-10.6,-5.5], [-10.4,-5.5], [-9.9,-5]]},
  {net:'VBUS_5V', layer:'back', widthMm:0.34, points:[[-11.9,-4], [-10.6,-2.7], [-10.5,-2.7]]},
  {net:'VBUS_5V', layer:'front', widthMm:0.34, points:[[-14.9,-4.7], [-14.9,-1.8], [-15.2,-1.5], [-15.2,1.3], [-14.5,2]]},
  {net:'VBUS_5V', layer:'front', widthMm:0.34, points:[[-13,-7.3], [-12.8,-7.3], [-12.7,-7.4], [-12.1,-7.4]]},
  {net:'VBUS_5V', layer:'front', widthMm:0.34, points:[[-10.5,-2.7], [-10.5,-2.4], [-9.3,-1.2], [-9.2,-1.2]]},
  {net:'VBAT', layer:'front', widthMm:0.55, points:[[-7,-1.1], [-6.8,-1.1], [-6.7,-1], [-6.2,-1], [-6,-1.2]]},
  {net:'VBAT', layer:'front', widthMm:0.55, points:[[-6.6,-6.8], [-6.2,-6.8], [-5.5,-7.5], [-5.6,-7.6], [-5.6,-8.1], [-5.5,-8.2], [-5.5,-8.4], [-4.7,-9.2], [0.1,-9.2], [2.7,-11.8]]},
  {net:'VBAT', layer:'front', widthMm:0.55, points:[[6.8,2.5], [7.6,1.7], [7.6,1.5]]},
  {net:'VBAT', layer:'back', widthMm:0.55, points:[[-11.2,2.2], [-12,1.4], [-12,0.2], [-11.7,-0.1], [-10.6,-0.1], [-9.5,-1.2], [-7.3,-1.2], [-7.2,-1.1], [-7,-1.1]]},
  {net:'VBAT', layer:'back', widthMm:0.55, points:[[-4.2,-1.2], [-4.1,-1.2], [-4.1,-1.8], [-3.8,-2.1], [-3.5,-2.1], [-3.4,-2.2], [-3.3,-2.2], [-3.2,-2.3], [-2.6,-2.3], [-1.7,-1.4], [-1.4,-1.4], [0,0], [1.7,0], [2.6,-0.9], [2.6,-1]]},
  {net:'VBAT', layer:'back', widthMm:0.55, points:[[2.7,-11.8], [2.7,-11.3], [4,-10], [5.9,-10], [6.5,-9.4], [6.5,-8.8], [7,-8.3], [7.1,-8.3], [7.4,-8], [7.7,-8], [8.1,-7.6], [8.4,-7.6], [8.9,-7.1], [8.9,-5.3], [9.2,-5], [9.2,-1]]},
  {net:'VBAT', layer:'back', widthMm:0.55, points:[[4.4,-1], [5.3,-0.1], [6,-0.1], [6.1,0], [8.2,0]]},
  {net:'VBAT', layer:'back', widthMm:0.55, points:[[7.6,1.5], [7.7,1.5], [8.4,0.8]]},
  {net:'VBAT', layer:'back', widthMm:0.55, points:[[8.2,0], [8.2,-0.4], [8.3,-0.5], [8.3,-0.7], [8.6,-1], [9.2,-1]]},
  {net:'VBAT', layer:'back', widthMm:0.55, points:[[8.2,0], [8.2,0.6], [8.4,0.8]]},
  {net:'VBAT', layer:'back', widthMm:0.55, points:[[8.4,0.8], [8.7,1.1], [9.2,1.1]]},
  {net:'VBAT', layer:'back', widthMm:0.55, points:[[9.2,-1], [9.2,-0.9]]},
  {net:'3V3', layer:'back', widthMm:0.22, points:[[-11.1,5.7], [-9.1,5.7], [-7.5,4.1], [-6.3,4.1]]},
  {net:'3V3', layer:'back', widthMm:0.22, points:[[-8.4,10.3], [-8.4,10.6], [-7.9,11.1], [-7.9,11.3]]},
  {net:'3V3', layer:'back', widthMm:0.22, points:[[4.8,5.8], [5.6,5.8], [5.8,6], [6.1,6], [6.3,6.2]]},
  {net:'3V3', layer:'back', widthMm:0.22, points:[[6.3,-11.5], [8.4,-9.4]]},
  {net:'3V3', layer:'back', widthMm:0.22, points:[[6.4,9.6], [6.7,9.9], [7.9,9.9]]},
  {net:'3V3', layer:'back', widthMm:0.22, points:[[7.7,-1.3], [7.5,-1.5], [6.5,-1.5], [5.7,-2.3], [6.7,-3.3], [8.4,-3.3]]},
  {net:'3V3', layer:'back', widthMm:0.22, points:[[8.4,-9.4], [8.4,-9]]},
  {net:'3V3', layer:'back', widthMm:0.22, points:[[8.4,-9.4], [9.9,-9.4], [10.9,-8.4], [11.4,-8.4], [11.4,-8], [12.2,-7.2], [12.2,-6.1]]},
  {net:'3V3', layer:'back', widthMm:0.22, points:[[8.6,3.8], [9,3.8], [9,4.6], [10.1,5.7]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-11.9,-1.4], [-12.4,-1.9], [-12.4,-4.3], [-11.8,-4.9], [-11.5,-4.9], [-11.2,-5.2], [-11.2,-6.2], [-11.3,-6.3]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-11.9,-1.4], [-12.4,-0.9], [-12.4,3.9], [-11.1,5.2], [-11.1,6.1], [-11.3,6.3], [-11.3,7.4], [-8.4,10.3]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-11.9,-1.4], [-11.7,-1.6], [-11.6,-1.6]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-6.3,4.1], [-4.7,2.5]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-5.9,-3], [-5.9,-4.7], [-4.7,-5.9], [-3.1,-5.9], [-2.6,-6.4], [-0.8,-6.4], [4.7,-11.9]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-5.6,0.6], [-5.6,1.6], [-4.7,2.5]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-4.7,2.5], [-3.7,3.5], [-2.8,3.5], [-2.3,3]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-2.3,3], [-2.7,2.6], [-2.7,2.5], [-3.2,2], [-3.2,1.2], [-2.5,0.5], [-2.1,0.5]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-2.3,3], [-1.2,4.1], [-1.2,4.3], [-2.7,5.8], [-2.7,7], [-2,7.7]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-0.5,-12.6], [-0.1,-12.2], [-0.1,-12.1], [0.1,-11.9], [1.9,-11.9], [2.4,-12.4], [4.2,-12.4], [4.7,-11.9]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[-0.5,12.6], [-0.5,12.5], [0.1,11.9], [0.9,11.9], [1.9,12.9], [5.4,12.9], [7.9,10.4], [7.9,9.9], [9.4,9.9], [10.8,8.5], [10.8,6.7], [10.4,6.3], [10.4,6.2], [10.5,6.1]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[0.6,4.1], [1.5,5], [1.5,5.4], [2.1,6], [4.2,6], [4.4,5.8], [4.8,5.8]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[3.3,2.2], [3.7,1.8], [6.2,1.8]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[4.7,-11.9], [5.1,-11.5], [6.3,-11.5]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[5,10.7], [5,10.6], [6,9.6], [6.4,9.6]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[6.2,1.8], [6.2,1.6], [6.7,1.1]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[6.2,1.8], [6.2,2.8], [6.5,3.1], [8.6,3.1]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[6.3,-4.6], [6.9,-4.6]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[6.3,6.2], [6.8,5.7], [7.5,5.7], [8.3,6.5], [9,6.5], [9.8,5.7], [10.1,5.7], [10.5,6.1]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[6.9,-4.6], [6.9,-5.1], [7.5,-5.7], [7.5,-6.1], [6.9,-6.7], [6.9,-7.6], [7.1,-7.8], [7.4,-7.8], [8.4,-8.8], [8.4,-9]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[6.9,-4.6], [6.9,-3.9], [7.5,-3.3], [7.7,-3.3]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[7.7,-1.3], [8,-1.3], [8.2,-1.1], [9,-1.1]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[8.6,2.6], [8.6,3.1]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[8.6,3.1], [8.6,4.9]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[9,0.7], [9.7,0.7], [10.2,1.2]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[10.4,-6.3], [10.4,-6.2], [10.9,-5.7], [11.8,-5.7]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[10.5,6.1], [14.5,2.1], [14.5,-1.3], [13.5,-2.3], [13.5,-3.8], [11.8,-5.5], [11.8,-5.7]]},
  {net:'3V3', layer:'front', widthMm:0.22, points:[[11.8,-5.7], [12.2,-6.1]]},
  {net:'RF_VDD', layer:'back', widthMm:0.55, points:[[-2.8,-13.4], [-2.6,-13.4]]},
  {net:'RF_VDD', layer:'back', widthMm:0.55, points:[[-2.6,-13.4], [-2.6,-14.2], [-2.4,-14.4]]},
  {net:'RF_VDD', layer:'back', widthMm:0.55, points:[[-2.6,-13.4], [-2.6,-13.3], [-2.7,-13.2], [-2.6,-13.1], [-2.6,-12.9], [-2.5,-12.8], [-2.5,-12.7], [-2.3,-12.5], [-2.4,-12.4], [-2.4,-11.6], [-1.9,-11.6], [-1.3,-11], [0,-11]]},
  {net:'RF_VDD', layer:'back', widthMm:0.55, points:[[0,-11], [0,-12.8], [0.4,-13.2], [0.4,-13.3]]},
  {net:'RF_VDD', layer:'back', widthMm:0.55, points:[[0,-11], [1.5,-11], [4,-8.5]]},
  {net:'RF_VDD', layer:'front', widthMm:0.55, points:[[-6.1,-12.7], [-5.7,-12.7], [-5,-13.4], [-2.8,-13.4]]},
  {net:'RF_VDD', layer:'front', widthMm:0.55, points:[[-3.1,-10.8], [-2.4,-11.5], [-2.4,-11.6]]},
  {net:'RF_INHIBIT', layer:'front', widthMm:0.16, points:[[-8.1,-8.6], [-8.5,-9], [-8.7,-9], [-9.1,-9.4], [-9.1,-9.8], [-8.6,-10.3], [-8.4,-10.3], [-8.3,-10.2], [-8.1,-10.2], [-7.8,-9.9], [-5.8,-9.9]]},
  {net:'RF_INHIBIT', layer:'front', widthMm:0.16, points:[[-4.3,-7.4], [-3.9,-7.4], [-2.7,-8.6], [0.5,-8.6], [3.7,-11.8]]},
  {net:'RF_INHIBIT', layer:'back', widthMm:0.16, points:[[-8.9,-4.6], [-9.2,-4.9], [-9.2,-7.3], [-8.1,-8.4], [-8.1,-8.6]]},
  {net:'RF_INHIBIT', layer:'back', widthMm:0.16, points:[[-5.8,-9.9], [-4.6,-9.9], [-3.2,-8.5], [-3.2,-8.1], [3.1,-8.1], [3.4,-7.8], [4.4,-7.8], [4.7,-7.5], [7.1,-7.5], [7.8,-6.8]]},
  {net:'GATE_1MHZ', layer:'front', widthMm:0.16, points:[[1.8,-3.1], [3.5,-3.1], [3.5,-1.5], [2.9,-1.5], [2.4,-1], [2.1,-1]]},
  {net:'GATE_1MHZ', layer:'back', widthMm:0.16, points:[[-6.4,-4.6], [-6.2,-4.6], [-5.6,-4], [-3,-4], [-2.6,-4.4], [-0.5,-4.4], [0.8,-3.1], [1.8,-3.1]]},
  {net:'SW_NODE', layer:'back', widthMm:0.5, points:[[-7.1,0.5], [-7.1,0.1], [-6.2,-0.8], [-6.2,-1.3], [-4.1,-3.4]]},
  {net:'SW_NODE', layer:'back', widthMm:0.5, points:[[-6.8,-7.1], [-5,-5.3]]},
  {net:'SW_NODE', layer:'back', widthMm:0.5, points:[[-5,-5.3], [-5,-4.8]]},
  {net:'SW_NODE', layer:'back', widthMm:0.5, points:[[-5,-5.3], [-4.4,-5.3]]},
  {net:'SW_NODE', layer:'back', widthMm:0.5, points:[[-1.2,-5.8], [0,-7]]},
  {net:'SW_NODE', layer:'front', widthMm:0.5, points:[[-4.4,-5.3], [-4.1,-5.3]]},
  {net:'SW_NODE', layer:'front', widthMm:0.5, points:[[-4.1,-5.3], [-4.1,-3.4]]},
  {net:'SW_NODE', layer:'front', widthMm:0.5, points:[[-4.1,-5.3], [-1.7,-5.3], [-1.2,-5.8]]},
  {net:'PZT_HV', layer:'front', widthMm:0.35, points:[[-11,0], [-11,1.1], [-11.5,1.6], [-11.5,3.6], [-9.9,5.2], [-9.8,5.2], [-9.7,5.3], [-9.6,5.2], [-8.3,6.5], [-8.3,7.3], [-9,8]]},
  {net:'PZT_HV', layer:'front', widthMm:0.35, points:[[-4.3,11.8], [-4.1,11.8], [-3.3,11], [-3.3,10.5]]},
  {net:'PZT_HV', layer:'back', widthMm:0.35, points:[[-9,8], [-9.5,8.5], [-9.5,10.7], [-9,11.2], [-9,13.2], [-7.3,14.9], [-6.9,14.9], [-6.8,14.8], [-6.7,14.9], [-5.7,13.9], [-5.7,12.9], [-4.6,11.8], [-2,11.8]]},
  {net:'I_SENSE', layer:'back', widthMm:0.32, points:[[-4.2,13.4], [-1.5,13.4], [1,10.9], [2.4,10.9], [2.9,11.4]]},
  {net:'I_SENSE', layer:'back', widthMm:0.32, points:[[2.9,11.4], [6.2,8.1]]},
  {net:'I_SENSE', layer:'back', widthMm:0.32, points:[[2.9,11.4], [3.8,12.3], [3.9,12.3]]},
  {net:'I_SENSE', layer:'front', widthMm:0.32, points:[[2.7,11], [2.7,11.2], [3.8,12.3], [3.9,12.3]]},
  {net:'NTC_SENSE', layer:'front', widthMm:0.16, points:[[-2.1,-1], [-2.5,-1], [-2.7,-1.2], [-2.7,-1.3], [-2.8,-1.4], [-2.8,-1.6], [-2.9,-1.7], [-2.9,-3.9], [-2.3,-4.5], [-1.1,-4.5], [-0.4,-3.8]]},
  {net:'NTC_SENSE', layer:'front', widthMm:0.16, points:[[-0.4,-5.6], [-0.2,-5.6], [1,-6.8], [2.4,-6.8], [7.3,-11.7], [8.5,-11.7]]},
  {net:'NTC_SENSE', layer:'front', widthMm:0.16, points:[[10.4,-4.6], [11.3,-3.7], [11.8,-3.7], [11.8,-3.5], [11.6,-3.3]]},
  {net:'NTC_SENSE', layer:'front', widthMm:0.16, points:[[11,-10.8], [11.2,-10.6], [11.2,-7.3]]},
  {net:'NTC_SENSE', layer:'front', widthMm:0.16, points:[[11.1,1.2], [11.1,-0.5], [10.1,-1.5], [10.1,-1.8], [11.6,-3.3]]},
  {net:'NTC_SENSE', layer:'front', widthMm:0.16, points:[[11.6,-3.3], [13.4,-1.5], [13.8,-1.5], [14.1,-1.2], [14.1,-0.1], [13.3,0.7]]},
  {net:'NTC_SENSE', layer:'back', widthMm:0.16, points:[[8.5,-11.7], [9.1,-11.7], [10.1,-10.7], [10.9,-10.7], [11,-10.8]]},
  {net:'NTC_SENSE', layer:'back', widthMm:0.16, points:[[10.4,-4.6], [10.8,-5], [10.8,-5.1], [11.2,-5.5], [11.2,-7.3]]},
  {net:'LED_RING', layer:'back', widthMm:0.16, points:[[-15.1,-8.2], [-14,-9.3]]},
  {net:'LED_RING', layer:'back', widthMm:0.16, points:[[-0.2,-17.2], [2,-17.2], [5,-14.2], [9.5,-14.2]]},
  {net:'LED_RING', layer:'back', widthMm:0.16, points:[[11.5,-4.9], [12,-4.9], [12.1,-4.8], [15.3,-4.8]]},
  {net:'LED_RING', layer:'back', widthMm:0.16, points:[[14.7,-8.8], [14.7,-7.6], [15.3,-7], [15.3,-4.8]]},
  {net:'LED_RING', layer:'back', widthMm:0.16, points:[[15.1,8.2], [15.3,8], [15.3,-4.8]]},
  {net:'LED_RING', layer:'front', widthMm:0.16, points:[[-15.1,-8.2], [-15.1,-7.4], [-15.4,-7.1], [-15.4,-5.1], [-15.7,-4.8], [-15.7,6.7], [-14.5,7.9], [-14.5,8.8], [-14.7,9]]},
  {net:'LED_RING', layer:'front', widthMm:0.16, points:[[-14,-9.3], [-9.3,-14], [-5.2,-14], [-2,-17.2], [-0.2,-17.2]]},
  {net:'LED_RING', layer:'front', widthMm:0.16, points:[[-0.5,-2.1], [-0.5,-2.5], [-0.4,-2.6], [-0.4,-2.8], [0.4,-3.6], [0.4,-3.7], [1.1,-4.4], [5.3,-4.4], [7,-2.7], [7.1,-2.7], [8.2,-1.6], [8.6,-1.6], [9.7,-2.7], [9.7,-4.8], [10.2,-5.3], [10.6,-5.3], [10.8,-5.1], [11.3,-5.1], [11.5,-4.9]]},
  {net:'LED_RING', layer:'front', widthMm:0.16, points:[[0.5,17.2], [2,15.7], [7.2,15.7], [13.7,9.2], [13.7,8.9], [14,8.6], [14,8.5], [14.3,8.2], [15.1,8.2]]},
  {net:'LED_RING', layer:'front', widthMm:0.16, points:[[9.5,-14.2], [14.7,-9], [14.7,-8.8]]},
  {net:'CC1', layer:'front', widthMm:0.16, points:[[-14.2,4.5], [-14,4.7], [-14,6.5]]},
  {net:'CC1', layer:'front', widthMm:0.16, points:[[-13.8,-8.3], [-13.5,-8.3], [-13.1,-7.9], [-13,-8], [-12.9,-8], [-12.8,-7.9], [-12.6,-7.9], [-12.3,-8.2], [-11.9,-8.2], [-11,-7.3], [-10.9,-7.3]]},
  {net:'CC1', layer:'front', widthMm:0.16, points:[[-13.3,1.2], [-12.9,1.6], [-12.9,2.8], [-13.3,3.2], [-13.3,3.5]]},
  {net:'CC1', layer:'back', widthMm:0.16, points:[[-14.2,4.5], [-13.3,3.6], [-13.3,3.5]]},
  {net:'CC1', layer:'back', widthMm:0.16, points:[[-14,6.5], [-14.6,7.1], [-15,7.1], [-15.5,6.6], [-15.5,6.2], [-16.5,5.2], [-16.5,-4.3], [-16.3,-4.5], [-16.3,-5.8], [-13.8,-8.3]]},
  {net:'CC2', layer:'front', widthMm:0.16, points:[[-14.6,-5.4], [-14.2,-5], [-14.2,-1.5], [-14.5,-1.2]]},
  {net:'CC2', layer:'front', widthMm:0.16, points:[[-12.8,-8.6], [-12.7,-8.7], [-10.7,-8.7], [-10.4,-8.4], [-9.9,-8.4]]},
  {net:'CC2', layer:'back', widthMm:0.16, points:[[-14.6,-5.4], [-14.6,-6.9], [-13.8,-7.7], [-13.5,-7.7], [-12.8,-8.4], [-12.8,-8.6]]},
  {net:'CHG_LED', layer:'front', widthMm:0.16, points:[[-9.4,-0.2], [-9.3,-0.3], [-8.2,-0.3]]},
  {net:'PROG', layer:'back', widthMm:0.16, points:[[-11.1,0.8], [-10.4,1.5], [-10.4,2.8], [-10.6,3], [-10.6,3.4]]},
  {net:'TEMP_OK', layer:'back', widthMm:0.16, points:[[-7.5,3.5], [-7,3.5], [-6.8,3.3], [-6.3,3.3], [-6.2,3.4], [-6.1,3.4], [-6,3.3], [-5,3.3], [-4.9,3.4], [-4.7,3.2], [-4.5,3.2], [-3.5,2.2], [-3,2.2], [-2.6,2.6], [-2.6,2.7], [-1.5,3.8], [-1.1,3.8], [-1,3.7], [-0.4,3.7], [-0.2,3.5], [-0.1,3.5], [0.2,3.2], [0.2,2.6], [0,2.4], [0,2.2], [-0.1,2.1], [0.1,1.9], [-0.1,1.7], [0.2,1.4], [1.2,1.4], [2.4,0.2], [3.6,0.2], [3.7,0.1]]},
  {net:'TEMP_OK', layer:'back', widthMm:0.16, points:[[10.2,-0.5], [10.4,-0.7], [10.4,-3.3]]},
  {net:'TEMP_OK', layer:'front', widthMm:0.16, points:[[-9.2,4.1], [-9.2,4], [-8.6,3.4], [-7.9,3.4], [-7.8,3.5], [-7.5,3.5]]},
  {net:'TEMP_OK', layer:'front', widthMm:0.16, points:[[3.7,0.1], [4,-0.2], [7.5,-0.2], [7.8,-0.5], [10.2,-0.5], [10.2,-0.2]]},
  {net:'PLUG_LOOP', layer:'back', widthMm:0.16, points:[[-13.5,5.5], [-13.5,5.2], [-12.6,4.3], [-12.3,4.3], [-12,4.6], [-10,4.6], [-9.5,4.1], [-8.4,4.1]]},
  {net:'PLUG_LOOP', layer:'front', widthMm:0.16, points:[[-8.4,4.1], [-8.2,4.1]]},
  {net:'RF_PERMIT', layer:'back', widthMm:0.16, points:[[-13.1,-4.7], [-13.1,-6.5], [-12.8,-6.5], [-12.1,-7.2], [-12.1,-10.5], [-7.2,-15.4], [-6.1,-15.4], [-4.9,-16.6], [-0.8,-16.6], [-0.7,-16.5], [0.2,-16.5], [2.4,-14.3], [3.2,-14.3]]},
  {net:'RF_PERMIT', layer:'back', widthMm:0.16, points:[[-12.2,5.5], [-12.1,5.5]]},
  {net:'RF_PERMIT', layer:'back', widthMm:0.16, points:[[4.7,-12.8], [5,-12.5], [5,-11.8], [6.2,-10.6], [6.3,-10.7], [6.8,-10.2], [6.9,-10.2], [7.6,-9.5], [7.6,-8.9], [8,-8.5], [8.1,-8.5], [8.4,-8.2], [8.8,-8.2], [9.3,-7.7], [9.3,-7.6], [9.4,-7.5], [9.4,-7.4], [9.5,-7.3], [9.5,-6.6], [10.3,-5.8]]},
  {net:'RF_PERMIT', layer:'front', widthMm:0.16, points:[[-13.1,-4.7], [-13.1,-4.5], [-13.4,-4.2], [-13.2,-4], [-13.2,-3.8], [-13.7,-3.3], [-13.7,0.7], [-14,1], [-14,1.6], [-13.9,1.7], [-13.9,1.9], [-13.8,2], [-13.8,2.1], [-13.9,2.2], [-13.9,3.4], [-14,3.5], [-14,3.7], [-12.2,5.5]]},
  {net:'RF_PERMIT', layer:'front', widthMm:0.16, points:[[3.2,-14.3], [4.7,-12.8]]},
  {net:'RF_PERMIT', layer:'front', widthMm:0.16, points:[[5.7,-6.2], [6.1,-6.6], [6.1,-7.5], [6.9,-8.3], [7,-8.3], [7.6,-8.9]]},
  {net:'TEMP_REF', layer:'front', widthMm:0.16, points:[[7.9,-5.2], [7.9,-5.1], [7.5,-4.7], [7.5,-4.5], [7.8,-4.2], [7.8,-4.1], [8.5,-3.4], [8.5,-3.3]]},
  {net:'TEMP_REF', layer:'back', widthMm:0.16, points:[[7.9,-5.2], [8.4,-4.7], [8.4,-4.6]]},
  {net:'OPEN_REF', layer:'front', widthMm:0.16, points:[[8.5,-6], [8.5,-6.1], [7.8,-6.8], [7.8,-6.9], [7.5,-7.2], [7.8,-7.5], [7.8,-7.6], [8.6,-8.4], [8.8,-8.4], [9.1,-8.7], [9.1,-10.6], [9.2,-10.7]]},
  {net:'OPEN_REF', layer:'back', widthMm:0.16, points:[[8.9,-10.7], [9.2,-10.7]]},
  {net:'PROBE_OPEN', layer:'back', widthMm:0.16, points:[[7.5,-11.5], [7.5,-11.3], [8.2,-10.6], [8.2,-10.3], [8.4,-10.1], [8.6,-10.1], [8.7,-10], [9.5,-10], [9.6,-10.1], [9.9,-10.1], [10.2,-9.8], [10.2,-9.7], [10.5,-9.4], [10.9,-9.4]]},
  {net:'DRV_BIAS', layer:'back', widthMm:0.36, points:[[-11.5,-8.7], [-11.5,-8.9], [-10.6,-9.8], [-9.4,-9.8], [-9,-10.2]]},
  {net:'DRV_BIAS', layer:'back', widthMm:0.36, points:[[-9,-10.2], [-8.3,-10.9]]},
  {net:'DRV_BIAS', layer:'back', widthMm:0.36, points:[[-9,-10.2], [-8.4,-9.6]]},
  {net:'DRV_BIAS', layer:'back', widthMm:0.36, points:[[-6.7,-2.8], [-6.5,-2.8], [-6.4,-2.7]]},
  {net:'DRV_BIAS', layer:'back', widthMm:0.36, points:[[-3.6,-10.8], [-3.6,-10]]},
  {net:'DRV_BIAS', layer:'back', widthMm:0.36, points:[[-1.4,-13.3], [-1.4,-13.6], [-0.9,-14.1], [-0.9,-14.4]]},
  {net:'DRV_BIAS', layer:'front', widthMm:0.36, points:[[-8.6,-3.9], [-8.6,-4.1], [-8.3,-4.4], [-8.3,-4.5], [-8.2,-4.6], [-8.2,-5.1], [-8.1,-5.2], [-8.1,-5.3], [-8.7,-5.9], [-8.7,-6.8], [-7.5,-8], [-7.5,-8.2], [-7.2,-8.5], [-7.2,-8.7], [-7.8,-9.3], [-7.9,-9.3], [-8.2,-9.6], [-8.4,-9.6]]},
  {net:'DRV_BIAS', layer:'front', widthMm:0.36, points:[[-8.3,-10.9], [-8.1,-11.1], [-6.6,-11.1], [-6.5,-11], [-6.2,-11], [-6.1,-11.1], [-5.9,-11.1], [-4.8,-10], [-3.6,-10], [-3.5,-9.9], [-2.8,-9.9], [-1.4,-11.3], [-1.4,-13.3]]},
  {net:'DRV_BIAS', layer:'front', widthMm:0.36, points:[[-6.8,-3.9], [-6.5,-3.6], [-6.5,-3.5], [-6.6,-3.4], [-6.6,-2.9], [-6.7,-2.8]]},
  {net:'FLY_P', layer:'back', widthMm:0.36, points:[[-6.1,-10.8], [-6.1,-10.9], [-4.5,-12.5], [-4.5,-14.4]]},
  {net:'FLY_N', layer:'back', widthMm:0.36, points:[[-6.5,-14.4], [-6.3,-14.4], [-5.2,-15.5], [-3.8,-15.5], [-3.5,-15.2], [-3.5,-13.5], [-3.6,-13.4], [-3.6,-12.7]]},
  {net:'DRV_OUT', layer:'back', widthMm:0.35, points:[[-8.9,-2.7], [-8.9,-2.8], [-8.2,-3.5], [-8.2,-3.6], [-8.3,-3.7], [-8,-4], [-8,-5], [-8.7,-5.7], [-8.7,-6.9], [-8.2,-7.4], [-8,-7.4]]},
  {net:'MOS_GATE', layer:'front', widthMm:0.35, points:[[-7.2,-5.6], [-8,-6.4], [-8,-6.6], [-6.7,-7.9], [-6.4,-7.9]]},
  {net:'MOS_GATE', layer:'back', widthMm:0.35, points:[[-6.4,-7.9], [-6.1,-7.9], [-4.4,-6.2], [-4.3,-6.2]]},
  {net:'MATCH', layer:'back', widthMm:0.45, points:[[-6.8,5.3], [-6.5,5.3], [-5.5,6.3], [-5.5,6.4], [-5,6.9], [-2.1,6.9], [-2,6.8]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[-8.4,9], [-8.4,9.1], [-4.7,12.8], [-3.7,12.8], [-2.1,11.2], [-2.1,9.1], [-2.2,9], [-2.2,8.9]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[-5.3,7.6], [-5.3,6.5], [-4.8,6]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[-3.9,5.1], [-3.4,5.6]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[-3.4,5.6], [-3.4,7.7], [-2.2,8.9]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[-3.4,5.6], [-3.2,5.4]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[-2.2,8.9], [-1.6,8.3], [-1.5,8.3], [-1.1,7.9], [-1.1,7.7]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[-2,6.6], [-2,6.4], [-1.5,5.9], [-1.4,5.9]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[-1.4,5.4], [-1.4,5.9]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[-1.4,5.9], [-0.5,5.9], [0.6,7], [1.7,7]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[1.7,7], [1.7,9.9]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[1.7,7], [4.8,7], [4.9,7.1], [5.1,7.1], [5.2,7.2], [5.5,7.2], [5.8,6.9], [7,6.9], [7.2,6.7]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[7.2,6.3], [7.2,6.7]]},
  {net:'VMID', layer:'front', widthMm:0.16, points:[[7.2,6.7], [8,6.7], [8.6,7.3], [8.6,7.4]]},
  {net:'VMID', layer:'back', widthMm:0.16, points:[[-4.8,6], [-3.9,5.1]]},
  {net:'VMID', layer:'back', widthMm:0.16, points:[[6.1,4.7], [6.1,4.9], [7.2,6], [7.2,6.3]]},
  {net:'I_AC', layer:'front', widthMm:0.16, points:[[3.7,11], [3.7,10.9], [2.7,9.9], [2.7,8.6], [3.6,7.7], [3.9,7.7]]},
  {net:'I_INV', layer:'front', widthMm:0.16, points:[[6.4,7.7], [7.6,7.7]]},
  {net:'I_INV', layer:'front', widthMm:0.16, points:[[7.6,7.4], [7.6,7.7]]},
  {net:'I_INV', layer:'front', widthMm:0.16, points:[[7.6,7.7], [7.6,8.6]]},
  {net:'I_AMP', layer:'back', widthMm:0.16, points:[[-2.2,-3], [-2,-3], [-1.8,-3.2], [-0.5,-3.2], [-0.2,-2.9], [0.5,-2.9], [1.1,-2.3], [4.2,-2.3], [5.3,-1.2]]},
  {net:'I_AMP', layer:'back', widthMm:0.16, points:[[7.8,4.4], [8.1,4.7], [8.6,4.7], [9,5.1], [9,5.2], [9.3,5.5], [9.3,5.8], [9.4,5.9], [9.4,6], [9.5,6.1], [9.5,7.5]]},
  {net:'I_AMP', layer:'front', widthMm:0.16, points:[[-2.2,-3], [-2.4,-3], [-2.5,-2.9], [-2.4,-2.8], [-2.4,-2], [-2.1,-1.7], [-2.1,-1.5]]},
  {net:'I_AMP', layer:'front', widthMm:0.16, points:[[3.9,9.6], [4.3,10], [4.3,11.1], [4.6,11.4], [6.4,11.4], [7.2,10.6], [7.2,9.9], [7.3,9.8], [7.2,9.7], [7.2,9.6], [7.6,9.2], [7.9,9.2], [8,9.3], [8.1,9.3], [8.6,8.8], [8.6,8.6], [9.5,7.7], [9.5,7.5]]},
  {net:'I_AMP', layer:'front', widthMm:0.16, points:[[4.4,0.6], [4.2,0.8], [3.5,0.8], [3,0.3], [3,-0.1], [3.5,-0.6], [4.7,-0.6], [5.3,-1.2]]},
  {net:'I_AMP', layer:'front', widthMm:0.16, points:[[4.4,2.4], [4.7,2.7], [5.6,2.7], [7,4.1], [7.5,4.1], [7.8,4.4]]},
  {net:'V_AC', layer:'front', widthMm:0.16, points:[[-6.6,9], [-6.6,9.3], [-5.4,10.5], [-4.8,10.5]]},
  {net:'V_SENSE', layer:'back', widthMm:0.16, points:[[-10.2,11.5], [-10.2,11.2], [-10.4,11], [-10.4,8], [-9.4,7], [-8.4,7], [-7.4,8]]},
  {net:'V_SENSE', layer:'back', widthMm:0.16, points:[[-7.4,8], [-7.4,7.9], [-7.2,7.7]]},
  {net:'V_SENSE', layer:'back', widthMm:0.16, points:[[-7.4,8], [-6.4,9]]},
  {net:'V_SENSE', layer:'back', widthMm:0.16, points:[[-6,15.7], [-5.6,16.1], [4.8,16.1], [13,7.9]]},
  {net:'V_SENSE', layer:'back', widthMm:0.16, points:[[1.3,-3.7], [1.4,-3.7], [4.5,-6.8]]},
  {net:'V_SENSE', layer:'back', widthMm:0.16, points:[[13.2,-8.2], [14.4,-7]]},
  {net:'V_SENSE', layer:'front', widthMm:0.16, points:[[-10.2,11.5], [-6,15.7]]},
  {net:'V_SENSE', layer:'front', widthMm:0.16, points:[[-7.2,7.7], [-6.8,7.7], [-6.7,7.6], [-6.3,7.6], [-6.3,7.1], [-5.9,6.7], [-5.9,6.5], [-5.8,6.4], [-5.8,6], [-5,5.2], [-4.7,5.2], [-4.1,5.8], [-4.1,6.2], [-4.7,6.8], [-4.7,8.6], [-5.1,9]]},
  {net:'V_SENSE', layer:'front', widthMm:0.16, points:[[0,-2.1], [0,-2.5], [0.5,-3], [0.6,-3], [1.3,-3.7]]},
  {net:'V_SENSE', layer:'front', widthMm:0.16, points:[[4.5,-6.8], [8.6,-10.9], [8.6,-11], [8.9,-11.3], [9.1,-11.3], [9.3,-11.5], [11.2,-11.5], [13.2,-9.5], [13.2,-8.2]]},
  {net:'V_SENSE', layer:'front', widthMm:0.16, points:[[13,7.9], [13,6.8], [15.1,4.7], [15.1,-2.1], [15.2,-2.2], [15.2,-6.4], [14.8,-6.8], [14.6,-6.8], [14.4,-7]]},
  {net:'V_PHASE', layer:'back', widthMm:0.16, points:[[-7.2,1.6], [-6.6,1.6], [-6.2,1.2], [-6.2,0], [-5.9,-0.3], [-5.9,-0.4], [-5.6,-0.7], [-5.6,-1.1], [-4.8,-1.9], [-4.8,-2], [-4.2,-2.6], [-4.1,-2.6], [-3.5,-3.2], [-3.2,-3.2], [-2.8,-3.6], [-2.3,-3.6], [-2.2,-3.7]]},
  {net:'V_PHASE', layer:'back', widthMm:0.16, points:[[-6.5,6.4], [-5.7,7.2], [-5.7,7.5], [-5.6,7.6], [-5.6,9.9], [-6,10.3], [-6.4,10.3]]},
  {net:'V_PHASE', layer:'back', widthMm:0.16, points:[[-2.2,-3.8], [-2.2,-3.7]]},
  {net:'V_PHASE', layer:'back', widthMm:0.16, points:[[-2.2,-3.7], [-2.1,-3.8]]},
  {net:'V_PHASE', layer:'front', widthMm:0.16, points:[[-7.2,1.6], [-7.2,2], [-6.8,2.4], [-6.8,3.6], [-6.9,3.7], [-6.9,3.9], [-7,4], [-7,4.1], [-6.9,4.2], [-6.9,6], [-6.5,6.4]]},
  {net:'V_PHASE', layer:'front', widthMm:0.16, points:[[-2.1,-3.8], [-1.9,-3.8], [-0.9,-2.8], [-1,-2.7], [-1,-2.1]]},
  {net:'I_PHASE', layer:'back', widthMm:0.16, points:[[-1.6,-2.5], [0.3,-2.5], [0.9,-1.9], [3.2,-1.9], [3.8,-1.3], [3.8,-0.6], [4,-0.4], [4.1,-0.4], [5,0.5], [5.3,0.5], [5.8,1], [5.8,2.9], [6.2,3.3], [6.8,3.3], [7.1,3.6], [7.1,5.2], [7.4,5.5], [7.4,5.6], [7.8,6], [8.1,6]]},
  {net:'I_PHASE', layer:'front', widthMm:0.16, points:[[-1.6,-2.5], [-1.5,-2.4], [-1.5,-2.1]]},
  {net:'I2C_SDA', layer:'back', widthMm:0.16, points:[[-11.6,-2.4], [-11.4,-2.4], [-11,-2], [-8.3,-2], [-8.2,-2.1], [-7.8,-2.1], [-7.6,-1.9], [-6.7,-1.9]]},
  {net:'I2C_SDA', layer:'back', widthMm:0.16, points:[[-4.9,-0.7], [-4.6,-0.7], [-3.1,0.8], [-2.8,0.8], [-2.4,1.2], [-2.4,2], [-1.5,2.9]]},
  {net:'I2C_SDA', layer:'front', widthMm:0.16, points:[[-6.7,-1.9], [-5.9,-1.9], [-5.8,-2]]},
  {net:'I2C_SDA', layer:'front', widthMm:0.16, points:[[-5.8,-2], [-5.2,-2.6], [-5.2,-2.7], [-4.9,-3]]},
  {net:'I2C_SDA', layer:'front', widthMm:0.16, points:[[-5.8,-2], [-5.4,-1.6], [-5.4,-1.5], [-4.9,-1], [-4.9,-0.7]]},
  {net:'I2C_SDA', layer:'front', widthMm:0.16, points:[[-1.5,2.9], [-1.4,2.9], [-1,2.5], [-1,2.1]]},
  {net:'I2C_SCL', layer:'front', widthMm:0.16, points:[[-11.6,-3.2], [-10.7,-3.2], [-10.6,-3.3], [-10,-3.3], [-6.9,-0.2], [-6.4,-0.2]]},
  {net:'I2C_SCL', layer:'front', widthMm:0.16, points:[[-6.4,-0.2], [-6.4,1.7]]},
  {net:'I2C_SCL', layer:'front', widthMm:0.16, points:[[-6.4,-0.2], [-5.1,-0.2], [-5,-0.1], [-4.7,-0.1], [-4.5,-0.3], [-3.4,-0.3]]},
  {net:'I2C_SCL', layer:'front', widthMm:0.16, points:[[-0.6,2.9], [-0.6,2.2], [-0.5,2.1]]},
  {net:'I2C_SCL', layer:'back', widthMm:0.16, points:[[-3.4,-0.3], [-0.6,2.5], [-0.6,2.9]]},
  {net:'ENC_A', layer:'back', widthMm:0.16, points:[[1.1,2.9], [1.2,2.8], [1.2,2.6], [1.4,2.4], [1.3,2.3], [2,1.6], [2,1.5], [2.8,0.7], [3,0.7], [3.1,0.6], [3.2,0.7], [3.6,0.7], [4.1,1.2], [5.1,1.2]]},
  {net:'ENC_A', layer:'front', widthMm:0.16, points:[[1,2.1], [1,2.5], [1.2,2.7], [1.2,2.8], [1.1,2.9]]},
  {net:'ENC_A', layer:'front', widthMm:0.16, points:[[5.1,1.2], [5.8,0.5], [7.5,0.5], [9.6,2.6], [11.5,2.6], [11.8,2.3]]},
  {net:'ENC_B', layer:'front', widthMm:0.16, points:[[0,2.1], [0,4.3], [-0.8,5.1], [0.5,6.4], [5.3,6.4]]},
  {net:'ENC_B', layer:'front', widthMm:0.16, points:[[9.2,9.2], [10.2,8.2], [10.2,7.1]]},
  {net:'ENC_B', layer:'front', widthMm:0.16, points:[[9.6,3.8], [10,3.8], [10.6,4.4], [10.6,4.5], [10.7,4.6]]},
  {net:'ENC_B', layer:'front', widthMm:0.16, points:[[10.7,4.6], [10.7,5]]},
  {net:'ENC_B', layer:'front', widthMm:0.16, points:[[10.7,4.6], [11.2,4.6], [12.5,3.3], [12.5,1.3], [11.9,0.7], [11.9,0.2]]},
  {net:'ENC_B', layer:'back', widthMm:0.16, points:[[5.3,6.4], [5.5,6.4], [6.2,7.1], [6.8,7.1], [7.3,7.6], [7.3,8.9], [7.5,9.1], [8.1,9.1], [8.3,9.3], [9.1,9.3], [9.2,9.2]]},
  {net:'ENC_B', layer:'back', widthMm:0.16, points:[[10.2,7.1], [10.2,6.5], [10.7,6], [10.7,5]]},
  {net:'ENC_B', layer:'back', widthMm:0.16, points:[[11.8,0], [11.8,0.1], [11.9,0.2]]},
  {net:'ENC_BTN', layer:'front', widthMm:0.16, points:[[0.5,2.1], [0.5,3.3], [0.7,3.5], [1.3,3.5], [1.7,3.9], [2.6,3.9], [3.4,3.1], [4.2,3.1], [4.3,3.2], [4.4,3.1], [5.4,3.1], [7.4,5.1], [7.6,5.1], [7.7,5], [8,5.3], [8,5.4], [8.1,5.5], [8.2,5.5], [8.8,6.1], [8.9,6.1], [9.4,5.6], [9.4,5.1], [9.6,4.9], [9.8,4.9], [10,4.7]]},
  {net:'ENC_BTN', layer:'back', widthMm:0.16, points:[[10,4.7], [10.3,4.4], [10.5,4.4], [11.1,3.8], [11.1,3.5], [11,3.4], [11.1,3.3], [11,3.2], [11.1,3.1], [11.1,2.8], [11,2.7], [11,-0.4], [11.8,-1.2]]},
  {net:'SWDIO', layer:'front', widthMm:0.16, points:[[2.1,1], [2.6,1], [2.8,1.2], [3,1.2], [3.1,1.3]]},
  {net:'SWDIO', layer:'front', widthMm:0.16, points:[[2.6,5.3], [2.7,5.2], [2.7,4.3], [2.9,4.1], [3.2,4.1], [3.3,4], [3.5,4], [3.7,3.8]]},
  {net:'SWDIO', layer:'back', widthMm:0.16, points:[[3.1,1.3], [3.3,1.1], [3.8,1.6], [3.7,1.7], [3.7,1.8], [3.8,1.9], [3.8,3.5], [3.7,3.6], [3.7,3.8]]},
  {net:'SWCLK', layer:'front', widthMm:0.16, points:[[2.1,1.5], [2.1,2.3], [2.7,2.9], [2.7,3]]},
  {net:'SWCLK', layer:'front', widthMm:0.16, points:[[3.8,5.3], [4,5.1], [4,4.5]]},
  {net:'SWCLK', layer:'back', widthMm:0.16, points:[[2.7,3], [2.7,3.1], [2.8,3.2], [2.5,3.5], [2.5,3.7], [2.4,3.8], [2.4,3.9], [2.7,4.2], [2.8,4.1], [3.1,4.4], [3.2,4.4], [3.4,4.6], [3.5,4.5], [4,4.5]]},
  {net:'LED_A1', layer:'back', widthMm:0.16, points:[[13,9], [14.7,9]]},
  {net:'LED_A1', layer:'front', widthMm:0.16, points:[[11.3,6.3], [11.3,7.3], [13,9]]},
  {net:'LED_A2', layer:'front', widthMm:0.16, points:[[-0.5,17.2], [-0.4,17.2], [0.7,16.1], [0.7,15.2], [-0.3,14.2], [-0.3,13.5], [0.5,12.7], [0.5,12.6]]},
  {net:'LED_A3', layer:'front', widthMm:0.16, points:[[-15.2,8.1], [-15.1,8.2]]},
  {net:'LED_A3', layer:'front', widthMm:0.16, points:[[-10.5,6.3], [-10.4,6.3]]},
  {net:'LED_A3', layer:'back', widthMm:0.16, points:[[-15.2,8.1], [-13.3,8.1], [-11.5,6.3], [-10.5,6.3]]},
  {net:'LED_A4', layer:'back', widthMm:0.16, points:[[-11.8,-5.5], [-11,-6.3], [-10.4,-6.3]]},
  {net:'LED_A4', layer:'front', widthMm:0.16, points:[[-14.7,-9], [-14.7,-8.7], [-14.5,-8.5], [-14.5,-8.3], [-14.4,-8.2], [-14.4,-7.7], [-14.2,-7.5], [-14.2,-7.3], [-14.3,-7.2], [-14.3,-7], [-13,-5.7], [-12.6,-5.7], [-12.4,-5.5], [-11.8,-5.5]]},
  {net:'LED_A5', layer:'front', widthMm:0.16, points:[[-0.8,-15.9], [-0.3,-16.4], [-0.1,-16.4], [0.5,-17], [0.5,-17.2]]},
  {net:'LED_A5', layer:'front', widthMm:0.16, points:[[0,-14.4], [0,-13.5], [0.2,-13.3], [0.2,-12.9], [0.5,-12.6]]},
  {net:'LED_A5', layer:'back', widthMm:0.16, points:[[-0.8,-15.9], [-0.8,-15.7], [0,-14.9], [0,-14.4]]},
  {net:'LED_A6', layer:'front', widthMm:0.16, points:[[11.3,-6.3], [11.9,-6.9], [12.8,-6.9], [13.6,-7.7], [13.7,-7.7], [13.9,-7.9], [13.9,-8], [14.1,-8.2], [14.3,-8.2], [14.4,-8.1], [14.4,-8], [14.6,-7.8], [15,-8.2], [15.1,-8.2]]},
  {net:'SERIES', layer:'back', widthMm:0.45, points:[[-6.8,2.6], [-6,2.6], [-5.1,1.7], [-5.1,0.5]]}
];

// Plated through vias; 0.6 mm finished land, 0.15 mm radial annulus.
// Fill, planarize and copper-cap any hole intersecting an SMT land.
export const VIAS = [
  {net:'GND', x:1.9, y:3.3, drillMm:0.3, padMm:0.6},
  {net:'GND', x:2.6, y:-6.2, drillMm:0.3, padMm:0.6},
  {net:'GND', x:0, y:15.4, drillMm:0.3, padMm:0.6},
  {net:'GND', x:6, y:14, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-7, y:13.7, drillMm:0.3, padMm:0.6},
  {net:'GND', x:14.5, y:6.2, drillMm:0.3, padMm:0.6},
  {net:'GND', x:14.5, y:-6.2, drillMm:0.3, padMm:0.6},
  {net:'GND', x:0, y:-15.8, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-7, y:-13.1, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-14.8, y:6.4, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-0.6, y:-13.4, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-3.6, y:-11.8, drillMm:0.3, padMm:0.6},
  {net:'GND', x:10.3, y:-7.7, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-10.1, y:-7.3, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-3.4, y:-6.5, drillMm:0.3, padMm:0.6},
  {net:'GND', x:6.6, y:-6.1, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-6.4, y:-5.6, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-10.3, y:-4.1, drillMm:0.3, padMm:0.6},
  {net:'GND', x:14, y:-4.1, drillMm:0.3, padMm:0.6},
  {net:'GND', x:5.6, y:-3.2, drillMm:0.3, padMm:0.6},
  {net:'GND', x:6.6, y:-2.3, drillMm:0.3, padMm:0.6},
  {net:'GND', x:8.4, y:-2.3, drillMm:0.3, padMm:0.6},
  {net:'GND', x:11.3, y:-2, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-9.8, y:2.6, drillMm:0.3, padMm:0.6},
  {net:'GND', x:11.7, y:3.2, drillMm:0.3, padMm:0.6},
  {net:'GND', x:10.4, y:3.3, drillMm:0.3, padMm:0.6},
  {net:'GND', x:4.9, y:4.4, drillMm:0.3, padMm:0.6},
  {net:'GND', x:5, y:7.8, drillMm:0.3, padMm:0.6},
  {net:'GND', x:6, y:10.7, drillMm:0.3, padMm:0.6},
  {net:'GND', x:-3.2, y:2.9, drillMm:0.3, padMm:0.6},
  {net:'VBUS_5V', x:-13, y:-7.3, drillMm:0.3, padMm:0.6},
  {net:'VBUS_5V', x:-9.9, y:-5, drillMm:0.3, padMm:0.6},
  {net:'VBUS_5V', x:-10.5, y:-2.7, drillMm:0.3, padMm:0.6},
  {net:'VBUS_5V', x:-14.5, y:2, drillMm:0.3, padMm:0.6},
  {net:'VBUS_5V', x:-14.9, y:-4.7, drillMm:0.3, padMm:0.6},
  {net:'VBAT', x:2.7, y:-11.8, drillMm:0.3, padMm:0.6},
  {net:'VBAT', x:-4.2, y:-1.2, drillMm:0.3, padMm:0.6},
  {net:'VBAT', x:-7, y:-1.1, drillMm:0.3, padMm:0.6},
  {net:'VBAT', x:7.6, y:1.5, drillMm:0.3, padMm:0.6},
  {net:'VBAT', x:6.8, y:2.5, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:6.3, y:-11.5, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:8.4, y:-9, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:6.3, y:-4.6, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:7.7, y:-3.3, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:12.2, y:-6.1, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:7.7, y:-1.3, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:10.1, y:5.7, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:8.6, y:3.8, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:6.7, y:1.1, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:6.3, y:6.2, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:4.8, y:5.8, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:6.4, y:9.6, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:7.9, y:9.9, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:-11.1, y:5.7, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:-6.3, y:4.1, drillMm:0.3, padMm:0.6},
  {net:'3V3', x:-8.4, y:10.3, drillMm:0.3, padMm:0.6},
  {net:'RF_VDD', x:-2.4, y:-11.6, drillMm:0.3, padMm:0.6},
  {net:'RF_VDD', x:-6.1, y:-12.7, drillMm:0.3, padMm:0.6},
  {net:'RF_VDD', x:-2.8, y:-13.4, drillMm:0.3, padMm:0.6},
  {net:'RF_INHIBIT', x:3.7, y:-11.8, drillMm:0.3, padMm:0.6},
  {net:'RF_INHIBIT', x:-3.2, y:-8.1, drillMm:0.3, padMm:0.6},
  {net:'RF_INHIBIT', x:-8.1, y:-8.6, drillMm:0.3, padMm:0.6},
  {net:'RF_INHIBIT', x:-5.8, y:-9.9, drillMm:0.3, padMm:0.6},
  {net:'GATE_1MHZ', x:1.8, y:-3.1, drillMm:0.3, padMm:0.6},
  {net:'SW_NODE', x:-1.2, y:-5.8, drillMm:0.3, padMm:0.6},
  {net:'SW_NODE', x:-4.4, y:-5.3, drillMm:0.3, padMm:0.6},
  {net:'SW_NODE', x:-4.1, y:-3.4, drillMm:0.3, padMm:0.6},
  {net:'PZT_HV', x:-9, y:8, drillMm:0.3, padMm:0.6},
  {net:'PZT_HV', x:-4.3, y:11.8, drillMm:0.3, padMm:0.6},
  {net:'I_SENSE', x:3.9, y:12.3, drillMm:0.3, padMm:0.6},
  {net:'NTC_SENSE', x:8.5, y:-11.7, drillMm:0.3, padMm:0.6},
  {net:'NTC_SENSE', x:11, y:-10.8, drillMm:0.3, padMm:0.6},
  {net:'NTC_SENSE', x:11.2, y:-7.3, drillMm:0.3, padMm:0.6},
  {net:'NTC_SENSE', x:10.4, y:-4.6, drillMm:0.3, padMm:0.6},
  {net:'LED_RING', x:-0.2, y:-17.2, drillMm:0.3, padMm:0.6},
  {net:'LED_RING', x:9.5, y:-14.2, drillMm:0.3, padMm:0.6},
  {net:'LED_RING', x:-14, y:-9.3, drillMm:0.3, padMm:0.6},
  {net:'LED_RING', x:14.7, y:-8.8, drillMm:0.3, padMm:0.6},
  {net:'LED_RING', x:-15.1, y:-8.2, drillMm:0.3, padMm:0.6},
  {net:'LED_RING', x:11.5, y:-4.9, drillMm:0.3, padMm:0.6},
  {net:'LED_RING', x:15.1, y:8.2, drillMm:0.3, padMm:0.6},
  {net:'CC1', x:-13.3, y:1.2, drillMm:0.3, padMm:0.6},
  {net:'CC1', x:-13.3, y:3.5, drillMm:0.3, padMm:0.6},
  {net:'CC1', x:-14.2, y:4.5, drillMm:0.3, padMm:0.6},
  {net:'CC1', x:-14, y:6.5, drillMm:0.3, padMm:0.6},
  {net:'CC1', x:-13.8, y:-8.3, drillMm:0.3, padMm:0.6},
  {net:'CC2', x:-14.6, y:-5.4, drillMm:0.3, padMm:0.6},
  {net:'CC2', x:-14.5, y:-1.2, drillMm:0.3, padMm:0.6},
  {net:'CC2', x:-12.8, y:-8.6, drillMm:0.3, padMm:0.6},
  {net:'CHG_STAT', x:-8.6, y:0.8, drillMm:0.3, padMm:0.6},
  {net:'TEMP_OK', x:10.2, y:-0.5, drillMm:0.3, padMm:0.6},
  {net:'TEMP_OK', x:3.7, y:0.1, drillMm:0.3, padMm:0.6},
  {net:'TEMP_OK', x:-7.5, y:3.5, drillMm:0.3, padMm:0.6},
  {net:'PLUG_LOOP', x:-8.4, y:4.1, drillMm:0.3, padMm:0.6},
  {net:'RF_PERMIT', x:5.7, y:-6.2, drillMm:0.3, padMm:0.6},
  {net:'RF_PERMIT', x:7.6, y:-8.9, drillMm:0.3, padMm:0.6},
  {net:'RF_PERMIT', x:3.2, y:-14.3, drillMm:0.3, padMm:0.6},
  {net:'RF_PERMIT', x:4.7, y:-12.8, drillMm:0.3, padMm:0.6},
  {net:'RF_PERMIT', x:-12.2, y:5.5, drillMm:0.3, padMm:0.6},
  {net:'RF_PERMIT', x:-13.1, y:-4.7, drillMm:0.3, padMm:0.6},
  {net:'TEMP_REF', x:7.9, y:-5.2, drillMm:0.3, padMm:0.6},
  {net:'OPEN_REF', x:9.2, y:-10.7, drillMm:0.3, padMm:0.6},
  {net:'DRV_BIAS', x:-1.4, y:-13.3, drillMm:0.3, padMm:0.6},
  {net:'DRV_BIAS', x:-8.3, y:-10.9, drillMm:0.3, padMm:0.6},
  {net:'DRV_BIAS', x:-3.6, y:-10, drillMm:0.3, padMm:0.6},
  {net:'DRV_BIAS', x:-8.4, y:-9.6, drillMm:0.3, padMm:0.6},
  {net:'DRV_BIAS', x:-6.7, y:-2.8, drillMm:0.3, padMm:0.6},
  {net:'MOS_GATE', x:-8, y:-6.4, drillMm:0.3, padMm:0.6},
  {net:'MOS_GATE', x:-6.4, y:-7.9, drillMm:0.3, padMm:0.6},
  {net:'VMID', x:-3.9, y:5.1, drillMm:0.3, padMm:0.6},
  {net:'VMID', x:-4.8, y:6, drillMm:0.3, padMm:0.6},
  {net:'VMID', x:7.2, y:6.3, drillMm:0.3, padMm:0.6},
  {net:'VMID', x:-8.4, y:9, drillMm:0.3, padMm:0.6},
  {net:'I_AMP', x:-2.2, y:-3, drillMm:0.3, padMm:0.6},
  {net:'I_AMP', x:5.3, y:-1.2, drillMm:0.3, padMm:0.6},
  {net:'I_AMP', x:7.8, y:4.4, drillMm:0.3, padMm:0.6},
  {net:'I_AMP', x:9.5, y:7.5, drillMm:0.3, padMm:0.6},
  {net:'V_SENSE', x:13.2, y:-8.2, drillMm:0.3, padMm:0.6},
  {net:'V_SENSE', x:14.4, y:-7, drillMm:0.3, padMm:0.6},
  {net:'V_SENSE', x:4.5, y:-6.8, drillMm:0.3, padMm:0.6},
  {net:'V_SENSE', x:1.3, y:-3.7, drillMm:0.3, padMm:0.6},
  {net:'V_SENSE', x:-7.2, y:7.7, drillMm:0.3, padMm:0.6},
  {net:'V_SENSE', x:13, y:7.9, drillMm:0.3, padMm:0.6},
  {net:'V_SENSE', x:-10.2, y:11.5, drillMm:0.3, padMm:0.6},
  {net:'V_SENSE', x:-6, y:15.7, drillMm:0.3, padMm:0.6},
  {net:'V_PHASE', x:-2.1, y:-3.8, drillMm:0.3, padMm:0.6},
  {net:'V_PHASE', x:-7.2, y:1.6, drillMm:0.3, padMm:0.6},
  {net:'V_PHASE', x:-6.5, y:6.4, drillMm:0.3, padMm:0.6},
  {net:'I_PHASE', x:-1.6, y:-2.5, drillMm:0.3, padMm:0.6},
  {net:'I2C_SDA', x:-11.6, y:-2.4, drillMm:0.3, padMm:0.6},
  {net:'I2C_SDA', x:-6.7, y:-1.9, drillMm:0.3, padMm:0.6},
  {net:'I2C_SDA', x:-4.9, y:-0.7, drillMm:0.3, padMm:0.6},
  {net:'I2C_SDA', x:-1.5, y:2.9, drillMm:0.3, padMm:0.6},
  {net:'I2C_SCL', x:-3.4, y:-0.3, drillMm:0.3, padMm:0.6},
  {net:'I2C_SCL', x:-0.6, y:2.9, drillMm:0.3, padMm:0.6},
  {net:'ENC_A', x:5.1, y:1.2, drillMm:0.3, padMm:0.6},
  {net:'ENC_A', x:1.1, y:2.9, drillMm:0.3, padMm:0.6},
  {net:'ENC_A', x:11.8, y:2.3, drillMm:0.3, padMm:0.6},
  {net:'ENC_B', x:11.9, y:0.2, drillMm:0.3, padMm:0.6},
  {net:'ENC_B', x:10.7, y:5, drillMm:0.3, padMm:0.6},
  {net:'ENC_B', x:5.3, y:6.4, drillMm:0.3, padMm:0.6},
  {net:'ENC_B', x:10.2, y:7.1, drillMm:0.3, padMm:0.6},
  {net:'ENC_B', x:9.2, y:9.2, drillMm:0.3, padMm:0.6},
  {net:'ENC_BTN', x:10, y:4.7, drillMm:0.3, padMm:0.6},
  {net:'SWDIO', x:3.7, y:3.8, drillMm:0.3, padMm:0.6},
  {net:'SWDIO', x:3.1, y:1.3, drillMm:0.3, padMm:0.6},
  {net:'SWCLK', x:4, y:4.5, drillMm:0.3, padMm:0.6},
  {net:'SWCLK', x:2.7, y:3, drillMm:0.3, padMm:0.6},
  {net:'LED_A1', x:14.7, y:9, drillMm:0.3, padMm:0.6},
  {net:'LED_A1', x:13, y:9, drillMm:0.3, padMm:0.6},
  {net:'LED_A3', x:-15.2, y:8.1, drillMm:0.3, padMm:0.6},
  {net:'LED_A3', x:-10.5, y:6.3, drillMm:0.3, padMm:0.6},
  {net:'LED_A4', x:-10.4, y:-6.3, drillMm:0.3, padMm:0.6},
  {net:'LED_A4', x:-11.8, y:-5.5, drillMm:0.3, padMm:0.6},
  {net:'LED_A5', x:0, y:-14.4, drillMm:0.3, padMm:0.6},
  {net:'LED_A5', x:-0.8, y:-15.9, drillMm:0.3, padMm:0.6}
];
