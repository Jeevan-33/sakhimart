import { rupee } from '../constants.js';

// 7 plain CSS bars, oldest day first. days = [{ date: '2026-12-06', sales, orders }]
export default function BarChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.sales));
  return (
    <div className="bars" role="img" aria-label={`Sales for the last 7 days: ${days.map((d) => `${d.date} ${rupee(d.sales)}`).join(', ')}`}>
      {days.map((d) => (
        <div key={d.date} className="barcol">
          <span className="barval">{d.sales ? rupee(d.sales) : ''}</span>
          <div className="barwrap"><div className="bar" style={{ height: `${Math.max(2, (d.sales / max) * 100)}%` }} /></div>
          <span className="barlbl">{new Date(`${d.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short' })}</span>
        </div>
      ))}
    </div>
  );
}
