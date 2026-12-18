import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CLOUDFLARE_ENV } from 'nestjs-cloudflare';

import type { Env } from '../env.js';
import { getAuth, type SessionUser, type UserRole } from './auth.js';
import { IS_PUBLIC_KEY, ROLES_KEY } from './decorators.js';

interface HttpRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: SessionUser;
}

/** Guard global: exige sesión de better-auth salvo en rutas @Public(). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(CLOUDFLARE_ENV) private readonly env: Env,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Los WebSockets ya se autentican en src/index.ts antes de llegar al Durable Object.
    if (context.getType() !== 'http') return true;

    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<HttpRequest>();
    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (typeof value === 'string') headers.set(key, value);
      else if (Array.isArray(value)) headers.set(key, value.join(', '));
    }

    const session = await getAuth(this.env).api.getSession({ headers });
    if (!session) throw new UnauthorizedException();
    request.user = session.user;

    const roles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, targets);
    if (roles?.length && !roles.includes(session.user.role as UserRole)) {
      throw new ForbiddenException();
    }
    return true;
  }
}
