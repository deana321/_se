// Shared shapes are drawn in a small local coordinate system so they also fit the garden and avatars.
const greens = ['#789958', '#b1c569', '#669466', '#91b563']
const petals = ['#fffef1', '#fff6cc', '#ffbc51', '#fffdf5', '#ffa488']
function Flowers({ x, y, width, count }: { x: number; y: number; width: number; count: number }) {
  return Array.from({ length: count }, (_, i) => <g key={i} transform={`translate(${x + i * width / count} ${y + 8 * Math.sin(i * 10)}) scale(${.48 + .28 * Math.cos(i * 8)})`}>
    <path d="M0 33Q3 18 0 0M0 26Q-14 25-15 13Q-4 12 0 26M1 20Q3 7 15 9Q12 18 1 20" stroke="#75954e" strokeWidth="2.5" fill="#789e57" />
    {[0, 72, 144, 216, 288].map(a => <ellipse key={a} cy="-7" rx="4.6" ry="7" transform={`rotate(${a})`} fill={petals[i % 5]} />)}
    <circle r="5" fill="#f4a73f" />
  </g>)
}

function Pines({ x, y, count, size, color }: { x: number; y: number; count: number; size: number; color: string }) {
  return <g fill={color}>{Array.from({ length: count }, (_, i) => <path key={i} transform={`translate(${x + i * 37 * size} ${y + 12 * Math.cos(i * 9)}) scale(${size * (.82 + .28 * Math.sin(i * 17))})`}
    d="M-4 0v-25q-19 3-33-1 14-13 21-32-6 3-15 1 12-16 19-32l-12 2q17-24 24-52 7 29 23 51l-12-2q9 20 20 32l-13-1q6 19 18 31-14 5-32 3V0z" />)}</g>
}

function Leaves({ x, y, scale }: { x: number; y: number; scale: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>{[-70, -44, -17, 12, 38, 66].map((r, i) => <g key={r} transform={`rotate(${r}) scale(${.8 + .32 * Math.sin(i * 8)})`}>
    <path d="M0 0Q-33-29-8-63Q14-53 0 0" fill={greens[i % 4]} />
    <path d="M0 0Q-8-27-7-42" fill="none" stroke="#dae49d" strokeWidth="1.8" opacity=".55" />
  </g>)}</g>
}

function Mushroom({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale}) rotate(-9)`}>
    <path fill="#ffe9b3" d="M-6-22q-9 29 5 25 16 1 7-26" />
    <path fill="#dc6941" d="M-23-19C-21-45 10-53 23-23Q28-11-19-14Q-24-15-23-19" />
    <path d="M-14-26l2-2M0-33h1M12-24h1M-4-22h1" stroke="#fff3cd" strokeWidth="6" strokeLinecap="round" />
  </g>
}

function Face() {
  return <g stroke="#874326" strokeWidth="2.6" strokeLinejoin="round">
    <path fill="#cb6934" d="M-66-15Q-83-46-67-66Q-52-77-29-43M33-42Q53-78 68-67Q87-49 65-11" />
    <path fill="#8c432c" stroke="none" d="M-61-18Q-72-45-64-54Q-55-57-43-34M46-33Q59-59 65-54Q74-44 60-14" />
    <path fill="#ed9043" d="M-68 1C-69-26-43-48-15-49Q-21-53-24-60Q-10-61 0-53L-3-63Q14-60 21-47Q58-41 67-4Q71 9 77 14L70 15Q80 20 80 25L73 26C67 71-52 71-68 36Q-78 31-79 24L-72 23L-80 18Q-70 12-68 1Z" />
    <path fill="#ffc36b" stroke="none" d="M-63-7Q-50-42-15-44Q-8-44-13-50L4-45L4-53L19-44Q52-34 57-17Q0-55-63-7" />
    <path fill="#fff0c6" stroke="none" d="M-70 21Q-65-3-44 6Q-26 15-15 5Q-4-4 8 5Q22 16 40 6Q64-5 72 23Q66 51 7 54Q-58 56-70 21" />
    <g fill="#f68f69" stroke="none" opacity=".85"><ellipse cx="-47" cy="20" rx="12" ry="6.5"/><ellipse cx="43" cy="20" rx="12" ry="6.5"/></g>
    <path fill="#652f22" d="M-15 18Q-2 25 10 17Q7 35-2 35Q-11 35-15 18" />
    <path fill="#fa9270" stroke="none" d="M-10 29Q-2 24 5 29Q-1 39-10 29" />
    <path fill="none" stroke="#66301d" strokeWidth="3.1" strokeLinecap="round" d="M-20 16Q-12 24-3 15Q6 23 15 15M-3 15V9" />
    <path fill="#532a20" stroke="none" d="M-10 7Q-9 1 2 4Q7 6-3 12Q-8 11-10 7" />
    {[-36, 30].map(x => <g key={x} transform={`translate(${x} 0)`} stroke="none"><ellipse rx="6.8" ry="9.2" fill="#43271d"/><circle cx="-2" cy="-3" r="2.6" fill="white"/><circle cx="3" cy="4" r="1.2" fill="#f9c689"/></g>)}
    <path fill="none" stroke="#984c29" strokeWidth="3.5" strokeLinecap="round" d="M-44-18q5-5 11-3M25-21q7-2 12 4" />
  </g>
}

export function Avatar() {
  return <svg className="avatar" viewBox="-92 -88 184 184" aria-hidden="true"><g transform="translate(0 15) rotate(-7)"><Face /></g><path d="M-34 81l2-26 32 13 32-14v32L0 75z" fill="#3a7754" /></svg>
}

export function Conductor() {
  return <g stroke="#864225" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path fill="#d97032" d="M27 153Q94 198 156 138C199 98 186 14 128 17C90 16 72 62 100 87Q122 105 137 78Q143 60 125 59C163 83 117 125 86 96Q43 63 81 7C135-62 241-7 224 95Q207 202 45 178Z" transform="translate(2 -6) scale(.9 .86)" />
    <path fill="#eb8636" d="M29 134Q157 176 165 74C169 23 134 9 107 24C74 40 105 83 118 66C133 47 103 49 119 61C89 61 96 13 137 21C174 26 172 89 131 101C73 118 45 53 72 9C108-47 184-22 199 39C219 127 129 171 31 149Z" />
    <path fill="#ffbe5d" stroke="none" d="M72 67Q74 92 100 101L87 101Q111 116 141 97L128 110Q169 101 183 58Q177 132 84 137Q133 144 160 118Q115 165 44 141L63 112Z" />
    <path stroke="#ffb456" strokeWidth="6" fill="none" d="M85 14Q116-34 163 1M173 9l4 6" />
    <path fill="#c96331" d="M-20 134Q-44 129-55 142Q-65 159-20 154L-5 150M14 136Q38 125 50 145Q55 160 16 154L2 147" />
    <path fill="#ed9345" d="M-34 39Q-41 69-71 57Q-98 43-105 63Q-111 80-81 86Q-62 96-43 89C-60 138-37 149 0 150C36 153 61 134 41 87Q62 90 78 79Q99 66 87 53Q79 43 61 54Q41 61 27 37" />
    <path fill="#ffedbf" stroke="none" d="M-33 117Q-30 72-3 70Q25 68 31 116Q31 142-1 145Q-34 143-33 117" />
    <path fill="none" d="M-101 60q7-1 8 6M78 57q6 0 7 5M-46 152l3-4M41 153l-4-5" />
    <g className="baton"><path d="M-93 68L-155-38" stroke="#634637" strokeWidth="4.2"/><path d="M-89 75L-103 50" stroke="#834024" strokeWidth="7"/><path d="M-90 70l-3-5" stroke="#eba858" strokeWidth="7"/></g>
    <path fill="#ef9746" d="M-110 65Q-115 52-103 52Q-94 50-91 62Q-92 77-105 73Q-110 72-110 65Z" />
    <path fill="#388060" stroke="#28563e" d="M-3 57Q-43 32-36 63Q-40 94-3 70Q36 92 31 63Q36 35-3 57" />
    <path stroke="#24563d" d="M-19 61l11 3M15 61L4 65" />
    <circle cx="-2" cy="64" r="10" fill="#72aa60" stroke="#28563e" />
    <g transform="rotate(-6)"><Face /></g>
  </g>
}

function Stand() {
  return <g transform="translate(702 178) rotate(-7)" stroke="#775037" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M49 45L40 112M18 122L42 96L58 126M42 96L72 117" strokeWidth="6" fill="none" />
    <path fill="#ae6c3a" d="M5-1H99L93 64H-4Z" />
    <path fill="#fff8da" stroke="#b5874f" strokeWidth="2" d="M11-8Q37-13 53 0Q73-10 96-4L86 56Q70 51 46 59Q28 50 4 55Z" />
    <path d="M53 1L46 58" stroke="#e6c891" strokeWidth="2" />
    {[0, 23].map(y => <g key={y} transform={`translate(${-y / 9} ${y + 8})`} strokeWidth="1.5">
      {[0, 4, 8, 12].map(v => <path key={v} d={`M16 ${v}l29 4M60 ${v + 4}l26-2`} stroke="#ba9c70" />)}
      <path fill="none" d="M23 9v-11l13 3v12M66 11v-9q6 1 6 6M81 9v-9"/>
      <g fill="#5e422c"><ellipse cx="20" cy="9" rx="3" ry="2"/><ellipse cx="33" cy="13" rx="3" ry="2"/><ellipse cx="63" cy="11" rx="3" ry="2"/><ellipse cx="78" cy="9" rx="3" ry="2"/></g>
    </g>)}
    <path d="M-7 63h106" strokeWidth="8" />
  </g>
}

export function Woodland() {
  return <svg className="landscape" aria-hidden="true" viewBox="0 0 1200 320" preserveAspectRatio="xMaxYMax slice">
    <defs>
      <linearGradient id="sky" x2=".1" y2="1"><stop stopColor="#cce7d8"/><stop offset=".62" stopColor="#fff3c4"/></linearGradient>
      <radialGradient id="haze" cx=".26" cy=".36" r=".5"><stop stopColor="#fff9e3"/><stop offset=".58" stopColor="#fff8df" stopOpacity=".97"/><stop offset="1" stopColor="#fff8dc" stopOpacity="0"/></radialGradient>
      <linearGradient id="fade"><stop stopColor="#f7f7d9"/><stop offset=".36" stopColor="#fff6d3" stopOpacity=".85"/><stop offset=".63" stopColor="#fff5d4" stopOpacity="0"/></linearGradient>
      <path id="cloud" d="M-57 4Q-57-13-34-11Q-30-36-5-35Q20-36 26-15Q46-20 51-4Q70-5 68 4Z" />
      <path id="star" d="M0-13Q2-1 11 0Q2 2 0 14Q-2 2-11 0Q-2-2 0-13" />
      <path id="note" d="M0 0v-31q18 2 16 15-4-7-12-7V0C4 12-16 16-15 6q0-8 15-9" />
    </defs>
    <path fill="url(#sky)" d="M0 0h1200v320H0z" />
    <circle cx="678" cy="74" r="55" fill="#fff8cd" opacity=".7"/><circle cx="678" cy="74" r="42" fill="#ffdf87" />
    <g fill="#fffdf0" opacity=".95"><use href="#cloud" transform="translate(614 103) scale(1.18 .86)"/><use href="#cloud" transform="translate(1013 57) scale(.76 .6)"/><use href="#cloud" transform="translate(794 26) scale(.5 .38)"/></g>
    <path d="M0 240Q172 117 343 195Q493 227 620 146T878 154Q1116 67 1200 140V320H0" fill="#b2d1ae"/>
    <path d="M0 225Q230 164 392 241Q676 69 917 221Q1092 84 1200 193V320H0" fill="#98bf92"/>
    <Pines x={436} y={233} count={35} size={.64} color="#85b192" />
    <Pines x={502} y={254} count={6} size={.99} color="#6da184" />
    <Pines x={1052} y={215} count={6} size={1.16} color="#619379" />
    <path fill="#578767" d="M1109 202Q1094 145 1133 146Q1143 96 1176 124Q1196 73 1238 92V282H1060" />
    <path d="M0 239Q146 186 342 229Q557 271 680 219T971 205T1200 197V320H0" fill="#a7ca73" />
    <path d="M0 260Q170 192 408 263Q585 322 785 235Q987 170 1200 257V320H0" fill="#d2de83" />
    <path d="M410 331Q564 281 640 235Q688 205 814 225Q708 222 676 244Q598 285 612 330" fill="#f7e69c" />
    <path d="M0 279Q185 258 310 306Q455 327 664 282Q897 238 1200 273V320H0" fill="#b4ce70" />
    <path fill="url(#fade)" d="M0 0h1200v320H0z"/><path fill="url(#haze)" d="M0 0h1200v320H0z"/>
    <g fill="#fff5cb" opacity=".95">
      {Array.from({ length: 55 }, (_, i) => <ellipse key={i} cx={510 + (i * 123) % 680} cy={238 + (i * 67) % 92} rx={i % 4 + 1} ry="1.8" />)}
    </g>
    <ellipse cx="918" cy="300" rx="196" ry="17" fill="#799b51" opacity=".55"/>
    <g stroke="#85522e" strokeWidth="3" strokeLinejoin="round">
      <path d="M821 269Q826 296 807 314Q872 325 1018 311Q998 287 1002 268Z" fill="#af6c39" />
      <path d="M838 274l-4 31M858 272l1 39M910 283l-1 42M974 283l7 27M980 285l13 20" stroke="#8f4f30" strokeWidth="5"/>
      <path d="M850 283l-1 12M883 284l-2 29M953 282l3 21M968 307v7" stroke="#e39950" strokeWidth="5"/>
      <ellipse cx="911" cy="269" rx="92" ry="16.5" fill="#eeb774" />
      <ellipse cx="911" cy="269" rx="71" ry="11" fill="none" stroke="#d19257" />
    </g>
    <g transform="translate(904 122) scale(.94)"><Conductor /></g>
    <Stand />
    <g transform="translate(646 256) rotate(-10)" stroke="#a46329" strokeWidth="2.5" strokeLinejoin="round">
      <path d="M-5 17v12M8 17v13"/><path fill="#f9bd3f" d="M-18 0Q-15-25 4-24Q24-23 24-4Q31 20 3 22Q-25 24-33-5Z"/>
      <path d="M-5 0Q-17 1-25-7Q-26 9-12 12Q-4 12-5 0M23-6L34-1L23 2" fill="#ef8e30"/><circle cx="12" cy="-8" r="2.3" fill="#593227"/><ellipse cx="9" cy="1" rx="4" ry="2.2" fill="#ee8551" stroke="none" />
    </g>
    <g fill="#416e50"><use href="#note" transform="translate(693 163) rotate(-16) scale(.84)" /><use href="#note" transform="translate(1048 66) rotate(19) scale(.7)" />
      <path className="left-note" d="M562 106v-35l32-8v36c0 13-19 14-18 4q1-8 14-8V74l-24 6v25c0 12-20 14-18 4q1-7 14-8" transform="rotate(-10 574 90)"/>
    </g>
    <use href="#note" fill="#e39036" transform="translate(777 55) rotate(16) scale(.78)"/>
    <g fill="#eba23d"><use href="#star" x="632" y="132"/><use href="#star" x="1076" y="115"/><use href="#star" x="744" y="35"/><use href="#star" x="528" y="152"/></g>
    <g fill="#fff9cc"><use href="#star" x="1109" y="195"/><use href="#star" x="800" y="131"/><use href="#star" x="584" y="187"/></g>
    <g transform="translate(1204 -16) rotate(156)"><Leaves x={5} y={0} scale={2.1}/><Leaves x={89} y={-26} scale={1.25} /></g>
    <g transform="translate(4 -14) rotate(-149)"><Leaves x={0} y={0} scale={1.22}/><Leaves x={-56} y={-30} scale={.82}/></g>
    <path d="M0 320v-66Q27 234 51 282Q105 259 152 314Q205 296 256 320M994 320Q1038 280 1084 286Q1116 224 1163 244Q1161 212 1200 202V320" fill="#79a25c" />
    <Leaves x={16} y={323} scale={1.32}/><Leaves x={109} y={341} scale={.97}/><Leaves x={557} y={336} scale={.73}/>
    <Leaves x={1097} y={327} scale={1.19}/><Leaves x={1188} y={317} scale={1.83}/><Leaves x={827} y={336} scale={.82}/>
    <Mushroom x={1058} y={307} scale={1.16}/><Mushroom x={1090} y={310} scale={.8}/>
    <Flowers x={34} y={299} width={171} count={10}/><Flowers x={464} y={309} width={180} count={9}/><Flowers x={746} y={312} width={114} count={6}/><Flowers x={990} y={312} width={220} count={13}/><Flowers x={1104} y={270} width={114} count={6}/>
  </svg>
}

export function GardenArt({ stage }: { stage: number }) {
  return <svg viewBox="0 0 440 156" className="garden-art" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
    <path fill="#e8f3d8" d="M0 116Q112 15 256 69Q339 108 440 45V156H0"/>
    <path fill="#d8eab6" d="M0 117Q56 84 185 108T440 71V156H0"/>
    <g fill="#fff" opacity=".93"><path d="M26 44q-2-14 19-13 9-29 30-5 21 0 19 18M333 28q3-12 17-8 13-19 24 1 13-2 14 7"/></g>
    <g stroke="#bf8e51" strokeWidth="2.5" fill="#e9bd7e" strokeLinejoin="round" transform="rotate(5 360 107)">
      <path d="M302 86H472V96H302z"/>{[307, 334, 361, 388, 415].map(x => <path key={x} d={`M${x} 118v-42l8-8 8 8v42z`}/>)}</g>
    <path fill="#bfdc8e" d="M0 82Q92 112 196 105T440 95V156H0"/>
    <path fill="#a4cb77" d="M0 114Q195 153 390 117L440 107V156H0"/>
    <Leaves x={16} y={140} scale={1.2}/><Leaves x={416} y={142} scale={1.17}/><Leaves x={362} y={154} scale={.72}/>
    <Mushroom x={58} y={134} scale={.72}/><Mushroom x={78} y={142} scale={.52}/>
    <Flowers x={7} y={134} width={132} count={8}/><Flowers x={286} y={134} width={162} count={10}/>
    <ellipse cx="221" cy="132" rx="76" ry="9" fill="#85af64"/>
    <path fill="#a46640" d="M150 126Q153 110 178 110Q185 91 221 97Q261 93 266 109Q294 114 290 126Q209 141 150 126"/>
    <path d="M177 115l5-1m8-8h5m10 14 6-1m32-11 7 2m14 8 6 1" strokeLinecap="round" strokeWidth="4" stroke="#ce905a"/>
    {stage >= 1 && <g transform="translate(112 80) rotate(-8)"><path stroke="#946236" strokeWidth="6" d="M0 0v43"/><rect x="-20" y="-13" width="40" height="30" rx="5" fill="#efbe77" stroke="#915e35" strokeWidth="2"/><path fill="#785033" d="M0 4V-8q8 2 8 8l-5-3v8C3 13-9 12-8 7Q-7 3 0 4" /></g>}
    <g stroke="#52823e" strokeWidth="3.8" strokeLinejoin="round" strokeLinecap="round" fill="#7cba50">
      <path d="M218 107Q208 71 232 49" fill="none" strokeWidth="6"/>
      <path d="M216 85Q163 97 157 50Q199 39 216 85"/>
      <path d="M220 70Q216 23 281 23Q274 72 220 70" fill="#93c957"/>
      <path d="M180 64Q198 70 216 85M220 70Q229 50 255 39" fill="none" strokeWidth="3"/>
      {stage >= 2 && <path d="M218 99Q239 68 268 82Q251 110 218 99"/>}
    </g>
    {stage >= 3 && <Flowers x={218} y={29} width={40} count={1}/>}
    {stage >= 4 && <Flowers x={121} y={84} width={40} count={3}/>}
    {stage >= 5 && <Leaves x={304} y={133} scale={1.65}/>}
    {stage >= 6 && <Flowers x={52} y={64} width={108} count={6}/>}
    <path d="M139 25q1 10 9 11-8 0-9 11-2-11-10-11 8-1 10-11M297 53q1 8 8 9-7 1-8 10-2-9-8-10 6-1 8-9" fill="#f2b333"/>
  </svg>
}
