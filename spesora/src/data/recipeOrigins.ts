import type { CuisineFamily } from '../core/domain/types';

/**
 * Origine delle ricette «internazionali» del catalogo, per la scelta delle cucine nel questionario.
 * Classificazione editoriale per piatto (da rivedere insieme al catalogo): sono elencati solo i piatti con un'origine
 * chiara; gli altri (bowl, porridge, piatti fusion o di origine incerta) restano «internazionale».
 * Le ricette italiane del catalogo sono tutte «italiana» (vedi `cuisineFamilyOf`). Nessuna ricetta tedesca, per ora.
 */
export const RECIPE_ORIGINS: Record<string, Exclude<CuisineFamily, 'italiana' | 'internazionale'>> = {
  // francese
  zuppa_cipolle_gratinata: 'francese',
  gratin_patate_porri: 'francese',
  ratatouille_in_pentola: 'francese',
  quiche_lorraine: 'francese',
  insalata_nizzarda: 'francese',
  crepes_marmellata: 'francese',
  // spagnola
  paella_pollo_verdure: 'spagnola',
  gazpacho: 'spagnola',
  // messicana (e tex-mex)
  chili_fagioli_neri: 'messicana',
  tacos_lenticchie: 'messicana',
  fajitas_pollo_peperoni: 'messicana',
  chili_con_carne: 'messicana',
  quesadilla_borlotti_mais_mozzarella: 'messicana',
  chips_tortilla_pomodorini: 'messicana',
  wrap_tortilla_fagioli_neri_avocado: 'messicana',
  // asiatica (Asia orientale e subcontinente indiano)
  riso_saltato_uova_verdure: 'asiatica',
  dal_lenticchie_rosse: 'asiatica',
  tofu_saltato_verdure: 'asiatica',
  noodles_riso_verdure_edamame: 'asiatica',
  tacchino_curry_cocco: 'asiatica',
  tonno_sesamo_zucchine: 'asiatica',
  tofu_croccante_broccoli: 'asiatica',
  bowl_edamame_riso: 'asiatica',
  noodles_tempeh_peperoni: 'asiatica',
  curry_ceci_cocco: 'asiatica',
  riso_basmati_curry_verdure: 'asiatica',
  pollo_sesamo_broccoli_riso: 'asiatica',
  maiale_agrodolce_ananas: 'asiatica',
  salmone_glassato_soia_miele: 'asiatica',
  curry_uova_sode_riso: 'asiatica',
  poke_vegetale_edamame_mango: 'asiatica',
  edamame_sale_lime: 'asiatica',
  // mediorientale e nordafricana
  couscous_verdure_ceci: 'mediorientale',
  hummus_bowl_tahina: 'mediorientale',
  tabbouleh_bulgur_prezzemolo: 'mediorientale',
  couscous_pollo_verdure_speziate: 'mediorientale',
  falafel_forno_salsa_yogurt: 'mediorientale',
  hummus_barbabietola_pita: 'mediorientale',
  couscous_lenticchie_carote_uvetta: 'mediorientale',
  pilaf_riso_ceci_curcuma: 'mediorientale',
  lenticchie_riso_cipolle_caramellate: 'mediorientale',
  crema_ceci_bastoncini: 'mediorientale',
  hummus_lupini_verdure: 'mediorientale',
  verdure_crude_salsa_tahina: 'mediorientale',
};
