import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '../../config/config.service';
import { PrismaService } from '../../database/prisma.service';

export interface AdminTokenPayload {
  sub: string;
  email: string;
  role: string;
  name?: string | null;
}

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const auth = request.headers?.['authorization'] as string | undefined;
    if (!auth || !auth.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }
    const token = auth.slice(7);
    let payload: { sub: string; email?: string | null; role?: string };
    try {
      payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('JWT_ACCESS_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const admin = await this.prisma.admin.findUnique({
      where: { id: payload.sub },
    });
    if (admin) {
      request.admin = {
        sub: admin.id,
        email: admin.email,
        role: admin.role || 'ADMIN',
        name: admin.name,
      } satisfies AdminTokenPayload;
      return true;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });
    if (user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')) {
      request.admin = {
        sub: user.id,
        email: user.email ?? '',
        role: user.role,
        name: user.name,
      } satisfies AdminTokenPayload;
      return true;
    }

    throw new ForbiddenException('Admin privileges required');
  }
}

@Injectable()
export class SuperAdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const role = request.admin?.role;
    if (role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Super Admin access required');
    }
    return true;
  }
}
