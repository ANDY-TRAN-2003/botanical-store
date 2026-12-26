// Minh hoạ tạm thời (tự vẽ). Thay bằng ảnh thật khi Admin tải lên.
const G = '#477A35', D = '#294A2D', S = '#A6B68C', O = '#7D925F', T = '#C9B79C', W = '#FFFFFF'
const Leaf = ({ x, y, r, s = 1, c = G }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d="M0 0C-34-14-36-58 0-78C36-58 34-14 0 0Z" fill={c} />
    <path d="M0 0V-66" stroke={W} strokeOpacity=".35" strokeWidth="2" />
  </g>
)
const Pot = ({ c = W }) => (<g><path d="M62 132H138L128 185H72Z" fill={c} stroke={S} strokeWidth="2" /><rect x="56" y="124" width="88" height="12" rx="4" fill={c} stroke={S} strokeWidth="2" /></g>)

const ART = {
  monstera: () => (<><Leaf x={100} y={128} r={-52} s={1.15} c={D} /><Leaf x={100} y={128} r={48} s={1.15} /><Leaf x={98} y={126} r={-14} s={1.45} /><Leaf x={104} y={126} r={24} s={1.1} c={O} />
    <path d="M72 62l20 8M70 80l24 6M128 68l-20 10" stroke="#EAF2E7" strokeWidth="6" strokeLinecap="round" /><Pot /></>),
  snake: () => (<>{[[80,-12,D],[96,-3,G],[112,8,O],[122,18,D],[90,6,S]].map(([x,r,c]) => <path key={x} transform={`rotate(${r} ${x} 130)`} d={`M${x-10} 130C${x-14} 90 ${x-6} 50 ${x} 28C${x+6} 50 ${x+14} 90 ${x+10} 130Z`} fill={c} />)}<Pot c={T} /></>),
  zz: () => (<>{[-35,0,32].map((a) => <g key={a} transform={`rotate(${a} 100 130)`}><path d="M100 130V40" stroke={D} strokeWidth="4" />{[50,72,94].map((y) => <g key={y}><Leaf x={100} y={y} r={-60} s={0.38} /><Leaf x={100} y={y} r={60} s={0.38} c={D} /></g>)}</g>)}<Pot /></>),
  hanging: () => (<><path d="M100 8L66 80M100 8L134 80" stroke={T} strokeWidth="2" />{[[68,100,200],[82,120,170],[60,135,190],[132,105,160],[120,138,185],[140,140,170]].map(([x,y,r]) => <g key={x}><path d={`M100 80Q${x} 80 ${x} ${y}`} stroke={G} fill="none" /><Leaf x={x} y={y} r={r} s={0.4} /></g>)}<Leaf x={90} y={82} r={-30} s={0.6} /><Leaf x={112} y={82} r={30} s={0.6} c={D} /><path d="M64 80H136C132 112 118 122 100 122S68 112 64 80Z" fill={W} stroke={S} strokeWidth="2" /></>),
  succulent: () => (<>{[-75,-45,-15,15,45,75].map((a, i) => <Leaf key={a} x={100} y={130} r={a} s={0.75} c={i % 2 ? O : S} />)}{[-30,0,30].map((a) => <Leaf key={a} x={100} y={128} r={a} s={0.5} c={G} />)}<Pot c={T} /></>),
  cactus: () => (<><rect x="78" y="62" width="44" height="80" rx="22" fill={G} /><path d="M90 70V132M100 66V132M110 70V132" stroke={W} strokeOpacity=".5" strokeDasharray="2 9" strokeWidth="3" /><circle cx="100" cy="60" r="8" fill="#D9A5A0" /><Pot c={T} /></>),
  seeds: () => (<><rect x="55" y="35" width="90" height="135" rx="8" fill={W} stroke={S} strokeWidth="2" /><rect x="55" y="35" width="90" height="24" rx="8" fill={G} /><Leaf x={100} y={125} r={-30} s={0.6} /><Leaf x={100} y={125} r={30} s={0.6} c={O} /><path d="M75 143h50M82 155h36" stroke={S} strokeWidth="4" strokeLinecap="round" /></>),
  sprout: () => (<><rect x="35" y="140" width="130" height="30" rx="6" fill={T} />{[60,100,140].map((x) => <g key={x}><path d={`M${x} 140V105`} stroke={G} strokeWidth="4" /><Leaf x={x} y={108} r={-55} s={0.4} /><Leaf x={x} y={108} r={55} s={0.4} c={O} /></g>)}</>),
  terrarium: () => (<><path d="M75 40H125C150 65 165 90 165 120C165 155 140 175 100 175S35 155 35 120C35 90 50 65 75 40Z" fill="#fff" fillOpacity=".6" stroke={S} strokeWidth="3" /><path d="M42 140Q100 125 158 140C150 162 130 172 100 172S50 162 42 140Z" fill={T} /><Leaf x={85} y={138} r={-20} s={0.8} /><Leaf x={110} y={138} r={25} s={0.65} c={D} /><Leaf x={128} y={140} r={50} s={0.35} c={O} /><rect x="72" y="30" width="56" height="12" rx="5" fill={O} /></>),
  pot: () => (<g transform="translate(-30 -62) scale(1.3)"><Pot /></g>),
  can: () => (<><rect x="65" y="80" width="75" height="85" rx="14" fill={O} /><path d="M65 130L25 72" stroke={O} strokeWidth="9" strokeLinecap="round" /><path d="M140 95c38 0 38 55 0 55M80 80c5-30 40-30 46 0" fill="none" stroke={D} strokeWidth="7" /></>),
  shovel: () => (<>{[-28,0,28].map((a) => <g key={a} transform={`rotate(${a} 100 170)`}><rect x="95" y="100" width="10" height="70" rx="5" fill={T} /><path d="M84 45H116L112 90Q100 104 88 90Z" fill={O} /></g>)}</>),
  soil: () => (<><path d="M55 50H145L155 170H45Z" fill={T} /><path d="M55 50H145V68H55Z" fill={O} /><circle cx="100" cy="118" r="30" fill={W} /><Leaf x={100} y={136} r={0} s={0.45} /></>),
}

export default function Art({ type, label, className = '' }) {
  const Draw = ART[type] ?? ART.monstera
  return (<svg viewBox="0 0 200 200" role="img" aria-label={label} className={className}><ellipse cx="100" cy="183" rx="62" ry="6" fill={D} opacity=".08" /><Draw /></svg>)
}
