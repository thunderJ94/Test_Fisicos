import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn, type Relation } from "typeorm";
import { Curso } from "../../cursos/entities/curso.entity.js";
import { decimalTransformer } from "../../common/transformers/decimal.transformer.js";

@Entity('estudiantes')
export class Estudiante {
    @PrimaryGeneratedColumn()
    idEstudiante: number;

    @Column({ type: 'int' })
    cursoId: number;

    @Column({ type: 'varchar', length: 100 })
    nombre: string;

    @Column({ type: 'varchar', length: 100 })
    apellidos: string;

    @Column({ type: 'date' })
    fechaNacimiento: string;

    @Column({ type: 'varchar', length: 10 })
    genero: string;

    @Column({ type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
    pesoKg: number;

    @Column({ type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
    estatura: number;

    @ManyToOne(() => Curso, (curso) => curso.estudiantes, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'cursoId' })
    curso: Relation<Curso>;

    @Column({ type: 'text', nullable: true })
    observacionesMedicas: string | null;

    @Column({ type: 'text', nullable: true })
    alergias: string | null;

    /** Ej.: "Lesión de rodilla". Se cruza con la intensidad de la prueba al registrar notas. */
    @Column({ type: 'text', nullable: true })
    restriccionesFisicas: string | null;

    @Column({ type: 'boolean', default: true })
    activo: boolean;

    @CreateDateColumn()
    cratedAt: Date;

    @UpdateDateColumn()
    updateAt: Date;
}
