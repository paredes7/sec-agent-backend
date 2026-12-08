import { Module } from '@nestjs/common';
import { EngineClientService } from './engine-client.service';

@Module({
  providers: [EngineClientService],
  exports: [EngineClientService],
})
export class EngineClientModule {}
