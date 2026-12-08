import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, type Relation } from "typeorm";
import { Estudiante } from "../../estudiantes/entities/estudiante.entity.js";
import { SalaTest } from "../../sala-test/entities/sala-test.entity.js";
import { decimalTransformer } from "../../common/transformers/decimal.transformer.js";

/** Resultado de UN estudiante en UNA sala de test (único por par sala + estudiante). */
@Entity('participaciones_test')
@Unique(['salaId', 'estudianteId'])
export class ParticipacionesTest {
    @PrimaryGeneratedColumn()
    idParticipacion: number;

    @Column({ type: 'int' })
    salaId: number;

    @ManyToOne(() => SalaTest, (sala) => sala.participaciones, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'salaId' })
    sala: Relation<SalaTest>;

    @Column({ type: 'int' })
    estudianteId: number;

    @ManyToOne(() => Estudiante, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'estudianteId' })
    estudiante: Relation<Estudiante>;

    @Column({ type: 'float', nullable: true })
    tiempoSegundos: number | null;

    @Column({ type: 'float', nullable: true })
    distanciaMetros: number | null;

    @Column({ type: 'float', nullable: true })
    frecuenciaCardiacaFinal: number | null;

    @Column({ type: 'int', nullable: true })
    etapaCompletadas: number | null;

    @Column({ type: 'decimal', precision: 6, scale: 2, nullable: true, transformer: decimalTransformer })
    vo2MaxCalculado: number | null;

    @Column({ type: 'varchar', length: 50, nullable: true })
    valoracion: string | null;

    @Column({ type: 'boolean', default: false })
    completado: boolean;

    @CreateDateColumn()
    fechaRegistro: Date;
}
