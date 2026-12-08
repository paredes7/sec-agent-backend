import { Module } from '@nestjs/common';
import { EngineClientModule } from '../engine-client/engine-client.module';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  imports: [EngineClientModule],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
