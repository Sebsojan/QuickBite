// Loaded only by the local preview. These are text placeholders, never real documents.
export async function examples(last4: string, name: string) {
  const labels = ['Profile photo', 'Identity proof', 'Driving licence', 'Vehicle RC']
  return Promise.all(
    labels.map(async (label, i) => {
      const canvas = document.createElement('canvas')
      canvas.width = 640
      canvas.height = i === 0 ? 640 : 350
      const ctx = canvas.getContext('2d')!
      ctx.fillStyle = '#19212e'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#ff6978'
      ctx.font = 'bold 25px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('LOCAL TEST ONLY', 320, 65)
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 34px sans-serif'
      ctx.fillText(label, 320, 136)
      ctx.font = '26px sans-serif'
      ctx.fillText(name, 320, 191, 560)
      ctx.font = 'bold 32px monospace'
      ctx.fillText(i === 1 ? 'XXXX XXXX ' + last4 : 'Fictional document', 320, 264)
      if (i === 0) {
        ctx.fillStyle = '#ce1633'
        ctx.beginPath()
        ctx.arc(320, 428, 116, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'white'
        ctx.font = 'bold 90px sans-serif'
        ctx.fillText('QB', 320, 460)
      }
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(Error('Could not create preview images.'))),
          'image/png',
        ),
      )
      return new File([blob], 'test-' + (i + 1) + '.png', { type: 'image/png' })
    }),
  )
}
