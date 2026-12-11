import { formatShortDate, isolate } from '../lib';

const GRID_LINES = [100, 50, 0];

export function AttendanceChart({ days }: { days: { date: string; rate: number }[] }) {
  return (
    <figure className="chart">
      <div className="columns" role="img" aria-label="نسبة الحضور في آخر أيام الدوام">
        <div className="columns-grid" aria-hidden>
          {GRID_LINES.map((line) => (
            <span key={line} className="grid-line" style={{ top: `${100 - line}%` }}>
              <span>{line}%</span>
            </span>
          ))}
        </div>
        <div className="columns-plot" aria-hidden>
          {days.map((day) => (
            <div className="column" key={day.date}>
              <span className="chart-tip">
                {formatShortDate(day.date)}: {day.rate}%
              </span>
              <span className="column-bar" style={{ height: `${day.rate}%` }} />
            </div>
          ))}
        </div>
      </div>
      <div className="columns-labels" aria-hidden>
        {days.map((day) => (
          <span key={day.date}>{formatShortDate(day.date)}</span>
        ))}
      </div>
      <table className="sr-only">
        <caption>نسبة الحضور اليومية</caption>
        <tbody>
          {days.map((day) => (
            <tr key={day.date}>
              <th scope="row">{formatShortDate(day.date)}</th>
              <td>{day.rate}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export function ClassSizeChart({ classes }: { classes: { className: string; students: number }[] }) {
  const largest = Math.max(...classes.map((c) => c.students), 1);
  return (
    <ul className="rows-chart">
      {classes.map((c) => (
        <li key={c.className} title={`${isolate(c.className)}: ${c.students} طالب`}>
          <span className="rows-label" dir="auto">
            {c.className}
          </span>
          <span className="rows-track">
            <span className="rows-bar" style={{ width: `${(c.students / largest) * 100}%` }} />
          </span>
          <span className="rows-value">{c.students}</span>
        </li>
      ))}
    </ul>
  );
}
