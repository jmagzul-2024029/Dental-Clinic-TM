import { DAY_KEYS, DAY_LABELS } from '../utils/schedule';

export default function ScheduleEditor({ schedule, onChange }) {
  const updateDay = (key, patch) => {
    onChange({ ...schedule, [key]: { ...schedule[key], ...patch } });
  };

  return (
    <div className="schedule-editor">
      <div className="table-wrap">
        <table className="schedule-table">
          <thead>
            <tr>
              <th>Día</th>
              <th>Abierto</th>
              <th>Inicio</th>
              <th>Cierre</th>
            </tr>
          </thead>
          <tbody>
            {DAY_KEYS.map((key) => {
              const day = schedule[key];
              return (
                <tr key={key}>
                  <td><strong>{DAY_LABELS[key]}</strong></td>
                  <td>
                    <input
                      type="checkbox"
                      checked={day.active}
                      onChange={(e) => updateDay(key, { active: e.target.checked })}
                      aria-label={`${DAY_LABELS[key]} abierto`}
                    />
                  </td>
                  <td>
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={day.start}
                      disabled={!day.active}
                      onChange={(e) => updateDay(key, { start: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      type="time"
                      className="form-control form-control-sm"
                      value={day.end}
                      disabled={!day.active}
                      onChange={(e) => updateDay(key, { end: e.target.value })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
