import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn, type Relation } from "typeorm";
import { Rol } from "../../rol/entities/rol.entity.js";

/**
 * Tabla de cuentas del sistema. Aunque se llama `profesores`, también guarda las
 * cuentas ADMIN y ESTUDIANTE (el rol lo define `rolId`). Para ESTUDIANTE,
 * `estudianteId` enlaza la cuenta con su ficha en `estudiantes`.
 */
@Entity('profesores')
export class Profesor {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'varchar', length: 150 })
    nombreCompleto: string;

    @Column({ type: 'varchar', length: 100, nullable: true })
    nombre: string | null;

    @Column({ type: 'varchar', length: 100, nullable: true })
    apellido: string | null;

    /**
     * Correo de acceso de ADMIN/PROFESOR. Es NULL en las cuentas de ESTUDIANTE nuevas,
     * que ingresan solo con `usuario` (PostgreSQL permite varios NULL en una columna UNIQUE).
     */
    @Column({ type: 'varchar', unique: true, nullable: true })
    email: string | null;

    /** Nombre de usuario de las cuentas ESTUDIANTE (único, minúsculas, sin '@'). */
    @Column({ type: 'varchar', length: 30, unique: true, nullable: true })
    usuario: string | null;

    @Column({ type: 'varchar' })
    passwordHash: string;

    @Column({ type: 'int', nullable: true })
    rolId: number | null;

    @ManyToOne(() => Rol, (rol) => rol.profesores, { onDelete: 'SET NULL' })
    @JoinColumn({ name: 'rolId' })
    rol: Relation<Rol>;

    /** Solo cuentas ESTUDIANTE: ficha del estudiante a la que pertenece la cuenta. */
    @Column({ type: 'int', nullable: true, unique: true })
    estudianteId: number | null;

    /** true tras un restablecimiento por el ADMIN: el usuario debe fijar una contraseña propia antes de usar el sistema. */
    @Column({ type: 'boolean', default: false })
    debeCambiarPassword: boolean;

    /** Se incrementa al cambiar/restablecer la contraseña: invalida todos los JWT emitidos antes. */
    @Column({ type: 'int', default: 0 })
    tokenVersion: number;

    @Column({ type: 'timestamp', nullable: true })
    passwordActualizadaEn: Date | null;

    @Column({ type: 'int', default: 0 })
    intentoFallidos: number;

    @Column({ type: 'timestamp', nullable: true })
    bloqueadoHasta: Date | null;

    @Column({ type: 'varchar', nullable: true })
    resetToken: string;

    @Column({ type: 'varchar', nullable: true })
    resetTokenExpira: Date;

    @Column({ type: 'boolean', default: true })
    activo: boolean;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
