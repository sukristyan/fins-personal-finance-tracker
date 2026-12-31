import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto'

type Cbor = number | string | Uint8Array | Map<Cbor, Cbor>
function cbor(v: Cbor): Buffer {
  const head = (major: number, n: number) => Buffer.from(n < 24 ? [major << 5 | n] : n < 256 ? [major << 5 | 24, n] : [major << 5 | 25, n >> 8, n & 255])
  if (typeof v === 'number') return v < 0 ? head(1, -1 - v) : head(0, v)
  if (typeof v === 'string') return Buffer.concat([head(3, Buffer.byteLength(v)), Buffer.from(v)])
  if (v instanceof Map) return Buffer.concat([head(5, v.size), ...[...v].flatMap(([k, x]) => [cbor(k), cbor(x)])])
  return Buffer.concat([head(2, v.length), v])
}
const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64url')
const sha = (b: Uint8Array | string) => createHash('sha256').update(b).digest()

/** Pengganti Face ID untuk tes: kunci sungguhan, tanda tangan sungguhan. */
export function softAuthenticator(origin: string) {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const jwk = publicKey.export({ format: 'jwk' })
  const id = randomBytes(20)
  const client = (type: string, challenge: string, from: string) => Buffer.from(JSON.stringify({ type, challenge, origin: from, crossOrigin: false }))
  // Bit 0 = pengguna ada, bit 2 = Face ID atau kode berhasil, bit 6 = kunci disertakan.
  const data = (flags: number, extra = Buffer.alloc(0)) => Buffer.concat([sha(new URL(origin).hostname), Buffer.from([flags, 0, 0, 0, 0]), extra])
  const wrap = <T>(response: T) => ({ id: b64(id), rawId: b64(id), type: 'public-key' as const, clientExtensionResults: {}, response })
  return {
    id: b64(id),
    create(challenge: string) {
      const key = cbor(new Map<Cbor, Cbor>([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x!, 'base64url')], [-3, Buffer.from(jwk.y!, 'base64url')]]))
      const authData = data(0x45, Buffer.concat([Buffer.alloc(16), Buffer.from([0, id.length]), id, key]))
      return wrap({
        clientDataJSON: b64(client('webauthn.create', challenge, origin)),
        attestationObject: b64(cbor(new Map<Cbor, Cbor>([['fmt', 'none'], ['attStmt', new Map()], ['authData', authData]]))),
      })
    },
    get(challenge: string, { verified = true, from = origin } = {}) {
      const authData = data(verified ? 0x05 : 0x01), json = client('webauthn.get', challenge, from)
      return wrap({ clientDataJSON: b64(json), authenticatorData: b64(authData), signature: b64(sign('sha256', Buffer.concat([authData, sha(json)]), privateKey)) })
    },
  }
}
