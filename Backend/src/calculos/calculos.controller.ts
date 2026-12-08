import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CalculosService } from './calculos.service.js';

@Controller('calculos')
export class CalculosController {
  constructor(private readonly calculosService: CalculosService) {}

}
