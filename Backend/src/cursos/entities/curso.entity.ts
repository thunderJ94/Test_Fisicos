import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany, type Relation } from 'typeorm';
import { Estudiante } from '../../estudiantes/entities/estudiante.entity.js';
import { Profesor } from '../../profesores/entities/profesore.entity.js';

@Entity('cursos')
export class Curso {
  @PrimaryGeneratedColumn()
  idCurso: number;

  @Column({ type: 'varchar', length: 150 })
  nombre: string;

  @Column({ type: 'varchar', length: 50 })
  gestion: string;

  @Column({ type: 'int' })
  profesorId: number;

  @ManyToOne(() => Profesor, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'profesorId' })
  profesor: Relation<Profesor>;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Estudiante, (estudiante) => estudiante.curso)
  estudiantes: Relation<Estudiante[]>;
}
