import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { Profesor } from '../../profesores/entities/profesore.entity.js';

export enum EstadoSolicitud {
  PENDIENTE = 'PENDIENTE',
  RESTABLECIDA = 'RESTABLECIDA',
  RECHAZADA = 'RECHAZADA',
}

/**
 * Solicitud de recuperación de contraseña de un PROFESOR. La gestiona un ADMIN.
 * NUNCA guarda contraseñas (ni temporales): solo quién, cuándo y con qué resultado.
 * El índice parcial impide tener dos solicitudes PENDIENTES del mismo profesor.
 */
@Entity('solicitudes_recuperacion')
@Index('uq_solicitud_pendiente_por_profesor', ['profesorId'], { unique: true, where: `"estado" = 'PENDIENTE'` })
export class SolicitudRecuperacion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  profesorId: number;

  @ManyToOne(() => Profesor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'profesorId' })
  profesor: Relation<Profesor>;

  @Column({ type: 'varchar', length: 20, default: EstadoSolicitud.PENDIENTE })
  estado: EstadoSolicitud;

  @CreateDateColumn()
  fechaSolicitud: Date;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ipSolicitud: string | null;

  /** ADMIN que resolvió la solicitud (null mientras esté pendiente). */
  @Column({ type: 'int', nullable: true })
  resueltaPorId: number | null;

  @ManyToOne(() => Profesor, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'resueltaPorId' })
  resueltaPor: Relation<Profesor> | null;

  @Column({ type: 'timestamp', nullable: true })
  fechaResolucion: Date | null;
}
