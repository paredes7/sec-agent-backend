import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { EngineClientModule } from './engine-client/engine-client.module';
import { FindingsModule } from './findings/findings.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProjectsModule } from './projects/projects.module';
import { ScansModule } from './scans/scans.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      exclude: ['/api/{*path}', '/docs', '/docs/{*path}'],
    }),
    PrismaModule,
    EngineClientModule,
    ProjectsModule,
    ScansModule,
    FindingsModule,
    HealthModule,
  ],
})
export class AppModule {}
