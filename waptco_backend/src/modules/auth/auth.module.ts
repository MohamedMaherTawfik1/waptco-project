import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminsModule } from '../admins/admins.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SessionEntity } from './entities/session.entity';
import { SessionAuthGuard, CsrfGuard, PermissionsGuard } from './auth.guards';
@Module({
  imports: [AdminsModule, TypeOrmModule.forFeature([SessionEntity])],
  controllers: [AuthController],
  providers: [AuthService, SessionAuthGuard, CsrfGuard, PermissionsGuard],
  exports: [AuthService, SessionAuthGuard, CsrfGuard, PermissionsGuard],
})
export class AuthModule {}
