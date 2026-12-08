import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

/** Eventos de seguridad que se registran en `logs_acceso`. */
export enum EventoAcceso {
    INGRESO = 'INGRESO',
    SALIDA = 'SALIDA',
    REGISTRO = 'REGISTRO',
    INTENTO_FALLIDO = 'INTENTO_FALLIDO',
    CUENTA_BLOQUEADA = 'CUENTA_BLOQUEADA',
    SOLICITUD_RECUPERACION = 'SOLICITUD_RECUPERACION',
    PASSWORD_RESTABLECIDA_ADMIN = 'PASSWORD_RESTABLECIDA_ADMIN',
    SOLICITUD_RECHAZADA = 'SOLICITUD_RECHAZADA',
    PASSWORD_CAMBIADA = 'PASSWORD_CAMBIADA',
    CUENTA_ESTUDIANTE_CREADA = 'CUENTA_ESTUDIANTE_CREADA',
    PASSWORD_ESTUDIANTE_RESTABLECIDA = 'PASSWORD_ESTUDIANTE_RESTABLECIDA',
}

/**
 * Historial de auditoría. NO tiene clave foránea hacia `profesores`: los registros se conservan aunque la cuenta
 * se desactive o se elimine. `usuario`, `rol` y `objetivo` son una instantánea del momento del evento.
 * Las fechas se guardan como timestamptz (instante absoluto, UTC).
 */
@Entity('logs_acceso')
@Index('IDX_logs_acceso_fechaHora', ['fechaHora'])
export class LogAcceso {
    @PrimaryGeneratedColumn()
    id: number;

    /** Id de la cuenta que realizó la acción (referencia histórica, sin FK). Null si el identificador no existía. */
    @Column({ name: 'profesor_id', type: 'int', nullable: true })
    profesorId: number | null;

    /** Obsoleto: se conserva por compatibilidad con registros antiguos. Usa `usuario`. */
    @Column({ type: 'varchar', length: 150, nullable: true })
    email: string | null;

    /** Nombre de usuario (o el identificador intentado, en accesos fallidos a cuentas inexistentes). */
    @Column({ type: 'varchar', length: 150, nullable: true })
    usuario: string | null;

    @Column({ type: 'varchar', length: 20, nullable: true })
    rol: string | null;

    /** Cuenta afectada en acciones administrativas (restablecer contraseña, crear usuario de estudiante…). */
    @Column({ type: 'varchar', length: 150, nullable: true })
    objetivo: string | null;

    @Column({ type: 'varchar', length: 45, nullable: true })
    ip: string | null;

    @Column({ type: 'varchar', length: 50 })
    evento: string;

    @Column({ type: 'text', nullable: true })
    browser: string | null;

    @Column({ type: 'timestamptz', default: () => 'now()' })
    fechaHora: Date;
}
