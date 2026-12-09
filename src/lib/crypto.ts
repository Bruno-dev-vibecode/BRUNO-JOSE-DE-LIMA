/**
 * Computes a lowercase hex SHA-256 digest using Web Crypto API.
 * Used for admin secondary password verification without storing plaintext passwords.
 */
export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Default initial admin panel passcode for first-time setup (hashed at runtime; admin can change immediately)
export const DEFAULT_ADMIN_PASSCODE_HINT = 'Senha inicial padrão: EFETIVA2026 (altere assim que entrar)';
export const DEFAULT_ADMIN_PASSCODE = 'EFETIVA2026';
