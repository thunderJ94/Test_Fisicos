import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, type Relation } from 'typeorm';
import { Estudiante } from '../../estudiantes/entities/estudiante.entity.js';

/** Insignia ganada por un estudiante. Cada código se otorga una sola vez por estudiante. */
@Entity('insignias_estudiante')
@Unique(['estudianteId', 'codigo'])
export class InsigniaEstudiante {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  estudianteId: number;

  @ManyToOne(() => Estudiante, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'estudianteId' })
  estudiante: Relation<Estudiante>;

  @Column({ type: 'varchar', length: 40 })
  codigo: string;

  /** Participación que desencadenó la insignia (informativo). */
  @Column({ type: 'int', nullable: true })
  participacionId: number | null;

  @CreateDateColumn()
  fechaObtenida: Date;
}
