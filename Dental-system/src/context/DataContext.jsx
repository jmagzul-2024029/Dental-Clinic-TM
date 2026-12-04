import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { currentUser, loading: authLoading } = useAuth();
  const [clinics, setClinics] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  const refreshClinics = useCallback(async () => {
    const data = await api('/clinics');
    setClinics(data.clinics || []);
    return data.clinics || [];
  }, []);

  const refreshAppointments = useCallback(async () => {
    if (!currentUser) { setAppointments([]); return []; }
    const data = await api('/appointments');
    setAppointments(data.appointments || []);
    return data.appointments || [];
  }, [currentUser]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [cData] = await Promise.all([api('/clinics')]);
        if (!mounted) return;
        setClinics(cData.clinics || []);
      } catch {
        if (mounted) setClinics([]);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (authLoading) return;
    if (!currentUser) { setAppointments([]); return; }
    api('/appointments')
      .then((d) => { if (mounted) setAppointments(d.appointments || []); })
      .catch(() => { if (mounted) setAppointments([]); });
    return () => { mounted = false; };
  }, [currentUser, authLoading]);

  const addClinic = async (clinic, ownerAdmin) => {
    try {
      const data = await api('/clinics', { method: 'POST', body: JSON.stringify({ clinic, ownerAdmin }) });
      await refreshClinics();
      return { ok: true, clinic: data.clinic, confirmation: data.confirmation };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const updateClinic = async (id, patch) => {
    try {
      const data = await api(`/clinics/${id}`, { method: 'PUT', body: JSON.stringify({ clinic: patch }) });
      await refreshClinics();
      return { ok: true, clinic: data.clinic };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const deleteClinic = async (id) => {
    try {
      await api(`/clinics/${id}`, { method: 'DELETE' });
      await refreshClinics();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const addClinicAdmin = async ({ name, email, password, clinicId }) => {
    try {
      const data = await api('/users/clinic-admins', { method: 'POST', body: JSON.stringify({ name, email, password, clinicId }) });
      return { ok: true, user: data.user, confirmation: data.confirmation };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const resendConfirmation = async (userId) => {
    try {
      const data = await api(`/users/${userId}/resend-confirmation`, { method: 'POST' });
      return { ok: true, confirmation: data.confirmation };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const removeUser = async (id) => {
    try {
      await api(`/users/${id}`, { method: 'DELETE' });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const getUsers = async (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const data = await api(`/users${qs ? `?${qs}` : ''}`);
    return data.users || [];
  };

  const getClinicAdmins = async (clinicId) => {
    const data = await api(`/users?clinicId=${encodeURIComponent(clinicId)}&role=admin`);
    return data.users || [];
  };

  const addAppointment = async (payload) => {
    try {
      const data = await api('/appointments', { method: 'POST', body: JSON.stringify(payload) });
      await refreshAppointments();
      return { ok: true, appointment: data.appointment };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const updateAppointmentStatus = async (id, status) => {
    try {
      const data = await api(`/appointments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await refreshAppointments();
      return { ok: true, appointment: data.appointment };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };

  const value = useMemo(() => ({
    clinics, appointments, loading,
    refreshClinics, refreshAppointments,
    addClinic, updateClinic, deleteClinic,
    addClinicAdmin, resendConfirmation, removeUser, getUsers, getClinicAdmins,
    addAppointment, updateAppointmentStatus,
  }), [clinics, appointments, loading, currentUser]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData debe usarse dentro de DataProvider');
  return ctx;
}
