# Documentación - DentalCare

## 1. Resumen

**DentalCare** es un sistema web de gestión para clínicas dentales construido con **React + Vite**. Permite vender/operar el sistema para múltiples clínicas: un **super administrador** controla el sistema completo, cada clínica tiene sus **administradores** (dueño/administradores), y los **usuarios** pueden explorar clínicas y agendar citas.

## 2. Cambios aplicados en esta iteración

- **Confirmación por correo para administradores**: al crear un administrador de clínica (desde super admin o desde admin de clínica), la cuenta se crea en estado `pending` y se genera un enlace de confirmación.
  - Ruta de confirmación: `/confirmar/:token`.
  - En entorno demo (sin backend SMTP) se ofrece: enlace copiable y botón `mailto:` para abrir el cliente de correo.
  - Los administradores pendientes no pueden iniciar sesión hasta confirmar.
- **Creación de clínica con administrador dueño**: el formulario de super admin incluye nombre, correo y contraseña del administrador inicial de la clínica.
- **Administradores pueden agregar administradores**: el panel de admin de clínica incluye gestión de administradores de su propia clínica, con el mismo flujo de confirmación.
- **Horarios y agenda por clínica**:
  - Se reemplazó el horario de texto libre por un **horario estructurado por día** (activo, hora inicio, hora fin) y duración de cita.
  - El agendamiento valida: fecha no anterior a hoy, día habilitado, hora dentro del rango y horario no ocupado.
  - La UI muestra agenda de horarios con estados **Disponible / Seleccionado / Ocupado**.
- **Mejora de paneles**:
  - Usuario: agenda visual de horarios disponibles por clínica y fecha.
  - Admin: agenda del día por slots, filtro de citas por estado, y gestión de administradores de la clínica.

## 3. Roles y permisos

| Rol | Descripción | Permisos |
|---|---|---|
| `super_admin` | Administrador general del sistema | Crea/edita/elimina clínicas, define horarios, crea admins de cualquier clínica, reenvía confirmaciones, elimina usuarios, ve métricas y todas las citas. |
| `admin` | Administrador de clínica (dueño o staff) | Ve información de su clínica, consulta agenda del día, gestiona estados de citas, crea otros administradores para su clínica y reenvía confirmaciones. |
| `usuario` | Paciente/cliente | Ve clínicas sin login; debe iniciar sesión para agendar; consulta y cancela sus citas. |

## 4. Flujo de confirmación de administradores

1. Super admin crea clínica + admin dueño, o un admin crea otro admin.
2. El sistema crea el usuario con `status: "pending"` y `confirmationToken`.
3. Se muestra un cuadro con enlace de confirmación y botón para enviar correo (`mailto:`).
4. El administrador abre `/confirmar/:token`.
5. La cuenta pasa a `active` y ya puede iniciar sesión.

> **Nota técnica**: No hay envío SMTP real en este demo. Para producción, conectar el generador de confirmación a un servicio de correo (Resend, SendGrid, SES, etc.) desde backend.

## 5. Modelo de horarios y agenda

Cada clínica tiene:

- `schedule`: objeto por día (`lun`, `mar`, `mie`, `jue`, `vie`, `sab`, `dom`) con `{ active, start, end }`.
- `slotMinutes`: duración de cada cita (15/20/30/45/60 min).

Reglas de agendamiento (`src/utils/schedule.js` y `BookAppointment.jsx`):

- No se permiten fechas anteriores al día actual (`min` en input + validación).
- El día debe estar activo en el horario de la clínica.
- La hora debe coincidir con un slot generado dentro del rango.
- No se permite reservar un slot ya ocupado por cita no cancelada.
- La UI solo muestra slots válidos y marca ocupados.

## 6. Estructura relevante

```text
Dental-system/src/
├── components/
│   ├── Layout.jsx, Navbar.jsx, Footer.jsx, layout.css
│   ├── ProtectedRoute.jsx
│   └── ScheduleEditor.jsx
├── context/
│   ├── AuthContext.jsx        # login, registro, confirmación, sesión
│   └── DataContext.jsx        # clínicas, admins, citas, confirmaciones
├── data/
│   └── seed.js                # datos iniciales con schedule
├── pages/
│   ├── Home.jsx, Clinics.jsx, ClinicDetail.jsx
│   ├── Login.jsx, Register.jsx, ConfirmAccount.jsx
│   ├── BookAppointment.jsx    # agenda/slots para usuario
│   ├── UserAppointments.jsx
│   ├── AdminDashboard.jsx     # agenda diaria + gestión admins
│   ├── SuperAdminDashboard.jsx# clínicas + admin dueño + horarios
│   └── pages.css
└── utils/
    ├── storage.js
    └── schedule.js            # generación/validación de slots
```

## 7. Rutas

- `/` Inicio público
- `/clinicas` Listado público
- `/clinicas/:id` Detalle público
- `/login`, `/registro`
- `/confirmar/:token` Confirmación de cuenta admin
- `/agendar`, `/agendar/:clinicId` (requiere login)
- `/panel/mis-citas` (usuario)
- `/panel/admin` (admin clínica)
- `/panel/super` (super admin)

## 8. Credenciales de prueba

| Rol | Correo | Contraseña | Estado |
|---|---|---|---|
| Super Admin | `super@dentalcare.com` | `super123` | Activo |
| Admin Clínica Centro | `admin.centro@dentalcare.com` | `admin123` | Activo |
| Admin Clínica Norte | `admin.norte@dentalcare.com` | `admin123` | Activo |
| Usuario | `maria@email.com` | `user123` | Activo |

## 9. Ejecución

```bash
cd Dental-system
npm install
npm run dev
npm run build
```

## 10. Verificación

- Compilación de producción verificada con `npm run build` (exitosa).

## 11. Recomendaciones para producción

- Implementar backend con base de datos y API segura.
- Envío real de correos de confirmación/invitación (SMTP/API).
- Hash de contraseñas y autenticación con tokens/sesiones seguras.
- Validación de citas en servidor para evitar condiciones de carrera.
- Auditoría, logs, y políticas de permisos en backend.
- Notificaciones de cita (confirmación, recordatorio, cancelación).
