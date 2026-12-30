import { getAvatar } from '../../services/avatars'

export default userApi((event, db, user) => {
  const image = getAvatar(db, user.id)
  // Alamatnya berganti setiap kali fotonya berganti, jadi browser boleh menyimpannya lama.
  setHeaders(event, { 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=31536000, immutable' })
  return image
})
