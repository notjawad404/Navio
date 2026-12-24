import { api } from './api'

export const PHOTO_TYPES = 'image/jpeg,image/png,image/webp,image/gif,image/avif'

export async function uploadProfileImage(file) {
  const form = new FormData()
  form.append('file', file)
  const { picture } = await api.post('/users/me/avatar', form)
  return picture
}
