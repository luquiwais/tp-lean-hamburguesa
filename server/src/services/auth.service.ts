import { randomUUID } from 'node:crypto';
import type { AuthResponse, AuthUser, LoginInput, RegisterInput } from '@burger/shared';
import { env } from '../config/env';
import { conflict, unauthorized } from '../lib/errors';
import { signAccessToken } from '../lib/jwt';
import { hashPassword, verifyPassword } from '../lib/password';
import { generateRefreshToken, hashRefreshToken, safeEqualHex } from '../lib/refreshToken';
import type { Logger } from '../logger';
import { refreshTokenRepository } from '../repositories/refreshToken.repository';
import { userRepository, type UserRow } from '../repositories/user.repository';

// Resultado interno: el controller pone refreshToken en la cookie y
// devuelve el resto en el body.
export interface AuthResult {
  body: AuthResponse;
  refreshToken: string;
  refreshExpiresAt: Date;
}

const SESSION_INVALID = 'Sesión inválida o vencida';

const toAuthUser = (u: UserRow): AuthUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  phone: u.phone,
  role: u.role,
});

// Ventana de gracia del reuso: un token ROTADO hace menos de esto se acepta
// una vez mas. Cubre el caso real de recargar la pagina mientras el refresh
// del arranque esta en vuelo (el server rota, pero el navegador descarta la
// respuesta y se queda con la cookie vieja). Mismo criterio que el "reuse
// interval" de Auth0. Un token revocado por logout o por reuso (sin
// replaced_by) nunca entra en la gracia.
const REUSE_GRACE_MS = 30_000;

// Emite access token + un refresh token nuevo. familyId identifica la
// "sesion": se mantiene en cada rotacion y se crea uno nuevo en cada login.
async function issueTokens(
  user: UserRow,
  familyId: string = randomUUID(),
): Promise<AuthResult & { refreshId: string }> {
  const refreshToken = generateRefreshToken();
  const refreshExpiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000);
  const row = await refreshTokenRepository.create({
    userId: user.id,
    familyId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshExpiresAt,
  });

  return {
    body: {
      accessToken: signAccessToken({ sub: user.id, role: user.role }),
      expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
      user: toAuthUser(user),
    },
    refreshToken,
    refreshExpiresAt,
    refreshId: row.id,
  };
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await userRepository.findByEmailWithHash(input.email);
    if (existing) throw conflict('Ya existe una cuenta con ese email');

    // El rol SIEMPRE es customer: nunca se toma del body.
    const user = await userRepository.create({
      email: input.email,
      passwordHash: await hashPassword(input.password),
      name: input.name,
      phone: input.phone ?? null,
    });
    return issueTokens(user);
  },

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await userRepository.findByEmailWithHash(input.email);
    // Siempre se corre bcrypt (con hash falso si no existe) y el mensaje es
    // el mismo en ambos casos: no se revela si el email esta registrado.
    const ok = await verifyPassword(input.password, user?.password_hash ?? null);
    if (!user || !ok) throw unauthorized('Email o contraseña incorrectos');

    const { password_hash: _hash, ...publicUser } = user;
    return issueTokens(publicUser);
  },

  // Rotacion: cada refresh invalida el token usado y entrega uno nuevo.
  // Si llega un token YA revocado, alguien lo esta reusando (posible robo):
  // se revoca toda la familia y ambos (atacante y victima) deben re-loguear.
  // Excepcion: ventana de gracia (ver REUSE_GRACE_MS).
  async refresh(rawToken: string, log: Logger): Promise<AuthResult> {
    const tokenHash = hashRefreshToken(rawToken);
    const row = await refreshTokenRepository.findByHash(tokenHash);
    if (!row || !safeEqualHex(row.token_hash, tokenHash)) throw unauthorized(SESSION_INVALID);
    if (new Date(row.expires_at).getTime() <= Date.now()) throw unauthorized(SESSION_INVALID);

    if (row.revoked_at) {
      const rotatedAgo = Date.now() - new Date(row.revoked_at).getTime();
      if (row.replaced_by && rotatedAgo < REUSE_GRACE_MS) {
        // Reintento legitimo: el navegador corto el request (recargo la
        // pagina en medio del refresh) y nunca guardo la cookie nueva. Se
        // revoca el sucesor que se perdio y se emite otro en la misma sesion.
        const user = await userRepository.findById(row.user_id);
        if (!user) throw unauthorized(SESSION_INVALID);
        log.info('refresh_token_grace_retry', { user_id: row.user_id, family_id: row.family_id });
        await refreshTokenRepository.revokeFamily(row.family_id);
        return issueTokens(user, row.family_id);
      }
      log.warn('refresh_token_reuse_detected', { user_id: row.user_id, family_id: row.family_id });
      await refreshTokenRepository.revokeFamily(row.family_id);
      throw unauthorized(SESSION_INVALID);
    }

    const user = await userRepository.findById(row.user_id);
    if (!user) throw unauthorized(SESSION_INVALID);

    const next = await issueTokens(user, row.family_id);
    const rotated = await refreshTokenRepository.revokeIfActive(row.id, next.refreshId);
    if (!rotated) {
      // Otro request uso el mismo token en paralelo: tratar como reuso.
      log.warn('refresh_token_race_detected', { user_id: row.user_id, family_id: row.family_id });
      await refreshTokenRepository.revokeFamily(row.family_id);
      throw unauthorized(SESSION_INVALID);
    }
    return next;
  },

  // Cierra la sesion actual (toda la familia del token). Idempotente.
  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const row = await refreshTokenRepository.findByHash(hashRefreshToken(rawToken));
    if (row) await refreshTokenRepository.revokeFamily(row.family_id);
  },

  async me(userId: string): Promise<AuthUser> {
    const user = await userRepository.findById(userId);
    if (!user) throw unauthorized(SESSION_INVALID);
    return toAuthUser(user);
  },
};
