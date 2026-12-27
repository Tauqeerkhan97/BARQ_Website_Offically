export type TehsilName =
  | 'Mansehra'
  | 'Baffa Pakhal'
  | 'Balakot'
  | 'Oghi'
  | 'Darband';

export type AreaAvailability = 'available' | 'coming_soon';
export type TehsilStatus = 'unverified' | 'verified';

export interface AreaRecord {
  id: string;
  name: string;
  tehsil: TehsilName;
  tehsilStatus: TehsilStatus;
  alternateTehsils: TehsilName[];
  aliases: string[];
  /** Encoded as "RawName|RawTehsil" so admins can cleanly split merged entries back into separate records. */
  splitOrigins: string[];
  availability: AreaAvailability;
  isCustom?: boolean;
}

export const TEHSIL_LIST: TehsilName[] = [
  'Mansehra',
  'Baffa Pakhal',
  'Balakot',
  'Oghi',
  'Darband',
];

export const RAW_TEHSIL_ENTRIES: Record<TehsilName, string[]> = {
  Mansehra: [
    'Mansehra City', 'City 1', 'City 2', 'City 3', 'City 4', 'Lari Adda', 'Township',
    'Dera Wajid Ali Khan Township', 'Ghazikot', 'Datta', 'Jallo', 'Behali', 'Potha',
    'Ogra', 'Pakhwal', 'Hamsherian', 'Timber Khola', 'Mari Muqarab Shah', 'Mari Shah Wali',
    'Maswal', 'Mera Gia', 'Pano Dheri', 'Bherkund Tarla', 'Bherkund Utla', 'Bherkund',
    'Khaki', 'Harri Maira', 'Kehnian', 'Mari Safdar Shah', 'Neelor', 'Lassan Thakral',
    'Narwan', 'Gehal', 'Kaik', 'Nanoha', 'Mor Baffa Kalan', 'Manglore', 'Peshgah',
    'Khawari', 'Jinkiari', 'Barat', 'Thali', 'Mohaian', 'Kareer', 'Shinkiari', 'Ukhrila',
    'Badadi', 'Tarangri Sabir Shah', 'Trangri Sabir Shah', 'Guli Bagh', 'Nokot',
    'Terha Bala', 'Terha Payeen', 'Sandesar', 'Chita Batta', 'Reerh', 'Mongan',
    'Hathi Mera', 'Machi Pool', 'Atter Shisha', 'Mundhiar', 'Phagla', 'Kahoter', 'Jaba',
    'Arab Khan', 'Malik Pur', 'Shanai Tarli', 'Khwajgan', 'Sikandara', 'Sherpur',
    'Bana Shaikhan', 'Murad Pur', 'Afzal Abad', 'Susal', 'Inayat Abad', 'Banda Peeran',
    'Chiti Gati', 'Ghandian', 'Lang', 'Hafeez Bhandi Utli', 'Hafeez Bhandi Tarli',
    'Sum Elahi Mong', 'Darhail', 'Timbri', 'Lassan Nawab Sahib', 'Phulra', 'Phulara',
    'Sawan Maira', 'Parhina', 'Pairan', 'Narbier', 'Banda Sydian', 'Jabri',
    'Shah Khail Ghari', 'Cherh', 'Mera Amjad Ali', 'Sanda Sar', 'Debgaran', 'Degri',
    'Dara', 'Darad', 'Jabba', 'Jabian', 'Jabri Maidan', 'Labar Kot', 'Lahu Banda',
    'Lal Darrā', 'Lalazar Colony', 'Landai', 'Lang Sharif', 'Nakka', 'Nala Jabbar',
    'Nalia', 'Nam Shera', 'Nambliān', 'Narbala', 'Nargala', 'Nara Daga', 'Narbir',
    'Nare', 'Nare Dheri', 'Phagwar Banda', 'Phal Gohar Mial', 'Phag Danna',
    'Phulan Di Sari', 'Phuldar', 'Pikhar Khui', 'Piplan', 'Plasar', 'Pochar', 'Pur Seri',
    'Purni', 'Qamri Mori', 'Rachhari', 'Rahut Khan', 'Rain Baihk', 'Raqib Bela', 'Rari',
    'Rash Sikandra', 'Ratlan', 'Ratta Depot', 'Raumli', 'Riala', 'Riazabad (Roria)',
    'Rehar', 'Riorni', 'Rirh', 'Rirh Galla', 'Rorian', 'Sachan Kalan', 'Sachpur',
    'Sadab', 'Sadiaabad', 'Safaida', 'Sahgur', 'Saidabad Tareda', 'Saiyadabad',
    'Salae Saidan', 'Samesran', 'Samian', 'Sande Sar', 'Sanjaliala', 'Thanna',
    'Thathi Kalan', 'Thathi Khurd', 'Thithar', 'Timbar', 'Treda', 'Tungli', 'Ujari',
    'Ujarian',
  ],
  'Baffa Pakhal': [
    'Baffa', 'Baffa Town', 'Baffa Lughmani', 'Baffa Dhodiari', 'Bajore Khan Khaili',
    'Titwal', 'Lehari', 'Dhodial', 'Dhodial Arghoshal', 'Dhodial Malkal', 'Shanai Bala',
    'Gerwal', 'Battal', 'Batal', 'Sacha Kalan', 'Chattar Plain', 'Devli Jabar', 'Hilkot',
    'Bhogarmang', 'Bhogarmang (Bhogarmong)', 'Icherian', 'Icherrian', 'Tanda', 'Taraknal',
    'Kund Tarla', 'Kund Utla', 'Kunda', 'Kundla', 'Dadar', 'Danna Ban', 'Danna Banda',
    'Dara Kilu', 'Dalbani', 'Jabba Gali', 'Jabbar Gali', 'Jabbar Kalsi', 'Jachha',
    'Jagon Gali', 'Jal Gali', 'Lammi', 'Lachi Mang', 'Nala Jabbar', 'Nalia', 'Nandihar',
    'Narial Ban', 'Rachhari', 'Rechari', 'Richmari', 'Ratti Gali', 'Retra', 'Sambank',
    'Sarburi', 'Sal Bandi', 'Samai', 'Timri', 'Tarla Khan', 'Tarlan Parkhapian', 'Titri',
    'Trang', 'Utla Khan', 'Utla Thatta', 'Haji Bela', 'Qaziabad', 'Rahut Khan',
    'Shoukatabad', 'Shouqatabad', 'Tarangri Sabir Shah', 'Inayatabad', 'Jinkiari',
    'Khawajgan', 'Morbaffa Khurd', 'Mundhar', 'Murad Pur', 'Pano Dheri', 'Phakhwal',
    'Rattian', 'Rehar', 'Sakandara', 'Shanai Tarli', 'Susal',
  ],
  Balakot: [
    'Balakot', 'Garhi Habibullah', 'Garlat', 'Ghanool', 'Hangrai', 'Kaghan', 'Naran',
    'Mahandri', 'Paras', 'Kiwai', 'Shogran', 'Kewai', 'Karnol', 'Mohandri',
    'Shohal Mazullah', 'Talhata', 'Satbani', 'Gulsheri', 'Hassa', 'Dogah', 'Jabri',
    'Double Mor', 'Andhera Bela', 'Kanshian', 'Makhair', 'Malkandi', 'Karkana', 'Kinari',
    'Masar Kapra', 'Khanian', 'Kaghan Valley', 'Lalazar', 'Kund Wali', 'Kundi da Maidan',
    'Kunji Wala', 'Kuthiali', 'Lari', 'Kithar', 'Kodo Baihk', 'Kore Nakka', 'Korkona',
    'Kot Bhalla', 'Kotkai Bala', 'Kotkai Payan', 'Lalchiwali Mahli', 'Lalian di Basti',
    'Lama Nakka', 'Lamba Nakka', 'Lamba Nokka', 'Sari', 'Kaghan Bazaar', 'Jared',
  ],
  Oghi: [
    'Oghi', 'Shergarh', 'Dilbori', 'Kathai', 'Karori', 'Shamdhara', 'Shungli Bandi',
    'Badi Shungli', 'Nika Pani', 'Belian', 'Sarai', 'Seri Balolian', 'Sehre da Jabba',
    'Seri Goria', 'Bandi Khan Khel', 'Bandi Pain', 'Bandi Paraow', 'Bandi Sadiq',
    'Bandi Shunkial', 'Bangla', 'Nakka', 'Sawan Maira', 'Khamian Bala', 'Chandoor',
    'Palsala', 'Karee', 'Banda', 'Khan Khel', 'Bandi',
  ],
  Darband: [
    'Darband', 'Darband Town', 'Darband Bazaar', 'Kund Bangla', 'Shahkot',
  ],
};

/**
 * Approved merge rules:
 * - Section A applied EXCEPT Jabba and Jaba stay separate.
 * - ALL pairs in Section B stay separate.
 * - ALL 19 pairs in Section C merge into 1 record marked "unverified" with alternateTehsils + splitOrigins.
 */
const ALIAS_MERGE_MAP: Record<string, string> = {
  // Section A (within-tehsil, excluding Jabba / Jaba)
  'trangri sabir shah': 'Tarangri Sabir Shah',
  'sanda sar': 'Sandesar',
  'sande sar': 'Sandesar',
  'phulara': 'Phulra',
  'narbir': 'Narbier',
  'rirh': 'Reerh',
  'batal': 'Battal',
  'bhogarmang (bhogarmong)': 'Bhogarmang',
  'icherrian': 'Icherian',
  'rechari': 'Rachhari',
  'shouqatabad': 'Shoukatabad',
  'mohandri': 'Mahandri',
  'kewai': 'Kiwai',
  'lamba nokka': 'Lamba Nakka',
  'lama nakka': 'Lamba Nakka',
  // Section C cross-tehsil spelling variants -> single canonical name
  'inayatabad': 'Inayat Abad',
  'khawajgan': 'Khwajgan',
  'mundhar': 'Mundhiar',
  'phakhwal': 'Pakhwal',
  'sakandara': 'Sikandara',
};

const AVAILABLE_NOW_SET = new Set([
  'mansehra city',
  'city 1',
  'city 2',
  'city 3',
  'city 4',
]);

export function slugifyAreaId(name: string, tehsil?: TehsilName): string {
  const base = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (tehsil) {
    const t = tehsil.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return `${base}-${t}`;
  }
  return base || 'area';
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildCanonicalAreas(): AreaRecord[] {
  const byCanonical = new Map<string, AreaRecord>();

  for (const tehsil of TEHSIL_LIST) {
    const rawList = RAW_TEHSIL_ENTRIES[tehsil];
    for (const rawName of rawList) {
      const normalizedRaw = normalizeSearchText(rawName);
      const canonicalName = ALIAS_MERGE_MAP[normalizedRaw] ?? rawName;
      const canonicalKey = normalizeSearchText(canonicalName);

      // Extra alias extraction for parenthetical Bhogarmang (Bhogarmong)
      const extraAliases: string[] = [];
      if (rawName === 'Bhogarmang (Bhogarmong)') {
        extraAliases.push('Bhogarmong');
      }

      const originToken = `${rawName}|${tehsil}`;
      const existing = byCanonical.get(canonicalKey);

      if (!existing) {
        const aliases: string[] = [];
        if (canonicalName !== rawName) aliases.push(rawName);
        for (const ex of extraAliases) {
          if (!aliases.includes(ex) && ex !== canonicalName) aliases.push(ex);
        }

        byCanonical.set(canonicalKey, {
          id: slugifyAreaId(canonicalName),
          name: canonicalName,
          tehsil,
          tehsilStatus: 'unverified',
          alternateTehsils: [],
          aliases,
          splitOrigins: [originToken],
          availability: AVAILABLE_NOW_SET.has(canonicalKey) ? 'available' : 'coming_soon',
        });
      } else {
        if (!existing.splitOrigins.includes(originToken)) {
          existing.splitOrigins.push(originToken);
        }
        if (rawName !== existing.name && !existing.aliases.includes(rawName)) {
          existing.aliases.push(rawName);
        }
        for (const ex of extraAliases) {
          if (ex !== existing.name && !existing.aliases.includes(ex)) {
            existing.aliases.push(ex);
          }
        }
        if (tehsil !== existing.tehsil && !existing.alternateTehsils.includes(tehsil)) {
          existing.alternateTehsils.push(tehsil);
        }
      }
    }
  }

  return Array.from(byCanonical.values());
}

export const BASE_AREAS: AreaRecord[] = buildCanonicalAreas();

export const AREA_COUNTS = {
  rawTotal: TEHSIL_LIST.reduce((acc, t) => acc + RAW_TEHSIL_ENTRIES[t].length, 0),
  rawByTehsil: TEHSIL_LIST.reduce<Record<TehsilName, number>>((acc, t) => {
    acc[t] = RAW_TEHSIL_ENTRIES[t].length;
    return acc;
  }, {} as Record<TehsilName, number>),
  canonicalTotal: BASE_AREAS.length,
  mergedGroupsCount: BASE_AREAS.filter((a) => a.splitOrigins.length > 1).length,
  crossTehsilOverlapsCount: BASE_AREAS.filter((a) => a.alternateTehsils.length > 0).length,
  availableNowCount: BASE_AREAS.filter((a) => a.availability === 'available').length,
};

export function searchAreas(
  areas: AreaRecord[],
  queryText: string,
  tehsilFilter?: TehsilName | 'ALL'
): AreaRecord[] {
  const q = normalizeSearchText(queryText);
  return areas.filter((area) => {
    if (tehsilFilter && tehsilFilter !== 'ALL') {
      const matchesTehsil =
        area.tehsil === tehsilFilter || area.alternateTehsils.includes(tehsilFilter);
      if (!matchesTehsil) return false;
    }
    if (!q) return true;
    if (normalizeSearchText(area.name).includes(q)) return true;
    if (area.aliases.some((alias) => normalizeSearchText(alias).includes(q))) return true;
    if (normalizeSearchText(area.tehsil).includes(q)) return true;
    return false;
  });
}

export function mergeAreasWithOverrides(
  base: AreaRecord[],
  overrides: AreaRecord[],
  deletedIds: Set<string> = new Set()
): AreaRecord[] {
  const map = new Map<string, AreaRecord>();
  for (const item of base) {
    if (!deletedIds.has(item.id)) {
      map.set(item.id, item);
    }
  }
  for (const item of overrides) {
    if (item.name === '__DELETED__') {
      map.delete(item.id);
    } else {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.availability !== b.availability) {
      return a.availability === 'available' ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

export function splitAreaRecord(area: AreaRecord): AreaRecord[] {
  if (area.splitOrigins.length <= 1) return [area];
  return area.splitOrigins.map((token, idx) => {
    const sep = token.lastIndexOf('|');
    const rawName = sep >= 0 ? token.slice(0, sep) : token;
    const rawTehsil = (sep >= 0 ? token.slice(sep + 1) : area.tehsil) as TehsilName;
    const safeTehsil: TehsilName = TEHSIL_LIST.includes(rawTehsil) ? rawTehsil : area.tehsil;
    return {
      id: `${slugifyAreaId(rawName, safeTehsil)}-${idx + 1}`,
      name: rawName,
      tehsil: safeTehsil,
      tehsilStatus: 'unverified',
      alternateTehsils: [],
      aliases: [],
      splitOrigins: [token],
      availability: AVAILABLE_NOW_SET.has(normalizeSearchText(rawName))
        ? 'available'
        : 'coming_soon',
      isCustom: true,
    };
  });
}
