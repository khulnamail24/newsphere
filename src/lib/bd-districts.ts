export interface BdDistrict {
  id: string;
  en: string;
  bn: string;
  divisionBn: string;
  lat: number;
  lon: number;
}

export const BD_DIVISIONS: string[] = [
  'খুলনা বিভাগ',
  'ঢাকা বিভাগ',
  'চট্টগ্রাম বিভাগ',
  'রাজশাহী বিভাগ',
  'রংপুর বিভাগ',
  'বরিশাল বিভাগ',
  'সিলেট বিভাগ',
  'ময়মনসিংহ বিভাগ',
];

export const BD_DISTRICTS: BdDistrict[] = [
  // খুলনা বিভাগ (10)
  { id: 'khulna', en: 'Khulna', bn: 'খুলনা', divisionBn: 'খুলনা বিভাগ', lat: 22.8456, lon: 89.5403 },
  { id: 'jessore', en: 'Jashore', bn: 'যশোর', divisionBn: 'খুলনা বিভাগ', lat: 23.1664, lon: 89.2081 },
  { id: 'satkhira', en: 'Satkhira', bn: 'সাতক্ষীরা', divisionBn: 'খুলনা বিভাগ', lat: 22.7185, lon: 89.0705 },
  { id: 'bagerhat', en: 'Bagerhat', bn: 'বাগেরহাট', divisionBn: 'খুলনা বিভাগ', lat: 22.6516, lon: 89.7859 },
  { id: 'kushtia', en: 'Kushtia', bn: 'কুষ্টিয়া', divisionBn: 'খুলনা বিভাগ', lat: 23.9013, lon: 89.1204 },
  { id: 'jhenaidah', en: 'Jhenaidah', bn: 'ঝিনাইদহ', divisionBn: 'খুলনা বিভাগ', lat: 23.5448, lon: 89.1539 },
  { id: 'magura', en: 'Magura', bn: 'মাগুরা', divisionBn: 'খুলনা বিভাগ', lat: 23.4873, lon: 89.4199 },
  { id: 'narail', en: 'Narail', bn: 'নড়াইল', divisionBn: 'খুলনা বিভাগ', lat: 23.1725, lon: 89.5127 },
  { id: 'chuadanga', en: 'Chuadanga', bn: 'চুয়াডাঙ্গা', divisionBn: 'খুলনা বিভাগ', lat: 23.6402, lon: 88.8418 },
  { id: 'meherpur', en: 'Meherpur', bn: 'মেহেরপুর', divisionBn: 'খুলনা বিভাগ', lat: 23.7622, lon: 88.6318 },

  // ঢাকা বিভাগ (13)
  { id: 'dhaka', en: 'Dhaka', bn: 'ঢাকা', divisionBn: 'ঢাকা বিভাগ', lat: 23.8103, lon: 90.4125 },
  { id: 'gazipur', en: 'Gazipur', bn: 'গাজীপুর', divisionBn: 'ঢাকা বিভাগ', lat: 23.9999, lon: 90.4203 },
  { id: 'narayanganj', en: 'Narayanganj', bn: 'নারায়ণগঞ্জ', divisionBn: 'ঢাকা বিভাগ', lat: 23.6238, lon: 90.5 },
  { id: 'narsingdi', en: 'Narsingdi', bn: 'নরসিংদী', divisionBn: 'ঢাকা বিভাগ', lat: 23.9322, lon: 90.7154 },
  { id: 'munshiganj', en: 'Munshiganj', bn: 'মুন্সিগঞ্জ', divisionBn: 'ঢাকা বিভাগ', lat: 23.5422, lon: 90.5305 },
  { id: 'manikganj', en: 'Manikganj', bn: 'মানিকগঞ্জ', divisionBn: 'ঢাকা বিভাগ', lat: 23.8644, lon: 90.0047 },
  { id: 'tangail', en: 'Tangail', bn: 'টাঙ্গাইল', divisionBn: 'ঢাকা বিভাগ', lat: 24.2513, lon: 89.9167 },
  { id: 'kishoreganj', en: 'Kishoreganj', bn: 'কিশোরগঞ্জ', divisionBn: 'ঢাকা বিভাগ', lat: 24.4449, lon: 90.7766 },
  { id: 'faridpur', en: 'Faridpur', bn: 'ফরিদপুর', divisionBn: 'ঢাকা বিভাগ', lat: 23.6071, lon: 89.8429 },
  { id: 'gopalganj', en: 'Gopalganj', bn: 'গোপালগঞ্জ', divisionBn: 'ঢাকা বিভাগ', lat: 23.0051, lon: 89.8266 },
  { id: 'madaripur', en: 'Madaripur', bn: 'মাদারীপুর', divisionBn: 'ঢাকা বিভাগ', lat: 23.1641, lon: 90.1897 },
  { id: 'rajbari', en: 'Rajbari', bn: 'রাজবাড়ী', divisionBn: 'ঢাকা বিভাগ', lat: 23.7574, lon: 89.6445 },
  { id: 'shariatpur', en: 'Shariatpur', bn: 'শরীয়তপুর', divisionBn: 'ঢাকা বিভাগ', lat: 23.2423, lon: 90.4348 },

  // চট্টগ্রাম বিভাগ (11)
  { id: 'chattogram', en: 'Chattogram', bn: 'চট্টগ্রাম', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.3569, lon: 91.7832 },
  { id: 'coxsbazar', en: "Cox's Bazar", bn: 'কক্সবাজার', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 21.4272, lon: 92.0058 },
  { id: 'cumilla', en: 'Cumilla', bn: 'কুমিল্লা', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.4607, lon: 91.1809 },
  { id: 'brahmanbaria', en: 'Brahmanbaria', bn: 'ব্রাহ্মণবাড়িয়া', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.9571, lon: 91.1119 },
  { id: 'chandpur', en: 'Chandpur', bn: 'চাঁদপুর', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.2333, lon: 90.6713 },
  { id: 'noakhali', en: 'Noakhali', bn: 'নোয়াখালী', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.8696, lon: 91.0994 },
  { id: 'feni', en: 'Feni', bn: 'ফেনী', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.0159, lon: 91.3976 },
  { id: 'lakshmipur', en: 'Lakshmipur', bn: 'লক্ষ্মীপুর', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.9425, lon: 90.8412 },
  { id: 'rangamati', en: 'Rangamati', bn: 'রাঙামাটি', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.6533, lon: 92.1789 },
  { id: 'khagrachhari', en: 'Khagrachhari', bn: 'খাগড়াছড়ি', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 23.1193, lon: 91.9847 },
  { id: 'bandarban', en: 'Bandarban', bn: 'বান্দরবান', divisionBn: 'চট্টগ্রাম বিভাগ', lat: 22.1953, lon: 92.2184 },

  // রাজশাহী বিভাগ (8)
  { id: 'rajshahi', en: 'Rajshahi', bn: 'রাজশাহী', divisionBn: 'রাজশাহী বিভাগ', lat: 24.3745, lon: 88.6042 },
  { id: 'bogura', en: 'Bogura', bn: 'বগুড়া', divisionBn: 'রাজশাহী বিভাগ', lat: 24.8465, lon: 89.3773 },
  { id: 'pabna', en: 'Pabna', bn: 'পাবনা', divisionBn: 'রাজশাহী বিভাগ', lat: 24.0064, lon: 89.2372 },
  { id: 'sirajganj', en: 'Sirajganj', bn: 'সিরাজগঞ্জ', divisionBn: 'রাজশাহী বিভাগ', lat: 24.4534, lon: 89.7007 },
  { id: 'natore', en: 'Natore', bn: 'নাটোর', divisionBn: 'রাজশাহী বিভাগ', lat: 24.4206, lon: 89.0003 },
  { id: 'naogaon', en: 'Naogaon', bn: 'নওগাঁ', divisionBn: 'রাজশাহী বিভাগ', lat: 24.7936, lon: 88.9318 },
  { id: 'chapainawabganj', en: 'Chapainawabganj', bn: 'চাঁপাইনবাবগঞ্জ', divisionBn: 'রাজশাহী বিভাগ', lat: 24.5965, lon: 88.2775 },
  { id: 'joypurhat', en: 'Joypurhat', bn: 'জয়পুরহাট', divisionBn: 'রাজশাহী বিভাগ', lat: 25.0968, lon: 89.0227 },

  // রংপুর বিভাগ (8)
  { id: 'rangpur', en: 'Rangpur', bn: 'রংপুর', divisionBn: 'রংপুর বিভাগ', lat: 25.7439, lon: 89.2752 },
  { id: 'dinajpur', en: 'Dinajpur', bn: 'দিনাজপুর', divisionBn: 'রংপুর বিভাগ', lat: 25.6217, lon: 88.6355 },
  { id: 'kurigram', en: 'Kurigram', bn: 'কুড়িগ্রাম', divisionBn: 'রংপুর বিভাগ', lat: 25.8054, lon: 89.6362 },
  { id: 'lalmonirhat', en: 'Lalmonirhat', bn: 'লালমনিরহাট', divisionBn: 'রংপুর বিভাগ', lat: 25.9923, lon: 89.2847 },
  { id: 'nilphamari', en: 'Nilphamari', bn: 'নীলফামারী', divisionBn: 'রংপুর বিভাগ', lat: 25.9318, lon: 88.856 },
  { id: 'gaibandha', en: 'Gaibandha', bn: 'গাইবান্ধা', divisionBn: 'রংপুর বিভাগ', lat: 25.3288, lon: 89.5281 },
  { id: 'thakurgaon', en: 'Thakurgaon', bn: 'ঠাকুরগাঁও', divisionBn: 'রংপুর বিভাগ', lat: 26.0337, lon: 88.4617 },
  { id: 'panchagarh', en: 'Panchagarh', bn: 'পঞ্চগড়', divisionBn: 'রংপুর বিভাগ', lat: 26.3411, lon: 88.5542 },

  // বরিশাল বিভাগ (6)
  { id: 'barishal', en: 'Barishal', bn: 'বরিশাল', divisionBn: 'বরিশাল বিভাগ', lat: 22.701, lon: 90.3535 },
  { id: 'bhola', en: 'Bhola', bn: 'ভোলা', divisionBn: 'বরিশাল বিভাগ', lat: 22.6859, lon: 90.6482 },
  { id: 'patuakhali', en: 'Patuakhali', bn: 'পটুয়াখালী', divisionBn: 'বরিশাল বিভাগ', lat: 22.3596, lon: 90.3299 },
  { id: 'pirojpur', en: 'Pirojpur', bn: 'পিরোজপুর', divisionBn: 'বরিশাল বিভাগ', lat: 22.5841, lon: 89.972 },
  { id: 'jhalokati', en: 'Jhalokati', bn: 'ঝালকাঠি', divisionBn: 'বরিশাল বিভাগ', lat: 22.6406, lon: 90.1987 },
  { id: 'barguna', en: 'Barguna', bn: 'বরগুনা', divisionBn: 'বরিশাল বিভাগ', lat: 22.1592, lon: 90.125 },

  // সিলেট বিভাগ (4)
  { id: 'sylhet', en: 'Sylhet', bn: 'সিলেট', divisionBn: 'সিলেট বিভাগ', lat: 24.8949, lon: 91.8687 },
  { id: 'moulvibazar', en: 'Moulvibazar', bn: 'মৌলভীবাজার', divisionBn: 'সিলেট বিভাগ', lat: 24.4829, lon: 91.7774 },
  { id: 'habiganj', en: 'Habiganj', bn: 'হবিগঞ্জ', divisionBn: 'সিলেট বিভাগ', lat: 24.374, lon: 91.4155 },
  { id: 'sunamganj', en: 'Sunamganj', bn: 'সুনামগঞ্জ', divisionBn: 'সিলেট বিভাগ', lat: 25.0658, lon: 91.395 },

  // ময়মনসিংহ বিভাগ (4)
  { id: 'mymensingh', en: 'Mymensingh', bn: 'ময়মনসিংহ', divisionBn: 'ময়মনসিংহ বিভাগ', lat: 24.7471, lon: 90.4203 },
  { id: 'jamalpur', en: 'Jamalpur', bn: 'জামালপুর', divisionBn: 'ময়মনসিংহ বিভাগ', lat: 24.9375, lon: 89.9378 },
  { id: 'netrokona', en: 'Netrokona', bn: 'নেত্রকোণা', divisionBn: 'ময়মনসিংহ বিভাগ', lat: 24.8703, lon: 90.7279 },
  { id: 'sherpur', en: 'Sherpur', bn: 'শেরপুর', divisionBn: 'ময়মনসিংহ বিভাগ', lat: 25.0205, lon: 90.0153 },
];

export type WeatherIconKey =
  | 'sun'
  | 'moon'
  | 'partly-day'
  | 'partly-night'
  | 'cloud'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'storm';

export function getDistrictById(id?: string | null): BdDistrict {
  const normalized = (id || '').trim().toLowerCase();
  return (
    BD_DISTRICTS.find((d) => d.id === normalized) ||
    BD_DISTRICTS[0] // Khulna default
  );
}

export function getWeatherConditionBn(
  code: number,
  isDay = true
): { label: string; iconKey: WeatherIconKey } {
  if (code === 0) {
    return { label: 'পরিষ্কার আকাশ', iconKey: isDay ? 'sun' : 'moon' };
  }
  if (code === 1 || code === 2) {
    return {
      label: 'আংশিক মেঘলা',
      iconKey: isDay ? 'partly-day' : 'partly-night',
    };
  }
  if (code === 3) {
    return { label: 'মেঘলা আকাশ', iconKey: 'cloud' };
  }
  if (code === 45 || code === 48) {
    return { label: 'কুয়াশাচ্ছন্ন', iconKey: 'fog' };
  }
  if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57) {
    return { label: 'গুঁড়ি গুঁড়ি বৃষ্টি', iconKey: 'drizzle' };
  }
  if (
    code === 61 ||
    code === 63 ||
    code === 65 ||
    code === 66 ||
    code === 67 ||
    code === 80 ||
    code === 81 ||
    code === 82
  ) {
    return { label: 'বৃষ্টিপাত', iconKey: 'rain' };
  }
  if (code === 95 || code === 96 || code === 99) {
    return { label: 'বজ্রসহ বৃষ্টি', iconKey: 'storm' };
  }
  return { label: 'স্বাভাবিক আবহাওয়া', iconKey: isDay ? 'partly-day' : 'partly-night' };
}
