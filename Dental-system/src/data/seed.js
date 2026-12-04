/**
 * Datos iniciales (seed) para DentalCare.
 * Se cargan en localStorage la primera vez que la aplicación inicia.
 * Contraseñas en texto plano solo para fines de demostración.
 */
import { DEFAULT_SCHEDULE } from '../utils/schedule';

const scheduleCentro = {
  ...DEFAULT_SCHEDULE,
  lun: { active: true, start: '08:00', end: '18:00' },
  mar: { active: true, start: '08:00', end: '18:00' },
  mie: { active: true, start: '08:00', end: '18:00' },
  jue: { active: true, start: '08:00', end: '18:00' },
  vie: { active: true, start: '08:00', end: '18:00' },
  sab: { active: true, start: '08:00', end: '13:00' },
  dom: { active: false, start: '08:00', end: '13:00' },
};

const scheduleNorte = {
  ...DEFAULT_SCHEDULE,
  lun: { active: true, start: '09:00', end: '17:00' },
  mar: { active: true, start: '09:00', end: '17:00' },
  mie: { active: true, start: '09:00', end: '17:00' },
  jue: { active: true, start: '09:00', end: '17:00' },
  vie: { active: true, start: '09:00', end: '17:00' },
  sab: { active: true, start: '09:00', end: '12:00' },
  dom: { active: false, start: '08:00', end: '12:00' },
};

export const seedClinics = [
  {
    id: 'clinic-1',
    name: 'DentalCare Centro',
    address: 'Av. Reforma 12-34, Zona 10, Ciudad de Guatemala',
    phone: '+502 2234-5678',
    email: 'centro@dentalcare.com',
    description:
      'Clínica principal con tecnología de punta y especialistas en todas las áreas odontológicas.',
    schedule: scheduleCentro,
    slotMinutes: 30,
    services: ['Limpieza dental', 'Ortodoncia', 'Endodoncia', 'Implantes', 'Blanqueamiento'],
  },
  {
    id: 'clinic-2',
    name: 'DentalCare Norte',
    address: 'Calz. San Juan 5-67, Zona 7, Ciudad de Guatemala',
    phone: '+502 2456-7890',
    email: 'norte@dentalcare.com',
    description:
      'Sucursal enfocada en odontología familiar y preventiva, con ambiente cómodo para niños y adultos.',
    schedule: scheduleNorte,
    slotMinutes: 30,
    services: ['Limpieza dental', 'Odontopediatría', 'Extracciones', 'Prótesis', 'Urgencias'],
  },
];

export const seedUsers = [
  {
    id: 'user-sa-1',
    name: 'Carlos Méndez',
    email: 'super@dentalcare.com',
    password: 'super123',
    role: 'super_admin',
    clinicId: null,
    status: 'active',
  },
  {
    id: 'user-admin-1',
    name: 'Ana López',
    email: 'admin.centro@dentalcare.com',
    password: 'admin123',
    role: 'admin',
    clinicId: 'clinic-1',
    status: 'active',
  },
  {
    id: 'user-admin-2',
    name: 'Roberto Castillo',
    email: 'admin.norte@dentalcare.com',
    password: 'admin123',
    role: 'admin',
    clinicId: 'clinic-2',
    status: 'active',
  },
  {
    id: 'user-1',
    name: 'María García',
    email: 'maria@email.com',
    password: 'user123',
    role: 'usuario',
    clinicId: null,
    status: 'active',
  },
];

export const seedAppointments = [
  {
    id: 'apt-1',
    clinicId: 'clinic-1',
    patientId: 'user-1',
    patientName: 'María García',
    patientEmail: 'maria@email.com',
    service: 'Limpieza dental',
    date: '2026-12-10',
    time: '09:00',
    status: 'pendiente',
    notes: 'Primera visita.',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'apt-2',
    clinicId: 'clinic-2',
    patientId: 'user-1',
    patientName: 'María García',
    patientEmail: 'maria@email.com',
    service: 'Odontopediatría',
    date: '2026-12-15',
    time: '11:00',
    status: 'confirmada',
    notes: 'Consulta para valoración.',
    createdAt: '2026-12-02T14:30:00.000Z',
  },
];
