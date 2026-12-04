import { supabase } from "@/integrations/supabase/client";

export const KABYLE_CONTENT = [
  {
    id: 'm-uq-907jor35z6se',
    title: 'SHREK 1',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/69199338_af.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/1JH7dOzUh7zvqQFQIpH9AFH8cn4fGU5L9/preview'
  },
  {
    id: 'm-uq-aoxz0qpfb7q3',
    title: 'SHREK 2',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/images.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/10U71A9U77ie5ntmeJ-qpTyT_cqNYC1na/preview'
  },
  {
    id: 'm-uq-45cizb3g988j',
    title: 'QEZBOUL 1',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/qezboul.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/10YsnKT740a4un3l7sI1xTSHxej0aDO5L/preview'
  },
  {
    id: 'm-uq-cz2hwbawnuwe',
    title: 'LI MUCUCU 2',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/96d8323186702e3b8a51fed19adb7a6d.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/11PMmYbOwJdpZLYoMd4gi4WzvC-56mL8_/preview'
  },
  {
    id: 'm-uq-0jc0s8bdovy8',
    title: 'LI MUCUCU 3',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/download.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/12PVvtMqYnj9ClakPcVHNtTnoGC-r6FSc/preview'
  },
  {
    id: 'm-uq-wr2rr1s0488m',
    title: '3CHOUCHA',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/20186089.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/14vOckU9B3fT2KbZdSGq69OxAd_ioE0da/preview'
  },
  {
    id: 'm-uq-k0e4kayth43b',
    title: 'QIQI VU LEMRAQI',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/51eJoWwodML._AC_UF1000,1000_QL80_.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/12mNbkqj5bBmjNCuv0NBAj0_KX0Ot1Q0v/preview'
  },
  {
    id: 'm-iferfucen',
    title: 'Iferfucen',
    description: 'Asaru n uḍsa i d-yettwanefk ɣef yimeṭṭawen n leqbayel.',
    thumbnail: 'https://github.com/amazighkab/cinema-kabyle/blob/master/img/iferfucen.jpg?raw=true',
    category: 'Uḍsa • Akalas',
    year: '2013',
    rating: 4.3,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/1OrJYhJmsQuXys8Az8_dIZdoWrZm45gxW/preview'
  },
  {
    id: 'm-at-dawuzru',
    title: 'At Dawuzru',
    description: 'D afilm n tmaziɣt i d-yettmeslayen ɣef tudert d imeṭṭawen n leqbayel.',
    thumbnail: 'https://github.com/amazighkab/cinema-kabyle/blob/master/img/atdawuzru.jpg?raw=true',
    category: 'Amazruy • Tasawant',
    year: '2015',
    rating: 4.6,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/1C3cjgIbRZ0FYz2F7W-JEWtQY09DwmLXw/preview'
  },
  {
    id: 'm-hmimi-lyes',
    title: 'Ḥmimi d Lyes',
    description: 'Ḥmimi d Lyes, d asaru n unecreḥ, yettales-d yiwet n tmacahut yellan deg zman anda llan idinuẓuṛen !',
    thumbnail: 'https://abdessah15.github.io/Asekles/hmimi.jpg',
    category: 'Uskan • Tasawant',
    year: '2025',
    rating: 5.0,
    isDubbed: true,
    videoUrl: 'https://odysee.com/$/embed/@asekles:d/Hmimi-d-lyes:e'
  },
  {
    id: 'm-amechah-new',
    title: 'Amechah',
    description: 'D asaru n uḍsa n teqbaylit yettmeslayen ɣef yiwen n umechaḥ i iḥemmlen idrimen aṭas.',
    thumbnail: 'https://i.ytimg.com/vi/xJTRs4u-FgU/hq720.jpg',
    category: 'Uḍsa • Akalas',
    year: '2010',
    rating: 4.8,
    isDubbed: false,
    videoUrl: 'https://www.youtube.com/watch?v=xJTRs4u-FgU'
  },
  {
    id: 'm-ikerri-izimer',
    title: 'Ikerri izimer',
    description: 'Asaru n uḍsa d unecreḥ i dderyet (Yettwasuḍ s teqbaylit).',
    thumbnail: 'https://abdessah15.github.io/Asekles/ikerri.jpg',
    category: 'Uḍsa • Uskan',
    year: '2024',
    rating: 4.8,
    isDubbed: true,
    videoUrl: 'https://odysee.com/$/embed/@asekles:d/Ixerri-izimer:1'
  },
  {
    id: 'm-bebelilly',
    title: 'Bebe Lili',
    description: 'Afilm n uḍsa i d-yessefkayen tasekla n teqbaylit.',
    thumbnail: 'https://th.bing.com/th/id/OIP.54aLHygZ_XsYmkiRRv2c7gAAAA?w=115&h=180&c=7&r=0&o=7&pid=1.7&rm=3',
    category: 'Uḍsa • Akalas',
    year: '2012',
    rating: 4.4,
    isDubbed: false,
    videoUrl: 'https://vk.com/video_ext.php?oid=267205663&id=169821305&hash=ae3eb8506578e6cb&hd=3'
  },
  {
    id: 'm-iqjanimcac',
    title: 'Iqjan Imcac',
    description: 'Afilm n teqbaylit i d-yettawin ɣef tmetti d taddart.',
    thumbnail: 'https://github.com/amazighkab/cinema-kabyle/blob/master/img/iqjanimcac.jpg?raw=true',
    category: 'Imetti • Tasawant',
    year: '2014',
    rating: 4.3,
    isDubbed: false,
    videoUrl: 'https://vk.com/video_ext.php?oid=267205663&id=169798608&hash=688c354f4d01f753&hd=1'
  },
  {
    id: 'm-vriroch',
    title: 'Vriroch',
    description: 'Tamacahut n tmeṭṭut d tettebwiḍ n wussan n leqbayel.',
    thumbnail: 'https://github.com/amazighkab/cinema-kabyle/blob/master/img/vriroch.jpg?raw=true',
    category: 'Amazruy • Tasawant',
    year: '2011',
    rating: 4.2,
    isDubbed: false,
    videoUrl: 'https://vk.com/video_ext.php?oid=267205663&id=169797301&hash=7cf1f92039f951fc&hd=1'
  },
  {
    id: 'm-alidwali',
    title: 'Ali d Wali',
    description: 'Afilm n uḍsa d tamedyazt n teqbaylit.',
    thumbnail: 'https://github.com/amazighkab/cinema-kabyle/blob/master/img/alidwali.jpg?raw=true',
    category: 'Uḍsa • Akalas',
    year: '2009',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://luluvid.com/ftbi9zs1g70i'
  },
  {
    id: 'm-skarfez',
    title: 'Skarfez',
    description: 'Afilm n tmaziɣt i d-yettmeslayen ɣef tazmert d tefsut n teqbaylit.',
    thumbnail: 'https://github.com/amazighkab/cinema-kabyle/blob/master/img/skarfez.jpg?raw=true',
    category: 'Amazruy • Tasawant',
    year: '2016',
    rating: 4.4,
    isDubbed: false,
    videoUrl: 'https://vk.com/video_ext.php?oid=267205663&id=169786324&hash=804f4a5c7470ea93&hd=1'
  },
  {
    id: 'm-mqidech',
    title: 'Mqidech',
    description: 'Afilm n uḍsa i d-yesskanen tura n teqbaylit.',
    thumbnail: 'https://github.com/amazighkab/cinema-kabyle/blob/master/img/mqidech.jpg?raw=true',
    category: 'Uḍsa • Akalas',
    year: '2008',
    rating: 4.2,
    isDubbed: false,
    videoUrl: 'https://vk.com/video_ext.php?oid=267205663&id=169785631&hash=7657c6a4d329bba1&hd=1'
  },
  {
    id: 'm-uq-7fiyh3verof3',
    title: 'PUCCI 1',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/p1.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/1IKw50lpRk1fBEK_WwuNb8RM7fzvBuMN7/preview'
  },
  {
    id: 'm-uq-eg8hie3ioj54',
    title: 'PUCCI 3',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/19099924.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/1IRTVOEbg8bbAd7Il9annRVV8nAFTL4D3/preview'
  },
  {
    id: 'm-pucci-2',
    title: 'PUCCI 2',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjPPMT84TfOLBEMLhYzgoe9d_QmNCbLaUoY07Xeobr3BJpYxzreDKkPhWXl0BHmbDUFM0K1BnBX_2dKp6lBOGRDA5ahQre2XWftUTzgfFhWsGbWnCfAFE0XI_KMJhpLd-j3iPQvy6GXbesyF_Fhzb4LVLufC41T5wx8wpPaan01kug5omLwnqgVTGTNalmB/s320/1000165054.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/1LspF-P1lzf2zrOFJBeUm_wk45LZixZLZ/preview'
  },
  {
    id: 'm-pucci-4',
    title: 'PUCCI 4',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgIcoFYrnv9jXEyNVlGqjdCwEsjcnF45W6_NJ-J4zjhw5RAVTDw6_lZh2x_k6w8Tf0zkIXRk3GpFJqP-uuK3FTDlAEIxDYSJAyRHUXn-fW4S0pxjaMLq5EcvQEoIszFYnSO9FOKdLeBcV-zCs4R4dxmlbQ2lTag1A4m_tvNMH2JSvaH7Me6ygtxf0-sjTbm/s320/1000152405.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/15dQ0YPyBWqISkTQYZhcGQGyT9GB5EjMi/preview'
  },
  {
    id: 'm-qezbul-2',
    title: 'Qezbul 2',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/qezboul.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/16FcfrSBtlfaHSSOGxnzaBYeBwZypnR0_/preview'
  },
  {
    id: 'm-rubiccu',
    title: 'Rubiccu',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://kabyletv.alwaysdata.net/image/51eJoWwodML._AC_UF1000,1000_QL80_.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/17ys3g2svR20cXNOrczSxpvsbMLhE8aZu/preview'
  },
  {
    id: 'm-kipus',
    title: 'Kipus',
    description: 'Afilm n teqbaylit.',
    thumbnail: 'https://amazigh-tv.site/images/kypous.jpg',
    category: 'Afilm',
    year: '—',
    rating: 4.5,
    isDubbed: false,
    videoUrl: 'https://drive.google.com/file/d/16eCNjjpRivz_WVvJwxgaY0rXlL0EIhuw/preview'
  }
];

/* ──────────────────────────────────────────────────────────
   Films Kabyles — source dynamique (Supabase)
   Table: kabyle_films  •  repli : contenu statique ci-dessus
   ────────────────────────────────────────────────────────── */

export interface KabyleFilm {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  videoUrl: string;
  category: string;
  year: string;
  rating: number;
  isDubbed: boolean;
}

const KABYLE_TABLE = "kabyle_films";

/** Contenu kabyle d'origine (utilisé comme repli + import initial). */
export const KABYLE_STATIC: KabyleFilm[] = (KABYLE_CONTENT as any[]).map((f) => ({
  id: String(f.id),
  title: f.title || "",
  description: f.description || "",
  thumbnail: f.thumbnail || "",
  videoUrl: f.videoUrl || "",
  category: f.category || "",
  year: f.year || "",
  rating: Number(f.rating ?? 0),
  isDubbed: !!f.isDubbed,
}));

const normalizeKabyle = (row: any): KabyleFilm => ({
  id: String(row.id),
  title: row.title || "",
  description: row.description || "",
  thumbnail: row.thumbnail || "",
  videoUrl: row.video_url ?? row.videoUrl ?? "",
  category: row.category || "",
  year: row.year || "",
  rating: Number(row.rating ?? 0),
  isDubbed: !!(row.is_dubbed ?? row.isDubbed),
});

let kabyleCache: KabyleFilm[] = KABYLE_STATIC;
let kabyleLoaded = false;
let kabylePromise: Promise<KabyleFilm[]> | null = null;

export const getKabyleFilms = (): KabyleFilm[] => kabyleCache;

export const getKabyleFilm = (id?: string | number | null): KabyleFilm | undefined =>
  id == null ? undefined : kabyleCache.find((f) => f.id === String(id));

/** Charge les films kabyles depuis Supabase (repli silencieux sur le statique). */
export const ensureKabyleFilms = async (force = false): Promise<KabyleFilm[]> => {
  if (kabyleLoaded && !force) return kabyleCache;
  if (kabylePromise && !force) return kabylePromise;
  kabylePromise = (async () => {
    try {
      const { data, error } = await (supabase as any)
        .from(KABYLE_TABLE)
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (!error) {
        // Table vide → on conserve le contenu statique (le section reste visible).
        if (data && data.length > 0) {
          kabyleCache = data.map(normalizeKabyle);
        }
        kabyleLoaded = true;
      }
    } catch {
      /* table indisponible → contenu statique conservé */
    } finally {
      kabylePromise = null;
    }
    return kabyleCache;
  })();
  return kabylePromise;
};

/** Force le prochain ensure à recharger (après un ajout/modif/suppression). */
export const invalidateKabyleFilms = () => {
  kabyleLoaded = false;
  kabylePromise = null;
};

export const MOCK_SERIES: MediaItem[] = [
  {
    id: 's-imuhuchen',
    title: 'IMUḤUCEN',
    description: 'Reda, Ɛisa, Ɛliluc, Ḥmimuc d imuḥucen, d iɛlaḍ. Yal tikkelt ara binen sewjaden taxnanast iwakken ad rewlen seg lḥebs.',
    thumbnail: 'https://abdessah15.github.io/Asekles/imuhuchen.jpg',
    category: 'Uḍsa • Uskan n warrac',
    year: '2025',
    rating: 4.9,
    isDubbed: true,
    episodes: [
      { id: 1, title: 'Tasedmirt 01: Yewhec lfil yernad gma-s', videoUrl: 'https://odysee.com/$/embed/@asekles:d/EP1--Yewhec-lfil-yernad-gma-s:6' },
      { id: 2, title: 'Tasedmirt 02: Tamuffirt', videoUrl: 'https://odysee.com/$/embed/@asekles:d/EP2--Tamuffirt:d' },
      { id: 3, title: 'Tasedmirt 03: Ilat anect ilat', videoUrl: 'https://odysee.com/$/embed/@asekles:d/EP3--Ilat-anect-ilat:a' },
      { id: 4, title: 'Tasedmirt 04: Nuli s aggur', videoUrl: 'https://odysee.com/$/embed/@asekles:d/EP4--Nuli-s-aggur:3' },
      { id: 5, title: 'Tasedmirt 05: Timesrifegt', videoUrl: 'https://odysee.com/$/embed/@asekles:d/EP5--Timesrifegt:7' },
      { id: 6, title: 'Tasedmirt 06: Taxnanast n wekbal', videoUrl: 'https://odysee.com/$/embed/@asekles:d/EP6--Taxnanast-n-wekbal:0' },
      { id: 7, title: 'Tasedmirt 07: Belqasem n 3li ca3ban', videoUrl: 'https://odysee.com/$/embed/@kabdessah:f/EP7--Belqasem-n-3li-ca3ban-(-lmahfud-):9' },
      { id: 8, title: 'Tasedmirt 08: Nura', videoUrl: 'https://odysee.com/$/embed/@kabdessah:f/EP8--Nura:9' }
    ]
  },
  {
    id: 's-da-meziane',
    title: 'Da Meziane',
    description: 'Imuzrar n ddarama d uḍsa i d-yettmeslayen ɣef tudert n yal ass deg taddart.',
    thumbnail: 'https://tse4.mm.bing.net/th/id/OIP.Xt37oNcdPKUiXAVRc0mhRAAAAA?cb=ucfimg2&ucfimg=1&rs=1&pid=ImgDetMain&o=7&rm=3',
    category: 'Uḍsa • Imetti',
    year: '2011',
    rating: 4.9,
    isDubbed: false,
    episodes: [
      { id: 1, title: 'Tasedmirt 01', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkn6hz' },
      { id: 2, title: 'Tasedmirt 02', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkn6i4' },
      { id: 3, title: 'Tasedmirt 03', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkn6i5' },
      { id: 4, title: 'Tasedmirt 04', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkn6i8' },
      { id: 5, title: 'Tasedmirt 05', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkn6ir' },
      { id: 6, title: 'Tasedmirt 06', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkneox' },
      { id: 7, title: 'Tasedmirt 07', videoUrl: 'https://geo.dailymotion.com/player.html?video=xknep2' },
      { id: 8, title: 'Tasedmirt 08', videoUrl: 'https://geo.dailymotion.com/player.html?video=xknep8' },
      { id: 9, title: 'Tasedmirt 09', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkng2z' },
      { id: 10, title: 'Tasedmirt 10', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkng31' },
      { id: 11, title: 'Tasedmirt 11', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkng37' },
      { id: 12, title: 'Tasedmirt 12', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkng3b' },
      { id: 13, title: 'Tasedmirt 13', videoUrl: 'https://geo.dailymotion.com/player.html?video=xkng3g' },
      { id: 14, title: 'Tasedmirt 14', videoUrl: 'https://geo.dailymotion.com/player.html?video=xknjwc' },
      { id: 15, title: 'Tasedmirt 15', videoUrl: 'https://geo.dailymotion.com/player.html?video=xknjwe' },
      { id: 16, title: 'Tasedmirt 16', videoUrl: 'https://geo.dailymotion.com/player.html?video=xknjwh' }
    ]
  },
  {
    id: 's-wa3li-tzizwit',
    title: 'Waɛli ak tzizwit',
    description: 'Yiwen n wegaz isemis Waɛli yettnadi ɣef uxeddim, Ddant-d tmucuha n tmeḥqranit mi yettɛerriḍ ad iḥareb ɣef wexxam.',
    thumbnail: 'https://abdessah15.github.io/Asekles/Sans%20titre4.jpg',
    category: 'Uḍsa • Tazwuɣa',
    year: '2023',
    rating: 4.8,
    isDubbed: true,
    episodes: [
      { id: 1, title: 'Tasedmirt 01', videoUrl: 'https://odysee.com/$/embed/@asekles:d/wa3li-ak-tzizwit-EP-(1):f' },
      { id: 2, title: 'Tasedmirt 02', videoUrl: 'https://odysee.com/$/embed/@asekles:d/wa3li-ak-tzizwit-EP-(2):2' },
      { id: 3, title: 'Tasedmirt 03', videoUrl: 'https://odysee.com/$/embed/@asekles:d/wa3li-ak-tzizwit-EP-(3):e' },
      { id: 4, title: 'Tasedmirt 04', videoUrl: 'https://odysee.com/$/embed/@asekles:d/wa3li-ak-tzizwit-EP-(4):c' },
      { id: 5, title: 'Tasedmirt 05', videoUrl: 'https://odysee.com/$/embed/@asekles:d/wa3li-ak-tzizwit-EP-(5):2' },
      { id: 6, title: 'Tasedmirt 06', videoUrl: 'https://odysee.com/$/embed/@asekles:d/wa3li-ak-tzizwit-EP-(6):6' },
      { id: 7, title: 'Tasedmirt 07', videoUrl: 'https://odysee.com/$/embed/@asekles:d/wa3li-ak-tzizwit-EP-(7):b' },
      { id: 9, title: 'Tasedmirt 09', videoUrl: 'https://odysee.com/$/embed/@asekles:d/wa3li-ak-tzizwit-EP-(9):e' }
    ]
  },
  {
    id: 's-tom-jerry-ny',
    title: 'Tom et Jerry deg New York',
    description: 'Tom d Jerry ttuɣalen ɣer New York anda i d-ttfadden tmezruy-nsen s uḍsa.',
    thumbnail: 'https://abdessah15.github.io/Asekles/Sans%20titre11.jpg',
    category: 'Uḍsa • Uskan n warrac',
    year: '2024',
    rating: 4.8,
    isDubbed: true,
    episodes: [
      { id: 1, title: 'Tasedmirt 01', videoUrl: 'https://odysee.com/$/embed/@asekles:d/ep1:9c' },
      { id: 2, title: 'Tasedmirt 02', videoUrl: 'https://odysee.com/$/embed/@asekles:d/ep2:12a' },
      { id: 3, title: 'Tasedmirt 03', videoUrl: 'https://odysee.com/$/embed/@asekles:d/ep3:e39' },
      { id: 4, title: 'Tasedmirt 04', videoUrl: 'https://odysee.com/$/embed/@asekles:d/ep4:a5' },
      { id: 5, title: 'Tasedmirt 05', videoUrl: 'https://odysee.com/$/embed/@asekles:d/ep5:643' },
      { id: 6, title: 'Tasedmirt 06', videoUrl: 'https://odysee.com/$/embed/@asekles:d/ep6:a5' },
      { id: 7, title: 'Tasedmirt 07', videoUrl: 'https://odysee.com/$/embed/@asekles:d/ep7:16' },
      { id: 8, title: 'Tasedmirt 08', videoUrl: 'https://odysee.com/$/embed/@asekles:d/ep8:8968' },
      { id: 9, title: 'Tasedmirt 09', videoUrl: 'https://odysee.com/$/embed/@asekles:d/ep-9:85' }
    ]
  },
  {
    id: 's-maca-micka',
    title: 'Maca ak d Micka',
    description: 'Yiwet n teqrurt isemman Maca yettidiren ak d wersel iwumi semman Micka, syin taqsit n twuɣa glant-d s unecraḥ.',
    thumbnail: 'https://abdessah15.github.io/Asekles/Sans%20titre6.jpg',
    category: 'Uḍsa • Uskan n warrac',
    year: '2024',
    rating: 4.9,
    isDubbed: true,
    episodes: [
      { id: 1, title: 'Tasedmirt 01', videoUrl: 'https://odysee.com/$/embed/@asekles:d/maca-ak-d-micka-EP-(1):a' },
      { id: 2, title: 'Tasedmirt 02', videoUrl: 'https://odysee.com/$/embed/@asekles:d/maca-ak-d-micka-EP-(2):9' },
      { id: 3, title: 'Tasedmirt 03', videoUrl: 'https://odysee.com/$/embed/@asekles:d/maca-ak-d-micka-EP-(3):5' },
      { id: 4, title: 'Tasedmirt 04', videoUrl: 'https://odysee.com/$/embed/@asekles:d/maca-ak-d-micka-EP-(4):e' },
      { id: 5, title: 'Tasedmirt 05', videoUrl: 'https://odysee.com/$/embed/@asekles:d/maca-ak-d-micka-EP-(5):f' }
    ]
  }
];

/* ──────────────────────────────────────────────────────────
   Séries Kabyles — source dynamique (Supabase)
   Table: kabyle_series  •  repli : contenu statique ci-dessus
   ────────────────────────────────────────────────────────── */

export interface KabyleEpisode {
  id: number;
  title: string;
  videoUrl: string;
}

export interface KabyleSeries {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  category: string;
  year: string;
  rating: number;
  isDubbed: boolean;
  episodes: KabyleEpisode[];
}

const KABYLE_SERIES_TABLE = "kabyle_series";

const normalizeEpisodes = (raw: any): KabyleEpisode[] => {
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      list = [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((e: any, i: number) => ({
      id: Number(e?.id ?? i + 1),
      title: e?.title || `Tasedmirt ${String(i + 1).padStart(2, "0")}`,
      videoUrl: e?.videoUrl ?? e?.video_url ?? "",
    }))
    .filter((e) => e.videoUrl);
};

/** Contenu séries d'origine (repli + import initial). */
export const KABYLE_SERIES_STATIC: KabyleSeries[] = (MOCK_SERIES as any[]).map((s) => ({
  id: String(s.id),
  title: s.title || "",
  description: s.description || "",
  thumbnail: s.thumbnail || "",
  category: s.category || "",
  year: s.year || "",
  rating: Number(s.rating ?? 0),
  isDubbed: !!s.isDubbed,
  episodes: normalizeEpisodes(s.episodes),
}));

const normalizeKabyleSeries = (row: any): KabyleSeries => ({
  id: String(row.id),
  title: row.title || "",
  description: row.description || "",
  thumbnail: row.thumbnail || "",
  category: row.category || "",
  year: row.year || "",
  rating: Number(row.rating ?? 0),
  isDubbed: !!(row.is_dubbed ?? row.isDubbed),
  episodes: normalizeEpisodes(row.episodes),
});

let kabyleSeriesCache: KabyleSeries[] = KABYLE_SERIES_STATIC;
let kabyleSeriesLoaded = false;
let kabyleSeriesPromise: Promise<KabyleSeries[]> | null = null;

export const getKabyleSeries = (): KabyleSeries[] => kabyleSeriesCache;

export const getKabyleSerie = (id?: string | number | null): KabyleSeries | undefined =>
  id == null ? undefined : kabyleSeriesCache.find((s) => s.id === String(id));

/** Recherche un film OU une série kabyle par son identifiant. */
export const getKabyleEntry = (id?: string | number | null) =>
  getKabyleFilm(id) || getKabyleSerie(id);

/** Charge les séries kabyles depuis Supabase (repli silencieux sur le statique). */
export const ensureKabyleSeries = async (force = false): Promise<KabyleSeries[]> => {
  if (kabyleSeriesLoaded && !force) return kabyleSeriesCache;
  if (kabyleSeriesPromise && !force) return kabyleSeriesPromise;
  kabyleSeriesPromise = (async () => {
    try {
      const { data, error } = await (supabase as any)
        .from(KABYLE_SERIES_TABLE)
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (!error) {
        // Table vide → on conserve le contenu statique (la section reste visible).
        if (data && data.length > 0) {
          kabyleSeriesCache = data.map(normalizeKabyleSeries);
        }
        kabyleSeriesLoaded = true;
      }
    } catch {
      /* table indisponible → contenu statique conservé */
    } finally {
      kabyleSeriesPromise = null;
    }
    return kabyleSeriesCache;
  })();
  return kabyleSeriesPromise;
};

/** Force le prochain ensure à recharger (après un ajout/modif/suppression). */
export const invalidateKabyleSeries = () => {
  kabyleSeriesLoaded = false;
  kabyleSeriesPromise = null;
};

export const MOCK_BOOKS: BookItem[] = [
  {
    id: 'b-dict-kab-fr',
    title: 'Dictionnaire Kabyle Français',
    author: 'Archive.org',
    description: 'Amawal n teqbaylit d tefransist. Tzemreḍ ad t-ɣreḍ srid deg BNKvu.',
    thumbnail: 'https://archive.org/services/img/dictionnaire-kabyle-francais',
    category: 'Amawal',
    year: '—',
    rating: 5.0,
    pages: 0,
    embedUrl: 'https://archive.org/embed/dictionnaire-kabyle-francais',
    externalUrl: 'https://archive.org/details/dictionnaire-kabyle-francais'
  },
  {
    id: 'b-le-fils-du-pauvre',
    title: 'Le fils du pauvre ; Roman',
    author: 'Mouloud Feraoun',
    description: 'Ungal (Roman) n Mouloud Feraoun: “Le fils du pauvre”. Tzemreḍ ad t-ɣreḍ srid deg BNKvu.',
    thumbnail: 'https://archive.org/services/img/mouloud-feraoun-le-fils-du-pauvre',
    category: 'Tsekla • Ungal',
    year: '—',
    rating: 5.0,
    pages: 0,
    embedUrl: 'https://archive.org/embed/lefilsdupauvrero0000fera',
    externalUrl: 'https://archive.org/details/lefilsdupauvrero0000fera'
  },
  {
    id: 'b-la-colline-oubliee',
    title: 'La Colline Oubliée',
    author: 'Mouloud Mammeri (1952)',
    description: 'Ungal n Mouloud Mammeri (1952): “La Colline Oubliée”. Tzemreḍ ad t-ɣreḍ srid deg BNKvu.',
    thumbnail: 'https://archive.org/services/img/la-colline-oubliee-mouloud-mammeri-1952',
    category: 'Tsekla • Ungal',
    year: '1952',
    rating: 5.0,
    pages: 0,
    embedUrl: 'https://archive.org/embed/la-colline-oubliee-mouloud-mammeri-1952',
    externalUrl: 'https://archive.org/details/la-colline-oubliee-mouloud-mammeri-1952'
  }
];

export const MOCK_ISEFRA: IsefraItem[] = [
  {
    id: 'i1',
    title: 'Abrid n Tidet',
    author: 'Si Muhand U Mhand',
    content: `Abrid n tidet d azewwar
Wigad i d-yeṭṭfen deg-s ur nheddar
Lukan d netta i d ṣṣwab
Tili nufa-d lberr deg imsar`,
    meaning: 'The path of truth is heavy. Those who hold it do not speak in vain.'
  }
];

export const searchCustomContent = (query: string): any[] => {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  
  // If search is for "kabyle" (or any variations), return ALL Kabyle content
  if (q.includes('kab')) {
    const allMovies = kabyleCache.map(item => ({
      ...item,
      poster_path: item.thumbnail,
      media_type: "movie"
    }));
    const allSeries = kabyleSeriesCache.map(item => ({
      ...item,
      poster_path: item.thumbnail,
      media_type: "tv"
    }));
    return [...allMovies, ...allSeries];
  }
  
  const movies = kabyleCache.filter(item => 
    item.title.toLowerCase().includes(q) || 
    (item.description && item.description.toLowerCase().includes(q)) ||
    (item.category && item.category.toLowerCase().includes(q))
  ).map(item => ({
    ...item,
    poster_path: item.thumbnail,
    media_type: "movie"
  }));
  
  const series = kabyleSeriesCache.filter(item => 
    item.title.toLowerCase().includes(q) || 
    (item.description && item.description.toLowerCase().includes(q)) ||
    (item.category && item.category.toLowerCase().includes(q))
  ).map(item => ({
    ...item,
    poster_path: item.thumbnail,
    media_type: "tv"
  }));
  
  return [...movies, ...series];
};

export const CUSTOM_CONTENT = KABYLE_CONTENT;
