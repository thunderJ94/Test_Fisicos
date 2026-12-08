import { Column, Entity, OneToMany, PrimaryGeneratedColumn, type Relation } from "typeorm";
import { Profesor } from "../../profesores/entities/profesore.entity.js";

/** Roles del sistema (RBAC). El valor se guarda tal cual en `roles.nombreRol` y viaja en el JWT. */
export enum TipoRol {
    ADMIN = "ADMIN",
    PROFESOR = "PROFESOR",
    ESTUDIANTE = "ESTUDIANTE",
}

@Entity('roles')
export class Rol {
    @PrimaryGeneratedColumn()
    idRol: number;

    @Column({ type: 'varchar', length: 20, unique: true })
    nombreRol: TipoRol;

    @OneToMany(() => Profesor, (profesor) => profesor.rol)
    profesores: Relation<Profesor[]>;
}
