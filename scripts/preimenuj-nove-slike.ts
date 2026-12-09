import config from '@payload-config'
import type { Media } from '@/payload-types'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createLocalReq, getPayload } from 'payload'

const APPLY = process.env.APPLY === '1'
const context = { disableRevalidate: true }
const names = [
  ['11.17.20', 'zenske-termo-masne-srca-zvezde'],
  ['11.17.21 (1)', 'zenske-termo-srca'],
  ['11.17.21 (2)', 'zenske-termo-cvetici-sitni-motivi'],
  ['11.17.21', 'zenske-termo-srca-zvezda-pruge'],
  ['16.37.28', 'sportske-3-4-termo-bele'],
  ['16.37.54', 'sportske-duge-termo-crne'],
  ['17.53.09', 'klasicne-termo-crne'],
  ['17.53.31', 'muske-termo-rombovi'],
  ['17.57.17', 'sportske-nazuvice-jezicak-crne'],
  ['18.06.54', 'klasicne-crne-muske-carape-flat'],
  ['18.12.57', 'muske-siroke-pruge'],
  ['18.21.23', 'muske-pruge-na-nogavici'],
  ['18.25.13', 'muske-tanke-pruge'],
  ['18.34.34', 'muske-rombovi-tri-boje'],
  ['18.37.19', 'zenske-rebraste-cetiri-boje'],
  ['18.42.54', 'zenske-tackasto-srce'],
  ['18.46.22', 'zenske-tackasta-masna'],
  ['18.51.15', 'zenske-cvetic-tackice'],
] as const

const bucket = process.env.S3_BUCKET ?? ''
const publicBase = process.env.S3_PUBLIC_URL?.replace(/\/$/, '')
if (!bucket || !publicBase?.startsWith('https://')) throw new Error('Nedostaje konfiguracija skladišta.')

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'media', pagination: false, depth: 0 })
const { docs: products } = await payload.find({ collection: 'products', pagination: false, depth: 0 })
const galleryIds = new Set(products.flatMap((product) =>
  (product.gallery ?? []).map(({ image }) => typeof image === 'number' ? image : image.id)))

function renameObject(oldName: string, oldUrl: string, newName: string) {
  const prefix = publicBase + '/'
  if (!oldUrl.startsWith(prefix)) throw new Error(`Slika nije u očekivanom skladištu: ${oldName}`)
  const from = decodeURIComponent(new URL(oldUrl).pathname.slice(new URL(prefix).pathname.length))
  const slash = from.lastIndexOf('/') + 1
  if (from.slice(slash) !== oldName) throw new Error(`Ključ slike se razlikuje od metapodataka: ${oldName}`)
  const to = from.slice(0, slash) + newName
  const url = prefix + to.split('/').map(encodeURIComponent).join('/')
  return { from, to, url }
}

type ImageSizes = NonNullable<Media['sizes']>
type Move = ReturnType<typeof renameObject>

const plans = names.flatMap(([time, name]) => {
  const matches = docs.filter((media) => galleryIds.has(media.id) && media.alt.endsWith(`, fotografija modela ${time}`))
  if (matches.length !== 1) throw new Error(`Očekivana je jedna slika u galerijama za ${time}.`)
  const [media] = matches
  const filename = `${name}.webp`
  if (media.filename === filename) return []
  if (!media.filename?.endsWith('.webp') || !media.url) throw new Error(`Nedostaje izvorna slika: ${time}`)
  if (docs.some((other) => other.id !== media.id && other.filename === filename)) {
    throw new Error(`Naziv je zauzet u Medijima: ${filename}`)
  }
  const objects = [renameObject(media.filename, media.url, filename)]
  const oldStem = media.filename.slice(0, -5)
  const sizes: ImageSizes = { ...media.sizes }
  for (const key of Object.keys(sizes) as Array<keyof ImageSizes>) {
    const old = sizes[key]
    if (!old?.filename) continue
    if (!old.filename.startsWith(oldStem + '-') || !old.url) throw new Error(`Neočekivana izvedena slika: ${old.filename}`)
    const newName = name + old.filename.slice(oldStem.length)
    const move = renameObject(old.filename, old.url, newName)
    objects.push(move)
    sizes[key] = { ...old, filename: newName, url: move.url }
  }
  return [{ media, filename, sizes, objects }]
})

console.log(APPLY ? 'PRIMENA' : 'PREGLED — bez upisa')
for (const { media, filename, objects } of plans) {
  console.log(`#${media.id} ${media.filename} -> ${filename} (${objects.length} S3 fajla)`)
}
console.log(`Preimenovanje: ${plans.length} postojećih zapisa u Medijima.`)
if (!APPLY || plans.length === 0) process.exit(0)

const require = createRequire(import.meta.url)
const storageRequire = createRequire(require.resolve('@payloadcms/storage-s3'))
const { S3Client, CopyObjectCommand, HeadObjectCommand } = storageRequire('@aws-sdk/client-s3')
const accessKeyId = process.env.S3_ACCESS_KEY_ID
const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY
if (!accessKeyId || !secretAccessKey || !process.env.S3_ENDPOINT) throw new Error('Nedostaje S3 pristup.')
const client = new S3Client({
  endpoint: process.env.S3_ENDPOINT, forcePathStyle: true,
  region: process.env.S3_REGION || 'auto', credentials: { accessKeyId, secretAccessKey },
})

async function head(key: string) {
  try {
    return await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key })) as { ETag?: string; ContentLength?: number }
  } catch (error) {
    if (error instanceof Error && ['NotFound', 'NoSuchKey'].includes(error.name)) return
    throw error
  }
}

async function prepareObject(move: Move) {
  const [source, destination] = await Promise.all([head(move.from), head(move.to)])
  if (!source?.ETag) throw new Error(`Nedostaje izvorni S3 objekat: ${move.from}`)
  if (destination && (destination.ETag !== source.ETag || destination.ContentLength !== source.ContentLength)) {
    throw new Error(`Naziv je zauzet u skladištu: ${move.to}`)
  }
  if (!destination) {
    await client.send(new CopyObjectCommand({
      Bucket: bucket, Key: move.to,
      CopySource: [bucket, ...move.from.split('/')].map(encodeURIComponent).join('/'),
      CopySourceIfMatch: source.ETag,
    }))
  }
  const [saved, available] = await Promise.all([head(move.to), fetch(move.url, { method: 'HEAD' })])
  if (!available.ok || saved?.ETag !== source.ETag || saved?.ContentLength !== source.ContentLength) {
    throw new Error(`Novi naziv slike nije dostupan ili je sadržaj različit: ${move.to}`)
  }
}

await mkdir('.data/backups', { recursive: true })
const backup = `.data/backups/nazivi-novih-slika-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
await writeFile(backup, JSON.stringify(plans.map(({ media }) => media), null, 2), { flag: 'wx' })
console.log('Rezervna kopija:', backup)

for (const { objects } of plans) await Promise.all(objects.map(prepareObject))

const transactionID = await payload.db.beginTransaction()
if (transactionID == null) throw new Error('Nije moguće otvoriti transakciju.')
try {
  const req = await createLocalReq({ req: { transactionID }, context: { ...context } }, payload)
  for (const { media, filename, sizes, objects } of plans) {
    const current = await payload.findByID({ collection: 'media', id: media.id, depth: 0, req })
    if (current.updatedAt !== media.updatedAt) throw new Error(`Zapis je promenjen u međuvremenu: ${media.id}`)
    const updated = await payload.update({
      collection: 'media', id: media.id, req, context: { ...context },
      data: { filename, sizes, url: objects[0].url },
    })
    if (updated.filename !== filename || updated.url !== objects[0].url) {
      throw new Error(`Preimenovanje nije upisano za sliku ${media.id}.`)
    }
  }
  await payload.db.commitTransaction(transactionID)
} catch (error) {
  await payload.db.rollbackTransaction(transactionID)
  throw error
}
console.log('Nazivi u Medijima su ažurirani.')
process.exit(0)
