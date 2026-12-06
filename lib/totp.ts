import "server-only"
import { createHmac } from "node:crypto"

// TOTP (RFC 6238): códigos de 6 dígitos cada 30 s, compatibles con Google Authenticator,
// Microsoft Authenticator, Authy o 1Password. Sin servicios externos ni costo.

const PASO_S = 30
const DIGITOS = 6
const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

export function base32(buf: Buffer) {
  let bits = 0
  let valor = 0
  let out = ""
  for (const byte of buf) {
    valor = (valor << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += ALFABETO[(valor >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += ALFABETO[(valor << (5 - bits)) & 31]
  return out
}

function hotp(secreto: Buffer, contador: number) {
  const msg = Buffer.alloc(8)
  msg.writeBigUInt64BE(BigInt(contador))
  const h = createHmac("sha1", secreto).update(msg).digest()
  const o = h[h.length - 1] & 0xf
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]
  return String(n % 10 ** DIGITOS).padStart(DIGITOS, "0")
}

export function pasoActual(ahora = Date.now()) {
  return Math.floor(ahora / 1000 / PASO_S)
}

/** Devuelve el paso aceptado (±1 paso de tolerancia de reloj) o null. */
export function verificarTotp(secreto: Buffer, codigo: string, ahora = Date.now()): number | null {
  if (!/^\d{6}$/.test(codigo)) return null
  const p = pasoActual(ahora)
  for (const d of [0, -1, 1]) if (hotp(secreto, p + d) === codigo) return p + d
  return null
}

export function generarTotp(secreto: Buffer, ahora = Date.now()) {
  return hotp(secreto, pasoActual(ahora))
}

export function uriOtpauth(emisor: string, cuenta: string, secreto: Buffer) {
  const etiqueta = encodeURIComponent(`${emisor}:${cuenta}`)
  return `otpauth://totp/${etiqueta}?secret=${base32(secreto)}&issuer=${encodeURIComponent(emisor)}&algorithm=SHA1&digits=${DIGITOS}&period=${PASO_S}`
}
