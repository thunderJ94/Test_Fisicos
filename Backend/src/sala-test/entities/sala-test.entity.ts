import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn, type Relation } from "typeorm";
import { Curso } from "../../cursos/entities/curso.entity.js";
import { ParticipacionesTest } from "../../participaciones-test/entities/participaciones-test.entity.js";
import { TipoTest } from "../../tipo-test/entities/tipo-test.entity.js";

@Entity()
export class SalaTest {
    @PrimaryGeneratedColumn()
    idSala: number;

    @Column({ type: 'varchar', length: 150 })
    titulo: string;

    @Column({ type: 'int' })
    cursoId: number;

    @Column({ type: 'int' })
    tipoTestId: number;

    @ManyToOne(() => TipoTest, (tipo) => tipo.salaTest, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'tipoTestId' })
    tipoTest: Relation<TipoTest>;

    @ManyToOne(() => Curso, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'cursoId' })
    curso: Relation<Curso>;

    @Column({ type: 'boolean', default: true })
    activa: boolean;

    @CreateDateColumn()
    fechaCreacion: Date;

    @OneToMany(() => ParticipacionesTest, (participacion) => participacion.sala)
    participaciones: Relation<ParticipacionesTest[]>;
}
