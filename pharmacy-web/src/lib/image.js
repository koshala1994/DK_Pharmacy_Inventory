// Photo එක උපරිම 1600px, JPEG ලෙස කුඩා කරනවා (EXIF rotation එකත් හරියනවා)
export async function compressImage(file, maxSide = 1600, quality = 0.85) {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * scale)
  const h = Math.round(bmp.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').drawImage(bmp, 0, 0, w, h)

  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality))
  return new File([blob], 'prescription.jpg', { type: 'image/jpeg' })
}