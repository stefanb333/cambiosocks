import { adminOnly, anyone, isAdmin, staffOnly } from '@/access'
import { linkFields } from '@/fields/link'
import { panelColorField } from '@/fields/panelColor'
import { revalidate } from '@/hooks/revalidate'
import type { GlobalConfig } from 'payload'

const afterChangeRevalidate =
  (tag: string): NonNullable<NonNullable<GlobalConfig['hooks']>['afterChange']>[number] =>
  async ({ doc, req }) => {
    await revalidate(req, { tags: [tag] })
    return doc
  }

export const Header: GlobalConfig = {
  slug: 'header',
  label: 'Zaglavlje (meni)',
  admin: { group: 'Sajt' },
  access: { read: anyone, update: staffOnly },
  fields: [
    {
      name: 'navItems',
      label: 'Stavke menija',
      type: 'array',
      maxRows: 8,
      labels: { singular: 'Stavka', plural: 'Stavke' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'label',
              label: 'Tekst',
              type: 'text',
              required: true,
              admin: { width: '50%' },
            },
            { name: 'url', label: 'Adresa', type: 'text', admin: { width: '50%' } },
          ],
        },
        {
          name: 'showCollections',
          label: 'Podmeni sa kolekcijama',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description: 'Automatski prikazuje kolekcije označene za meni (stavka "Kategorije").',
          },
        },
        {
          name: 'children',
          label: 'Podmeni (ručno)',
          type: 'array',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'label',
                  label: 'Tekst',
                  type: 'text',
                  required: true,
                  admin: { width: '50%' },
                },
                {
                  name: 'url',
                  label: 'Adresa',
                  type: 'text',
                  required: true,
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'searchPlaceholder',
      label: 'Tekst u polju pretrage',
      type: 'text',
      defaultValue: 'Pretraži proizvode',
    },
    {
      name: 'bannerText',
      label: 'Tekst crne trake (vrh stranice)',
      type: 'text',
      admin: {
        description:
          'Ako je prazno, prikazuje se automatski: prag besplatne dostave ili rok dostave iz Podešavanja prodavnice.',
      },
    },
    {
      name: 'menuNewsletterText',
      label: 'Newsletter u meniju: tekst',
      type: 'textarea',
      defaultValue:
        'Prijavite se na Cambio novosti i uzmite 10% popusta* na prvu porudžbinu, uz najnovije kolekcije i ponude.',
      admin: {
        description: 'Plavi newsletter na dnu menija (telefon i padajući meni na računaru).',
      },
    },
    {
      name: 'menuNewsletterNote',
      label: 'Newsletter u meniju: napomena',
      type: 'text',
      defaultValue: '*Popust se ne može kombinovati sa drugim ponudama.',
      admin: { description: 'Ispod polja; dodaje se link na politiku privatnosti.' },
    },
  ],
  hooks: { afterChange: [afterChangeRevalidate('global:header')] },
}

export const Footer: GlobalConfig = {
  slug: 'footer',
  label: 'Podnožje',
  admin: { group: 'Sajt' },
  access: { read: anyone, update: staffOnly },
  fields: [
    { name: 'heading', label: 'Naslov', type: 'text', defaultValue: 'Dobrodošli u Cambio svet' },
    {
      name: 'emailPlaceholder',
      label: 'Tekst u polju za email',
      type: 'text',
      defaultValue: 'Vaša e-mail adresa',
    },
    { name: 'buttonLabel', label: 'Tekst dugmeta', type: 'text', defaultValue: 'Prijavi se' },
    { name: 'newsletterNote', label: 'Tekst ispod prijave', type: 'text' },
    {
      name: 'groups',
      label: 'Grupe linkova',
      type: 'array',
      maxRows: 4,
      fields: [
        { name: 'heading', label: 'Naslov grupe', type: 'text', required: true },
        {
          name: 'links',
          label: 'Linkovi',
          type: 'array',
          fields: linkFields('link', 'Link', false).fields,
        },
      ],
    },
    {
      name: 'legalLinks',
      label: 'Pravni linkovi',
      type: 'array',
      fields: linkFields('link', 'Link', false).fields,
    },
    {
      name: 'copyright',
      label: 'Copyright',
      type: 'text',
      defaultValue: '© 2026 Cambio. Sva prava zadržana.',
    },
    { name: 'location', label: 'Lokacija', type: 'text', defaultValue: 'Novi Pazar · Srbija' },
  ],
  hooks: { afterChange: [afterChangeRevalidate('global:footer')] },
}

export const PromoBar: GlobalConfig = {
  slug: 'promo-bar',
  label: 'Promo traka',
  admin: { group: 'Sajt' },
  access: { read: anyone, update: staffOnly },
  fields: [
    { name: 'enabled', label: 'Prikaži traku', type: 'checkbox', defaultValue: false },
    { name: 'text', label: 'Tekst', type: 'text', maxLength: 90 },
    { name: 'url', label: 'Link (opciono)', type: 'text' },
    {
      name: 'theme',
      label: 'Boja',
      type: 'select',
      defaultValue: 'blue',
      options: [
        { label: 'Plava', value: 'blue' },
        { label: 'Žuta', value: 'yellow' },
        { label: 'Crna', value: 'black' },
      ],
    },
  ],
  hooks: { afterChange: [afterChangeRevalidate('global:promo-bar')] },
}

export const HomePage: GlobalConfig = {
  slug: 'home-page',
  label: 'Početna stranica',
  admin: { group: 'Sajt' },
  access: { read: anyone, update: staffOnly },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Hero',
          name: 'hero',
          fields: [
            { name: 'heading', label: 'Naslov', type: 'text', required: true },
            { name: 'subheading', label: 'Podnaslov', type: 'textarea' },
            {
              name: 'image',
              label: 'Slika (računar)',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Obavezna za prikaz hero sekcije. Dimenzije 2880 x 768 px (odnos 15:4, prikaz 1440 x 384).',
              },
            },
            {
              name: 'mobileImage',
              label: 'Slika (telefon, uspravna)',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Dimenzije 1170 x 1560 px (odnos 3:4).' },
            },
            {
              name: 'showText',
              label: 'Prikaži traku sa tekstom ispod slike',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  'Traka u boji ispod slike sa podnaslovom (bez podnaslova: naslov). Tekst nikad ne ide preko slike; naslov ostaje za pretraživače i čitače ekrana.',
              },
            },
            {
              name: 'bandColor',
              label: 'Boja trake ispod slike',
              type: 'text',
              defaultValue: '#000000',
              admin: {
                description:
                  'Heks boja, npr. #000000 (crna) ili #0462cd (Cambio plava). Tekst je beo.',
              },
            },
            {
              name: 'link',
              label: 'Link cele slike',
              type: 'text',
              admin: {
                description: 'Unutrašnja putanja (npr. /kolekcije/nova-godina) ili pun URL.',
              },
            },
            linkFields('primaryCta', 'Glavno dugme'),
            linkFields('secondaryCta', 'Drugo dugme'),
          ],
        },
        {
          label: 'Kategorije',
          name: 'categories',
          fields: [
            { name: 'heading', label: 'Naslov', type: 'text' },
            { name: 'subheading', label: 'Podnaslov', type: 'textarea' },
            {
              name: 'cards',
              label: 'Kartice',
              type: 'array',
              maxRows: 6,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'tag1', label: 'Oznaka 1', type: 'text', admin: { width: '33%' } },
                    { name: 'tag2', label: 'Oznaka 2', type: 'text', admin: { width: '33%' } },
                    {
                      name: 'theme',
                      label: 'Boja kartice',
                      type: 'select',
                      defaultValue: 'light',
                      admin: { width: '33%' },
                      options: [
                        { label: 'Bež', value: 'light' },
                        { label: 'Plava', value: 'blue' },
                      ],
                    },
                  ],
                },
                {
                  name: 'tagTheme',
                  label: 'Boja oznaka',
                  type: 'select',
                  defaultValue: 'blue',
                  options: [
                    { label: 'Plava', value: 'blue' },
                    { label: 'Žuta', value: 'yellow' },
                    { label: 'Tamnoplava', value: 'dark-blue' },
                  ],
                },
                { name: 'title', label: 'Naslov', type: 'text', required: true },
                { name: 'text', label: 'Tekst', type: 'textarea' },
                { name: 'image', label: 'Slika', type: 'upload', relationTo: 'media' },
                linkFields('cta', 'Dugme'),
              ],
            },
          ],
        },
        {
          label: 'Sreća u svakom paru',
          name: 'pairs',
          description:
            'Red kartica ispod prosečne ocene (slika na beloj podlozi i naziv) i traka u boji ispod njih.',
          fields: [
            { name: 'enabled', label: 'Prikaži sekciju', type: 'checkbox', defaultValue: true },
            { name: 'heading', label: 'Naslov', type: 'text' },
            {
              name: 'items',
              label: 'Kartice',
              type: 'array',
              maxRows: 8,
              labels: { singular: 'Kartica', plural: 'Kartice' },
              admin: {
                description:
                  'Najviše 8. Redosled se menja prevlačenjem. Slike treba da budu kvadratne, na beloj podlozi.',
              },
              fields: [
                { name: 'title', label: 'Naziv', type: 'text', required: true },
                {
                  name: 'link',
                  label: 'Link',
                  type: 'text',
                  admin: {
                    description: 'Unutrašnja putanja (npr. /kolekcije/poklon-set) ili pun URL.',
                  },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'image',
                      label: 'Slika',
                      type: 'upload',
                      relationTo: 'media',
                      required: true,
                      admin: { width: '50%' },
                    },
                    {
                      name: 'swapImage',
                      label: 'Druga slika (smenjuje se sa prvom)',
                      type: 'upload',
                      relationTo: 'media',
                      admin: {
                        width: '50%',
                        description: 'Ostavite prazno ako slika treba da stoji.',
                      },
                    },
                  ],
                },
              ],
            },
            { name: 'bandText', label: 'Traka: tekst', type: 'text' },
            {
              type: 'row',
              fields: [
                {
                  name: 'bandLinkLabel',
                  label: 'Traka: tekst linka',
                  type: 'text',
                  admin: { width: '50%' },
                },
                {
                  name: 'bandLink',
                  label: 'Traka: link',
                  type: 'text',
                  admin: { width: '50%', description: 'Npr. /kolekcije/nova-godina' },
                },
              ],
            },
            {
              name: 'bandColor',
              label: 'Boja trake',
              type: 'text',
              defaultValue: '#f1350f',
              admin: { description: 'Heks boja, npr. #f1350f (crvena).' },
            },
          ],
        },
        {
          label: 'Dve slike',
          name: 'showcase',
          description:
            'Dve slike ispod kategorija (kao na originalu): leva stoji, desne se smenjuju. Tekst je ispod svake slike.',
          fields: [
            { name: 'enabled', label: 'Prikaži sekciju', type: 'checkbox', defaultValue: true },
            {
              name: 'left',
              label: 'Leva slika',
              type: 'group',
              fields: [
                { name: 'image', label: 'Slika', type: 'upload', relationTo: 'media' },
                { name: 'title', label: 'Naslov', type: 'text' },
                { name: 'text', label: 'Tekst', type: 'textarea' },
                {
                  name: 'link',
                  label: 'Link',
                  type: 'text',
                  admin: {
                    description: 'Unutrašnja putanja (npr. /kolekcije/nova-godina) ili pun URL.',
                  },
                },
              ],
            },
            {
              name: 'right',
              label: 'Desne slike (smenjuju se)',
              type: 'group',
              fields: [
                {
                  name: 'slides',
                  label: 'Slike',
                  type: 'array',
                  maxRows: 6,
                  labels: { singular: 'Slika', plural: 'Slike' },
                  fields: [
                    {
                      name: 'image',
                      label: 'Slika',
                      type: 'upload',
                      relationTo: 'media',
                      required: true,
                    },
                  ],
                },
                {
                  name: 'interval',
                  label: 'Smena na svakih (sekundi)',
                  type: 'number',
                  defaultValue: 5,
                  min: 2,
                  max: 20,
                },
                { name: 'title', label: 'Naslov', type: 'text' },
                { name: 'text', label: 'Tekst', type: 'textarea' },
                {
                  name: 'link',
                  label: 'Link',
                  type: 'text',
                  admin: {
                    description: 'Unutrašnja putanja (npr. /kolekcije/nova-godina) ili pun URL.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Kartice poklona',
          name: 'giftCards',
          description: 'Naslov i kartice sa slikom i tekstom ispod (ispod sekcije "Dve slike").',
          fields: [
            { name: 'enabled', label: 'Prikaži sekciju', type: 'checkbox', defaultValue: true },
            { name: 'heading', label: 'Naslov', type: 'text' },
            {
              name: 'items',
              label: 'Kartice',
              type: 'array',
              maxRows: 6,
              labels: { singular: 'Kartica', plural: 'Kartice' },
              fields: [
                { name: 'image', label: 'Slika', type: 'upload', relationTo: 'media' },
                { name: 'title', label: 'Naslov', type: 'text', required: true },
                { name: 'text', label: 'Tekst', type: 'textarea' },
                {
                  name: 'link',
                  label: 'Link',
                  type: 'text',
                  admin: {
                    description: 'Unutrašnja putanja (npr. /kolekcije/nova-godina) ili pun URL.',
                  },
                },
              ],
            },
          ],
        },
        {
          label: 'Traka sa panelom',
          name: 'promoBand',
          description:
            'Slika levo i obojeni panel desno sa naslovom, tekstom i dugmetom (talasasta donja ivica).',
          fields: [
            { name: 'enabled', label: 'Prikaži sekciju', type: 'checkbox', defaultValue: true },
            { name: 'image', label: 'Slika', type: 'upload', relationTo: 'media' },
            { name: 'title', label: 'Naslov', type: 'text' },
            { name: 'text', label: 'Tekst', type: 'textarea' },
            {
              type: 'row',
              fields: [
                {
                  name: 'ctaLabel',
                  label: 'Tekst dugmeta',
                  type: 'text',
                  defaultValue: 'Pogledaj kolekciju',
                  admin: { width: '50%' },
                },
                {
                  name: 'ctaLink',
                  label: 'Link dugmeta',
                  type: 'text',
                  admin: { width: '50%', description: 'Npr. /kolekcije/nova-godina' },
                },
              ],
            },
            {
              name: 'color',
              label: 'Boja panela',
              type: 'text',
              defaultValue: '#1d5c3f',
              admin: {
                description:
                  'Heks boja, npr. #1d5c3f (zelena), #0462cd (Cambio plava), #0f0f0f (crna).',
              },
            },
          ],
        },
        {
          label: 'Izdvojeni proizvodi',
          name: 'featured',
          fields: [
            { name: 'heading', label: 'Naslov', type: 'text' },
            { name: 'note', label: 'Tekst ispod', type: 'textarea' },
            {
              name: 'buttonLabel',
              label: 'Tekst dugmeta na kartici',
              type: 'text',
              defaultValue: 'Dodaj u Korpu',
            },
            {
              name: 'colorsLabel',
              label: 'Tekst ispod boja',
              type: 'text',
              defaultValue: 'Dostupne Boje',
            },
            {
              name: 'products',
              label: 'Proizvodi',
              type: 'relationship',
              relationTo: 'products',
              hasMany: true,
              maxRows: 8,
            },
          ],
        },
        {
          label: 'Velika slika (posle izdvojenih)',
          name: 'ctaBanner',
          description:
            'Slika preko cele širine posle izdvojenih proizvoda, ispod nje traka u boji sa naslovom, tekstom i dugmetom (tekst ne ide preko slike).',
          fields: [
            { name: 'headingLine1', label: 'Naslov, prvi red', type: 'text' },
            { name: 'headingLine2', label: 'Naslov, drugi red', type: 'text' },
            { name: 'text', label: 'Tekst', type: 'textarea' },
            {
              name: 'image',
              label: 'Slika',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description:
                  'Dimenzije 2880 x 960 px (odnos 3:1, prikaz 1440 x 480; na telefonu se seče na 3:4 po fokusu).',
              },
            },
            {
              name: 'bandColor',
              label: 'Boja trake ispod slike',
              type: 'text',
              defaultValue: '#0462cd',
              admin: { description: 'Heks boja; tekst je beo, dugme belo.' },
            },
            {
              name: 'pillImage',
              label: 'Mala slika u naslovu',
              type: 'upload',
              relationTo: 'media',
            },
            {
              name: 'collectionImage',
              label: 'Pozadinska slika na stranici kolekcije',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description: 'Isti baner se prikazuje ispod proizvoda u kolekciji, sa ovom slikom.',
              },
            },
            linkFields('cta', 'Dugme'),
          ],
        },
        {
          label: 'Recenzije',
          name: 'reviews',
          fields: [
            { name: 'heading', label: 'Naslov', type: 'text' },
            { name: 'subheading', label: 'Podnaslov', type: 'text' },
            // Kartice su odobrene recenzije kupaca (Prodaja > Recenzije, "Prikaži na početnoj"), D-068.
            linkFields('topCta', 'Dugme gore'),
            {
              name: 'formButtonLabel',
              label: 'Dugme dole (otvara formu za recenziju)',
              type: 'text',
              defaultValue: 'Ostavi Recenziju',
            },
          ],
          description:
            'Kartice su odobrene recenzije kupaca iz Prodaja > Recenzije: prvo one sa oznakom "Prikaži na početnoj", pa najnovije sa ocenom 4 ili 5 (najviše 6).',
        },
        {
          label: 'Newsletter',
          name: 'newsletter',
          fields: [
            { name: 'heading', label: 'Naslov', type: 'text' },
            { name: 'subheading', label: 'Podnaslov', type: 'text' },
            { name: 'placeholder', label: 'Tekst u polju', type: 'text' },
            {
              name: 'note',
              label: 'Tekst ispod',
              type: 'text',
              admin: { description: 'Deo teksta između ** ** prikazuje se žutom bojom.' },
            },
            { name: 'image', label: 'Pozadinska slika', type: 'upload', relationTo: 'media' },
          ],
        },
      ],
    },
  ],
  hooks: { afterChange: [afterChangeRevalidate('global:home-page')] },
}

export const ShopSettings: GlobalConfig = {
  slug: 'shop-settings',
  label: 'Podešavanja prodavnice',
  admin: {
    group: 'Podešavanja',
    hidden: ({ user }) => (user as { role?: string } | null)?.role !== 'admin',
  },
  access: { read: adminOnly, update: ({ req }) => isAdmin({ req }) },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Dostava',
          fields: [
            {
              name: 'shippingPrice',
              label: 'Cena dostave (RSD)',
              type: 'number',
              required: true,
              defaultValue: 300,
              min: 0,
            },
            {
              name: 'freeShippingThreshold',
              label: 'Besplatna dostava od (RSD)',
              type: 'number',
              min: 0,
              admin: { description: 'Prazno = besplatna dostava je isključena.' },
            },
            {
              name: 'deliveryEstimate',
              label: 'Rok isporuke',
              type: 'text',
              defaultValue: '2 do 5 radnih dana',
            },
            {
              name: 'countries',
              label: 'Države za dostavu',
              type: 'text',
              hasMany: true,
              defaultValue: ['Srbija'],
            },
          ],
        },
        {
          label: 'Obaveštenja',
          fields: [
            {
              name: 'notifyEmails',
              label: 'Email adrese za nove porudžbine',
              type: 'text',
              hasMany: true,
              admin: {
                description: 'Ako je prazno, koristi se EMAIL_NOTIFY_TO iz podešavanja servera.',
              },
              validate: (value: string[] | null | undefined) =>
                !value?.length ||
                value.every((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) ||
                'Unesite ispravne email adrese.',
            },
            {
              name: 'newsletterDiscountCode',
              label: 'Kod za popust za nove pretplatnike',
              type: 'text',
              defaultValue: 'DOBRODOSLI10',
            },
          ],
        },
        {
          label: 'Kontakt',
          fields: [
            { name: 'email', label: 'Email', type: 'email' },
            { name: 'phone', label: 'Telefon', type: 'text' },
            { name: 'address', label: 'Adresa', type: 'text' },
            { name: 'hours', label: 'Radno vreme', type: 'text' },
            { name: 'instagram', label: 'Instagram URL', type: 'text' },
            { name: 'tiktok', label: 'TikTok URL', type: 'text' },
            { name: 'facebook', label: 'Facebook URL', type: 'text' },
          ],
        },
        {
          label: 'Proizvodi',
          fields: [
            {
              name: 'defaultCare',
              label: 'Opšte uputstvo za održavanje',
              type: 'textarea',
            },
            {
              name: 'shippingInfo',
              label: 'Tekst "Dostava i zamena" na stranici proizvoda',
              type: 'textarea',
            },
            {
              name: 'lowStockThreshold',
              label: 'Prag za nisku zalihu (kom)',
              type: 'number',
              defaultValue: 5,
            },
          ],
        },
      ],
    },
  ],
  hooks: { afterChange: [afterChangeRevalidate('global:shop-settings')] },
}

/**
 * Popup sa popustom u 3 koraka: (1) slika i poziv, (2) ime, prezime i e-mail, (3) kod za popust.
 * Sve što se vidi u popupu uređuje se ovde; kod mora da postoji i u Prodaja -> Popusti.
 */
export const NewsletterPopup: GlobalConfig = {
  slug: 'newsletter-popup',
  label: 'Popup sa popustom',
  admin: {
    group: 'Sajt',
    description:
      'Popup u 3 koraka koji se pojavi posetiocima: poziv sa slikom, upis imena i e-mail adrese, pa kod za popust.',
  },
  access: { read: anyone, update: staffOnly },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Opšte',
          fields: [
            {
              name: 'enabled',
              label: 'Prikaži popup',
              type: 'checkbox',
              defaultValue: true,
              admin: { description: 'Isključite da se popup uopšte ne prikazuje.' },
            },
            {
              name: 'image',
              label: 'Slika',
              type: 'upload',
              relationTo: 'media',
              admin: { description: 'Prikazuje se levo (na telefonu iznad teksta).' },
            },
            panelColorField('panelColor', 'Cambio plava'),
            {
              type: 'row',
              fields: [
                {
                  name: 'delaySeconds',
                  label: 'Pojavljuje se posle (sekundi)',
                  type: 'number',
                  min: 0,
                  max: 120,
                  defaultValue: 8,
                  admin: { width: '50%' },
                },
                {
                  name: 'repeatAfterDays',
                  label: 'Ponovo prikaži posle (dana)',
                  type: 'number',
                  min: 1,
                  max: 365,
                  defaultValue: 7,
                  admin: {
                    width: '50%',
                    description:
                      'Ko zatvori popup, ne vidi ga toliko dana. Ko dobije kod, ne vidi ga više.',
                  },
                },
              ],
            },
            {
              name: 'tabLabel',
              label: 'Tekst malog prozorčića',
              type: 'text',
              defaultValue: 'Ostvari 10% popusta',
              admin: {
                description:
                  'Ko zatvori popup, u donjem levom uglu ostaje mali prozorčić sa ovim tekstom; klik ga ponovo otvara.',
              },
            },
            {
              name: 'code',
              label: 'Kod za popust',
              type: 'text',
              defaultValue: 'CMB10%',
              admin: {
                description:
                  'Kod koji se prikazuje u 3. koraku. Mora da postoji u Prodaja -> Popusti, inače u korpi neće raditi.',
              },
            },
          ],
        },
        {
          label: '1. korak',
          description: 'Slika sa pozivom na prijavu.',
          fields: [
            { name: 'heading', label: 'Naslov', type: 'text', defaultValue: 'Hoćeš 10% popusta?' },
            {
              name: 'text',
              label: 'Tekst',
              type: 'textarea',
              defaultValue: 'Prijavi se na Cambio novosti i uzmi 10% popusta na prvu porudžbinu.',
            },
            {
              name: 'buttonLabel',
              label: 'Tekst dugmeta',
              type: 'text',
              defaultValue: 'Želim popust',
            },
          ],
        },
        {
          label: '2. korak',
          description: 'Forma sa imenom, prezimenom i e-mail adresom.',
          fields: [
            { name: 'formHeading', label: 'Naslov', type: 'text', defaultValue: 'Još samo malo' },
            {
              name: 'formText',
              label: 'Tekst',
              type: 'textarea',
              defaultValue: 'Upiši ime, prezime i e-mail adresu, a kod za popust dobijaš odmah.',
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'firstNameLabel',
                  label: 'Polje: ime',
                  type: 'text',
                  defaultValue: 'Ime',
                  admin: { width: '33%' },
                },
                {
                  name: 'lastNameLabel',
                  label: 'Polje: prezime',
                  type: 'text',
                  defaultValue: 'Prezime',
                  admin: { width: '33%' },
                },
                {
                  name: 'emailLabel',
                  label: 'Polje: e-mail',
                  type: 'text',
                  defaultValue: 'E-mail adresa',
                  admin: { width: '34%' },
                },
              ],
            },
            {
              name: 'submitLabel',
              label: 'Tekst dugmeta',
              type: 'text',
              defaultValue: 'Pošalji',
            },
            {
              name: 'consentText',
              label: 'Napomena ispod forme',
              type: 'textarea',
              defaultValue:
                'Prijavom pristaješ da ti šaljemo Cambio novosti i ponude. Odjaviti se možeš u bilo kom trenutku.',
            },
          ],
        },
        {
          label: '3. korak',
          description: 'Prikaz koda za popust.',
          fields: [
            {
              name: 'successHeading',
              label: 'Naslov',
              type: 'text',
              defaultValue: 'Tvoj kod za popust',
            },
            {
              name: 'successText',
              label: 'Tekst',
              type: 'textarea',
              defaultValue:
                'Unesi kod u korpi pri plaćanju i dobijaš 10% popusta na prvu porudžbinu.',
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'copyLabel',
                  label: 'Dugme: kopiraj',
                  type: 'text',
                  defaultValue: 'Kopiraj kod',
                  admin: { width: '50%' },
                },
                {
                  name: 'closeLabel',
                  label: 'Dugme: zatvori',
                  type: 'text',
                  defaultValue: 'Nastavi kupovinu',
                  admin: { width: '50%' },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  hooks: { afterChange: [afterChangeRevalidate('global:newsletter-popup')] },
}

export const globals = [Header, Footer, PromoBar, HomePage, ShopSettings, NewsletterPopup]
