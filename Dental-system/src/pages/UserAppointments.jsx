import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

export default function UserAppointments() {
  const { currentUser } = useAuth();
  const { appointments, clinics, updateAppointmentStatus } = useData();

  const mine = appointments
    .filter((a) => a.patientId === currentUser.id)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const clinicName = (id) => clinics.find((c) => c.id === id)?.name || 'Clínica eliminada';

  const cancel = async (id) => {
    if (window.confirm('¿Deseas cancelar esta cita?')) {
      await updateAppointmentStatus(id, 'cancelada');
    }
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-header flex-between">
          <div>
            <h1>Mis citas</h1>
            <p>Consulta y gestiona tus citas agendadas.</p>
          </div>
          <Link to="/agendar" className="btn btn-primary">Agendar nueva cita</Link>
        </div>

        <div className="card">
          {mine.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📅</div>
              <h3>No tienes citas</h3>
              <p>Agenda tu primera cita en una de nuestras clínicas.</p>
              <Link to="/agendar" className="btn btn-primary mt-2">Agendar cita</Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Hora</th>
                    <th>Clínica</th>
                    <th>Servicio</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {mine.map((a) => (
                    <tr key={a.id}>
                      <td>{a.date}</td>
                      <td>{a.time}</td>
                      <td>{clinicName(a.clinicId)}</td>
                      <td>{a.service}</td>
                      <td><span className={`badge badge-${a.status}`}>{a.status}</span></td>
                      <td>
                        {a.status === 'pendiente' || a.status === 'confirmada' ? (
                          <button className="btn btn-danger btn-sm" onClick={() => cancel(a.id)}>Cancelar</button>
                        ) : (
                          <span className="text-muted text-sm">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
