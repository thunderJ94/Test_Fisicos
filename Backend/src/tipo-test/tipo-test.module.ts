import { Module } from '@nestjs/common';
import { TipoTestService } from './tipo-test.service.js';
import { TipoTestController } from './tipo-test.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TipoTest } from './entities/tipo-test.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([TipoTest])],
  controllers: [TipoTestController],
  providers: [TipoTestService],
})
export class TipoTestModule {}
