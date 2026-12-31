import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { dayKey, stats, type Session } from './rhythm'

export default function Trends({ days, now, list }: { days: Map<number, number>; now: Date; list?: Session[] }) {
  const weekly = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i - 6)
    return { day: i === 6 ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`, seconds: Math.round(days.get(dayKey(d)) ?? 0) }
  })
  const recent = list?.slice(0, 12).reverse().map((s, i) => ({ round: `#${list.length - Math.min(12, list.length) + i + 1}`, accuracy: stats(s).accuracy }))
  return <div className="trend" style={{ height: 200 }}>
    <ResponsiveContainer width="100%" height="100%" minWidth={1}>
      {recent ? <LineChart data={recent} margin={{ top: 16, right: 20 }}>
        <CartesianGrid vertical={false} strokeDasharray="4 5"/><XAxis dataKey="round" tickLine={false} axisLine={false}/>
        <YAxis unit="%" width={48} tickLine={false} axisLine={false} domain={[0, 100]}/><Tooltip />
        <Line dataKey="accuracy" name="準確率" unit="%" stroke="#468360" strokeWidth={3} isAnimationActive={false}/>
      </LineChart> : <BarChart data={weekly} margin={{ top: 12, right: 4 }}>
        <CartesianGrid vertical={false} strokeDasharray="4 5"/><XAxis dataKey="day" tickLine={false} axisLine={false}/>
        <YAxis unit="秒" allowDecimals={false} width={52} tickLine={false} axisLine={false}/><Tooltip cursor={{ fill: '#eff4e7' }}/>
        <Bar dataKey="seconds" name="練習" unit=" 秒" maxBarSize={40} fill="#8ab477" radius={[8, 8, 0, 0]} isAnimationActive={false}/>
      </BarChart>}
    </ResponsiveContainer>
  </div>
}
