import { MAX_AVATAR_BYTES } from '#shared/avatar'
import { avatarTooBig, setAvatar } from '../../services/avatars'

export default userApi(async (event, db, user) => {
  // Ditolak sebelum isinya dibaca ke memori.
  if (Number(getHeader(event, 'content-length') ?? Infinity) > MAX_AVATAR_BYTES) throw avatarTooBig()
  return setAvatar(db, user.id, await readRawBody(event, false) ?? Buffer.alloc(0))
})
