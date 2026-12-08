import { Injectable } from '@nestjs/common';

@Injectable()
export class CalculosService {
  
  private CalcularEdad(fechaNacimiento: Date) : number {
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const m = hoy.getMonth() - nacimiento.getMonth();
    if(m < 0 || (m === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad;
  }


  calcularRockport(
    pesoKg: number,
    genero: string,
    fechaNacimiento: Date,
    tiempoMinutos: number,
    fcFinal: number,
  ){
    const edad = this.CalcularEdad(fechaNacimiento);
    const pesoLibras = pesoKg * 2.20462;
    const factorGenero = genero.toUpperCase() === 'M' ? 1 : 0;

    const vo2Max =
    132.853 -
    (0.0769 * pesoLibras) - 
    (0.3877 * edad) + 
    (6.315 * factorGenero) - 
    (3.2649 * tiempoMinutos) - 
    (0.1565 * fcFinal);
 
    const valoracion = this.obtenerValoracionV02(vo2Max, edad, genero);
    return {
    vo2Max: parseFloat(vo2Max.toFixed(2)),
    valoracion,
    };
  }


  calcularCooper(distanciaMetros: number, genero: string){
    const vo2Max = (distanciaMetros - 504.9) / 44.9;
    const valoracion = this.obtenerValoracionCooper(distanciaMetros, genero);

    return {
      vo2Max: parseFloat(vo2Max.toFixed(2)),
      valoracion,
    }
  }

  private obtenerValoracionV02(vo2: number, edad: number, genero: string) : string {
    if(vo2 > 50) return 'Excelente';
    if(vo2 > 42) return 'Bueno';
    if(vo2 > 35) return 'Regular';
    return 'Necesita Mejorar';
  }

  private obtenerValoracionCooper(distancia: number, genero: string) : string {
    if (genero.toUpperCase() === 'M') {
      if (distancia > 2700) return 'Excelente';
      if (distancia > 2200) return 'Bueno';
      if (distancia > 1800) return 'Regular';
      return 'Deficiente';
    } else {
      if (distancia > 2300) return 'Excelente';
      if (distancia > 1900) return 'Bueno';
      if (distancia > 1500) return 'Regular';
      return 'Deficiente';
    }
  }
}
