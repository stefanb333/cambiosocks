import * as migration_20261016_172531_initial from './20261016_172531_initial';
import * as migration_20261016_202722_media_source_url from './20261016_202722_media_source_url';
import * as migration_20261027_075328_remove_upcoming from './20261027_075328_remove_upcoming';
import * as migration_20261027_081433_add_reviews from './20261027_081433_add_reviews';
import * as migration_20261027_123636_media_storage_fields from './20261027_123636_media_storage_fields';
import * as migration_20261028_082554_shipping_defaults from './20261028_082554_shipping_defaults';
import * as migration_20261031_120000_facebook_instead_of_tiktok from './20261031_120000_facebook_instead_of_tiktok';
import * as migration_20261128_140551_novi_izgled from './20261128_140551_novi_izgled';
import * as migration_20261128_184248_collection_banner from './20261128_184248_collection_banner';
import * as migration_20261128_190807_collection_promo from './20261128_190807_collection_promo';
import * as migration_20261129_141059_product_color_group from './20261129_141059_product_color_group';
import * as migration_20261130_205747_home_pairs from './20261130_205747_home_pairs';
import * as migration_20261201_142702_hero_colors from './20261201_142702_hero_colors';
import * as migration_20261201_193117_home_image from './20261201_193117_home_image';
import * as migration_20261202_093726_newsletter_popup from './20261202_093726_newsletter_popup';
import * as migration_20261202_100450_popup_tab_label from './20261202_100450_popup_tab_label';
import * as migration_20261205_121857_label_printed from './20261205_121857_label_printed';
import * as migration_20261206_105127_card_tag from './20261206_105127_card_tag';
import * as migration_20261214_230000_seo_sadrzaj from './20261214_230000_seo_sadrzaj';
import * as migration_20261215_091156_search_colors from './20261215_091156_search_colors';
import * as migration_20261215_100000_povrat_i_kontakt from './20261215_100000_povrat_i_kontakt';
import * as migration_20261215_104314_fiskalni_racun from './20261215_104314_fiskalni_racun';
import * as migration_20261215_120000_racun_na_mejl from './20261215_120000_racun_na_mejl';
import * as migration_20261215_130000_tezine_paketa from './20261215_130000_tezine_paketa';

export const migrations = [
  {
    up: migration_20261016_172531_initial.up,
    down: migration_20261016_172531_initial.down,
    name: '20261016_172531_initial',
  },
  {
    up: migration_20261016_202722_media_source_url.up,
    down: migration_20261016_202722_media_source_url.down,
    name: '20261016_202722_media_source_url',
  },
  {
    up: migration_20261027_075328_remove_upcoming.up,
    down: migration_20261027_075328_remove_upcoming.down,
    name: '20261027_075328_remove_upcoming',
  },
  {
    up: migration_20261027_081433_add_reviews.up,
    down: migration_20261027_081433_add_reviews.down,
    name: '20261027_081433_add_reviews',
  },
  {
    up: migration_20261027_123636_media_storage_fields.up,
    down: migration_20261027_123636_media_storage_fields.down,
    name: '20261027_123636_media_storage_fields',
  },
  {
    up: migration_20261028_082554_shipping_defaults.up,
    down: migration_20261028_082554_shipping_defaults.down,
    name: '20261028_082554_shipping_defaults',
  },
  {
    up: migration_20261031_120000_facebook_instead_of_tiktok.up,
    down: migration_20261031_120000_facebook_instead_of_tiktok.down,
    name: '20261031_120000_facebook_instead_of_tiktok',
  },
  {
    up: migration_20261128_140551_novi_izgled.up,
    down: migration_20261128_140551_novi_izgled.down,
    name: '20261128_140551_novi_izgled',
  },
  {
    up: migration_20261128_184248_collection_banner.up,
    down: migration_20261128_184248_collection_banner.down,
    name: '20261128_184248_collection_banner',
  },
  {
    up: migration_20261128_190807_collection_promo.up,
    down: migration_20261128_190807_collection_promo.down,
    name: '20261128_190807_collection_promo',
  },
  {
    up: migration_20261129_141059_product_color_group.up,
    down: migration_20261129_141059_product_color_group.down,
    name: '20261129_141059_product_color_group',
  },
  {
    up: migration_20261130_205747_home_pairs.up,
    down: migration_20261130_205747_home_pairs.down,
    name: '20261130_205747_home_pairs',
  },
  {
    up: migration_20261201_142702_hero_colors.up,
    down: migration_20261201_142702_hero_colors.down,
    name: '20261201_142702_hero_colors',
  },
  {
    up: migration_20261201_193117_home_image.up,
    down: migration_20261201_193117_home_image.down,
    name: '20261201_193117_home_image',
  },
  {
    up: migration_20261202_093726_newsletter_popup.up,
    down: migration_20261202_093726_newsletter_popup.down,
    name: '20261202_093726_newsletter_popup',
  },
  {
    up: migration_20261202_100450_popup_tab_label.up,
    down: migration_20261202_100450_popup_tab_label.down,
    name: '20261202_100450_popup_tab_label',
  },
  {
    up: migration_20261205_121857_label_printed.up,
    down: migration_20261205_121857_label_printed.down,
    name: '20261205_121857_label_printed',
  },
  {
    up: migration_20261206_105127_card_tag.up,
    down: migration_20261206_105127_card_tag.down,
    name: '20261206_105127_card_tag',
  },
  {
    up: migration_20261214_230000_seo_sadrzaj.up,
    down: migration_20261214_230000_seo_sadrzaj.down,
    name: '20261214_230000_seo_sadrzaj',
  },
  {
    up: migration_20261215_091156_search_colors.up,
    down: migration_20261215_091156_search_colors.down,
    name: '20261215_091156_search_colors',
  },
  {
    up: migration_20261215_100000_povrat_i_kontakt.up,
    down: migration_20261215_100000_povrat_i_kontakt.down,
    name: '20261215_100000_povrat_i_kontakt',
  },
  {
    up: migration_20261215_104314_fiskalni_racun.up,
    down: migration_20261215_104314_fiskalni_racun.down,
    name: '20261215_104314_fiskalni_racun',
  },
  {
    up: migration_20261215_120000_racun_na_mejl.up,
    down: migration_20261215_120000_racun_na_mejl.down,
    name: '20261215_120000_racun_na_mejl',
  },
  {
    up: migration_20261215_130000_tezine_paketa.up,
    down: migration_20261215_130000_tezine_paketa.down,
    name: '20261215_130000_tezine_paketa',
  },
];
