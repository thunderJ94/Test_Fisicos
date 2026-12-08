import { Column, Entity, OneToMany, PrimaryGeneratedColumn, type Relation } from "typeorm";
import { SalaTest } from "../../sala-test/entities/sala-test.entity.js";

@Entity('tipos_test')
export class TipoTest {
    @PrimaryGeneratedColumn()
    idTipoTest: number;

    @Column({ type: 'varchar', length: 100, unique: true })
    nombre: string;

    @Column({ type: 'text', nullable: true })
    descripcion: string;

    @Column({ type: 'varchar', length: 50 })
    unidadesMedida: string;

    @OneToMany(() => SalaTest, (sala) => sala.tipoTest)
    salaTest: Relation<SalaTest[]>;
}
