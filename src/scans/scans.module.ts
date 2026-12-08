import { Module } from '@nestjs/common';
import { EngineClientModule } from '../engine-client/engine-client.module';
import { ScansController } from './scans.controller';
import { ScansService } from './scans.service';

@Module({
  imports: [EngineClientModule],
  controllers: [ScansController],
  providers: [ScansService],
})
export class ScansModule {}
