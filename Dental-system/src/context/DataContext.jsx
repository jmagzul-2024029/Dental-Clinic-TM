import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { seedAppointments, seedClinics } from '../data/seed';
import { load, save, uid } from '../utils/storage';
import { DEFAULT_SCHEDULE } from '../utils/schedule';
import { useAuth } from './AuthContext';

const DataContext = createContext(null);
const CLINICS_KEY = 'dc_clinics';
const APPTS_KEY = 'dc_appointments';

function buildConfirmation(user, clinicName) {
  const link = `${window.location.origin}/confirmar/${user.confirmationToken}`;
  const subject = encodeURIComponent(`Confirma tu cuenta de administrador - ${clinicName}`);
  const body = encodeURIComponent(
    `Hola ${user.name},\n\nHas sido registrado como administrador de la clínica "${clinicName}" en DentalCare.\n\nConfirma tu cuenta en el siguiente enlace:\n${link}\n\nCredenciales de acceso:\nCorreo: ${user.email}\nContraseña: (la definida al momento del registro)\n\nSi no esperabas este correo, puedes ignorarlo.`,
  );
  return {
    email: user.email,
    name: user.name,
    link,
    mailto: `mailto:${user.email}?subject=${subject}&body=${body}`,
  };
}

export function DataProvider({ children }) {
  const { users, updateUsers } = useAuth();
  const normalizeClinic = (c) => ({
    ...c,
    schedule: c.schedule || DEFAULT_SCHEDULE,
    slotMinutes: c.slotMinutes || 30,
    services: Array.isArray(c.services) ? c.services : [],
  });
  const [clinics, setClinics] = useState(() => load(CLINICS_KEY, seedClinics).map(normalizeClinic));
  const [appointments, setAppointments] = useState(() => load(APPTS_KEY, seedAppointments));

  useEffect(() => save(CLINICS_KEY, clinics), [clinics]);
  useEffect(() => save(APPTS_KEY, appointments), [appointments]);

  // --- Clínicas ---
  const addClinic = (data, ownerAdmin) => {
    const clinic = {
      id: uid('clinic'),
      name: data.name.trim(),
      address: data.address.trim(),
      phone: data.phone?.trim() || '',
      email: data.email?.trim() || '',
      description: data.description?.trim() || '',
      schedule: data.schedule || DEFAULT_SCHEDULE,
      slotMinutes: Number(data.slotMinutes) || 30,
      services: Array.isArray(data.services) ? data.services.filter(Boolean) : [],
    };
    setClinics((prev) => [...prev, clinic]);

    let confirmation = null;
    if (ownerAdmin?.email && ownerAdmin?.password) {
      const normalized = ownerAdmin.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalized)) {
        // Revertir clínica si el correo ya existe
        setClinics((prev) => prev.filter((c) => c.id !== clinic.id));
        return { ok: false, error: 'Ya existe un usuario con ese correo de administrador.' };
      }
      const admin = {
        id: uid('user'),
        name: ownerAdmin.name.trim(),
        email: normalized,
        password: ownerAdmin.password,
        role: 'admin',
        clinicId: clinic.id,
        status: 'pending',
        confirmationToken: uid('token'),
        createdAt: new Date().toISOString(),
      };
      updateUsers((prev) => [...prev, admin]);
      confirmation = buildConfirmation(admin, clinic.name);
    }

    return { ok: true, clinic, confirmation };
  };

  const updateClinic = (id, patch) => {
    setClinics((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const deleteClinic = (id) => {
    setClinics((prev) => prev.filter((c) => c.id !== id));
    updateUsers((prev) => prev.map((u) => (u.clinicId === id ? { ...u, clinicId: null } : u)));
    setAppointments((prev) => prev.filter((a) => a.clinicId !== id));
  };

  // --- Administradores de clínica ---
  const addClinicAdmin = ({ name, email, password, clinicId }) => {
    const normalized = email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'Ya existe un usuario con ese correo.' };
    }
    const clinic = clinics.find((c) => c.id === clinicId);
    const admin = {
      id: uid('user'),
      name: name.trim(),
      email: normalized,
      password,
      role: 'admin',
      clinicId,
      status: 'pending',
      confirmationToken: uid('token'),
      createdAt: new Date().toISOString(),
    };
    updateUsers((prev) => [...prev, admin]);
    return { ok: true, admin, confirmation: buildConfirmation(admin, clinic?.name || 'la clínica') };
  };

  const resendConfirmation = (userId) => {
    let confirmation = null;
    updateUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        const token = uid('token');
        const next = { ...u, confirmationToken: token, status: 'pending' };
        const clinic = clinics.find((c) => c.id === u.clinicId);
        confirmation = buildConfirmation(next, clinic?.name || 'la clínica');
        return next;
      }),
    );
    if (!confirmation) return { ok: false, error: 'Usuario no encontrado.' };
    return { ok: true, confirmation };
  };

  const removeUser = (id) => {
    updateUsers((prev) => prev.filter((u) => u.id !== id));
  };

  // --- Citas ---
  const addAppointment = (data) => {
    const apt = {
      ...data,
      id: uid('apt'),
      status: 'pendiente',
      createdAt: new Date().toISOString(),
    };
    setAppointments((prev) => [apt, ...prev]);
    return { ok: true, appointment: apt };
  };

  const updateAppointment = (id, patch) => {
    setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const deleteAppointment = (id) => {
    setAppointments((prev) => prev.filter((a) => a.id !== id));
  };

  const value = useMemo(
    () => ({
      clinics,
      appointments,
      addClinic,
      updateClinic,
      deleteClinic,
      addClinicAdmin,
      resendConfirmation,
      removeUser,
      addAppointment,
      updateAppointment,
      deleteAppointment,
    }),
    [clinics, appointments, users],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData debe usarse dentro de DataProvider');
  return ctx;
}
