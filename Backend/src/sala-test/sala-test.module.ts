import { Module } from '@nestjs/common';
import { SalaTestService } from './sala-test.service.js';
import { SalaTestController } from './sala-test.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SalaTest } from './entities/sala-test.entity.js';
import { TipoTest } from '../tipo-test/entities/tipo-test.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([SalaTest, TipoTest])],
  controllers: [SalaTestController],
  providers: [SalaTestService],
  exports: [SalaTestService]
})
export class SalaTestModule {}
