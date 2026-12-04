# Dental-Clinic-TM

Sistema web de gestión para clínicas dentales desarrollado con **React + Vite**.

## Proyecto

La aplicación principal se encuentra en [`Dental-system/`](./Dental-system/).

## Funcionalidades principales

- **Roles**: `super_admin`, `admin` (clínica) y `usuario`.
- **Super Admin**: gestiona múltiples clínicas, administradores y visualiza actividad global.
- **Admin de clínica**: gestiona citas y visualiza información de su clínica.
- **Usuario**: puede explorar clínicas sin iniciar sesión; para agendar citas debe autenticarse.
- **Persistencia local**: datos iniciales y cambios almacenados en `localStorage`.

## Inicio rápido

```bash
cd Dental-system
npm install
npm run dev
```

## Credenciales de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Super Admin | `super@dentalcare.com` | `super123` |
| Admin Clínica | `admin.centro@dentalcare.com` | `admin123` |
| Usuario | `maria@email.com` | `user123` |

## Documentación

La documentación detallada de cambios, arquitectura, paleta y funcionalidades está en [`DOCUMENTACION.md`](./DOCUMENTACION.md).
