import type {
  LatLngLiteral,
  OriginLocation,
  PlateauBuildingFootprint,
  TemporalSegment,
  TransitLineInfo,
  TransitStopNode,
} from './types';

export const TEMPORAL_SEGMENTS: Array<{
  id: TemporalSegment;
  labelEn: string;
  labelJa: string;
  hoursLabel: string;
  shortEn: string;
  shortJa: string;
}> = [
  {
    id: 'morning',
    labelEn: 'Morning',
    labelJa: '朝',
    shortEn: 'Morn',
    shortJa: '朝',
    hoursLabel: '07:00 – 10:00',
  },
  {
    id: 'lunch',
    labelEn: 'Lunch',
    labelJa: 'ランチ',
    shortEn: 'Lunch',
    shortJa: '昼',
    hoursLabel: '11:00 – 14:30',
  },
  {
    id: 'afternoon',
    labelEn: 'Afternoon',
    labelJa: '午後',
    shortEn: 'Aft',
    shortJa: '午後',
    hoursLabel: '14:30 – 17:30',
  },
  {
    id: 'dinner',
    labelEn: 'Dinner',
    labelJa: 'ディナー',
    shortEn: 'Dinn',
    shortJa: '夜',
    hoursLabel: '17:30 – 21:30',
  },
  {
    id: 'late_night',
    labelEn: 'Late Night',
    labelJa: '深夜',
    shortEn: 'Late',
    shortJa: '深夜',
    hoursLabel: '21:30 – 00:30',
  },
];

export const PRESET_ORIGINS: OriginLocation[] = [
  {
    id: 'origin-grand-hyatt-tokyo',
    name: 'Grand Hyatt Tokyo',
    nameJa: 'グランド ハイアット 東京',
    address: '6-10-3 Roppongi, Minato-ku, Tokyo',
    location: { lat: 35.6598, lng: 139.7294 },
  },
  {
    id: 'origin-shibuya-station',
    name: 'Shibuya Scramble Square',
    nameJa: '渋谷スクランブルスクエア',
    address: '2-24-12 Shibuya, Shibuya-ku, Tokyo',
    location: { lat: 35.6585, lng: 139.7023 },
  },
  {
    id: 'origin-tokyo-station',
    name: 'Tokyo Station Marunouchi',
    nameJa: '東京駅 丸の内口',
    address: '1-9-1 Marunouchi, Chiyoda-ku, Tokyo',
    location: { lat: 35.6812, lng: 139.7671 },
  },
  {
    id: 'origin-shinjuku-south',
    name: 'Shinjuku South Gate',
    nameJa: '新宿駅 南口',
    address: '3-38-1 Shinjuku, Shinjuku-ku, Tokyo',
    location: { lat: 35.6895, lng: 139.7006 },
  },
  {
    id: 'origin-asakusa-kaminarimon',
    name: 'Asakusa Kaminarimon',
    nameJa: '浅草 雷門',
    address: '2-3-1 Asakusa, Taito-ku, Tokyo',
    location: { lat: 35.7111, lng: 139.7964 },
  },
];

const mkLine = (
  id: string,
  code: string,
  name: string,
  nameJa: string,
  operator: string,
  color: string,
  mode: TransitLineInfo['mode'],
  deps: [number, number, number, number, number],
  lastDeparture: string
): TransitLineInfo => ({
  id,
  code,
  name,
  nameJa,
  operator,
  color,
  mode,
  departuresBySegment: {
    morning: deps[0],
    lunch: deps[1],
    afternoon: deps[2],
    dinner: deps[3],
    late_night: deps[4],
  },
  lastDeparture,
});

/**
 * Curated ODPT / GTFS / GBFS / Hokonavi transit network across central Tokyo wards
 * (Minato, Shibuya, Shinjuku, Chiyoda, Chuo, Taito/Sumida).
 */
export const TOKYO_TRANSIT_NODES: TransitStopNode[] = [
  // --- MINATO / ROPPONGI / AZABU / AKASAKA ---
  {
    id: 'odpt-roppongi-metro',
    name: 'Roppongi Station (Hibiya / Oedo)',
    nameJa: '六本木駅（日比谷線・大江戸線）',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.6628, lng: 139.7314 },
    lines: [
      mkLine('hibiya', 'H-04', 'Tokyo Metro Hibiya Line', '東京メトロ日比谷線', 'Tokyo Metro', '#B5B5AC', 'rail', [22, 14, 14, 18, 8], '00:08'),
      mkLine('oedo', 'E-23', 'Toei Oedo Line', '都営大江戸線', 'Toei', '#B6007A', 'rail', [18, 12, 12, 16, 6], '00:12'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.5,
    slopePercent: 1.8,
  },
  {
    id: 'odpt-roppongi-itchome',
    name: 'Roppongi-itchome Station',
    nameJa: '六本木一丁目駅',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.6649, lng: 139.7388 },
    lines: [
      mkLine('namboku', 'N-06', 'Tokyo Metro Namboku Line', '東京メトロ南北線', 'Tokyo Metro', '#00AC9B', 'rail', [18, 12, 12, 15, 6], '23:58'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.2,
    slopePercent: 2.4,
  },
  {
    id: 'odpt-azabu-juban',
    name: 'Azabu-juban Station',
    nameJa: '麻布十番駅',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.6548, lng: 139.7369 },
    lines: [
      mkLine('namboku-az', 'N-04', 'Tokyo Metro Namboku Line', '東京メトロ南北線', 'Tokyo Metro', '#00AC9B', 'rail', [16, 12, 12, 14, 6], '23:55'),
      mkLine('oedo-az', 'E-22', 'Toei Oedo Line', '都営大江戸線', 'Toei', '#B6007A', 'rail', [18, 12, 12, 16, 6], '00:10'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 3.8,
    slopePercent: 2.1,
  },
  {
    id: 'odpt-nogizaka',
    name: 'Nogizaka Station',
    nameJa: '乃木坂駅',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.6666, lng: 139.7263 },
    lines: [
      mkLine('chiyoda', 'C-05', 'Tokyo Metro Chiyoda Line', '東京メトロ千代田線', 'Tokyo Metro', '#00BB85', 'rail', [20, 14, 14, 18, 7], '00:05'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 3.5,
    slopePercent: 2.8,
  },
  {
    id: 'odpt-hiroo',
    name: 'Hiroo Station',
    nameJa: '広尾駅',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.6522, lng: 139.7222 },
    lines: [
      mkLine('hibiya-hiroo', 'H-03', 'Tokyo Metro Hibiya Line', '東京メトロ日比谷線', 'Tokyo Metro', '#B5B5AC', 'rail', [20, 13, 13, 16, 7], '00:02'),
    ],
    hasElevator: true,
    stepFreeEntrance: false,
    sidewalkWidthMeters: 3.2,
    slopePercent: 1.9,
  },
  // Minato Buses & DRT
  {
    id: 'bus-roppongi-hills',
    name: 'Roppongi Hills Keyakizaka',
    nameJa: '六本木ヒルズ けやき坂',
    category: 'bus_drt',
    mode: 'bus',
    location: { lat: 35.6594, lng: 139.7303 },
    lines: [
      mkLine('rh01', 'RH01', 'Toei Bus RH01 (Shibuya Express)', '都営バス RH01（渋谷駅直行）', 'Toei Bus', '#00AEEF', 'bus', [10, 8, 8, 9, 2], '22:45'),
      mkLine('chiibus-roppongi', 'Chii', 'Minato Chii-bus Roppongi Loop', '港区ちぃばす 田町・六本木ルート', 'Minato Ward', '#004B8D', 'drt', [4, 4, 4, 3, 0], '21:15'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 5.0,
    slopePercent: 1.2,
  },
  {
    id: 'bus-roppongi-station',
    name: 'Roppongi Ekimae Bus Terminal',
    nameJa: '六本木駅前 バス停',
    category: 'bus_drt',
    mode: 'bus',
    location: { lat: 35.6621, lng: 139.7318 },
    lines: [
      mkLine('to01', '都01', 'Toei Bus To01 (Shibuya – Shimbashi)', '都営バス 都01（渋谷〜新橋）', 'Toei Bus', '#00AEEF', 'bus', [14, 12, 12, 12, 4], '23:10'),
      mkLine('shibu88', '渋88', 'Toei Bus Shibu88 (Shibuya – Shimbashi)', '都営バス 渋88', 'Toei Bus', '#00AEEF', 'bus', [6, 5, 5, 5, 1], '22:20'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.1,
    slopePercent: 1.5,
  },
  {
    id: 'bus-nishiazabu',
    name: 'Nishi-Azabu Crossing',
    nameJa: '西麻布交差点 バス停',
    category: 'bus_drt',
    mode: 'bus',
    location: { lat: 35.6596, lng: 139.7232 },
    lines: [
      mkLine('to01-na', '都01', 'Toei Bus To01', '都営バス 都01', 'Toei Bus', '#00AEEF', 'bus', [12, 10, 10, 10, 3], '23:05'),
      mkLine('kuro77', '黒77', 'Toei Bus Kuro77 (Meguro – Sendagaya)', '都営バス 黒77', 'Toei Bus', '#00AEEF', 'bus', [4, 4, 4, 4, 1], '22:10'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 3.4,
    slopePercent: 2.0,
  },
  {
    id: 'bus-azabu-motomachi',
    name: 'Moto-Azabu 2-chome DRT Pickup',
    nameJa: '元麻布二丁目 オンデマンド乗降所',
    category: 'bus_drt',
    mode: 'drt',
    location: { lat: 35.6556, lng: 139.7279 },
    lines: [
      mkLine('minato-drt', 'DRT-M', 'Minato AI On-Demand Shuttle', 'みなとAIデマンド交通', 'Minato Mobility', '#004B8D', 'drt', [5, 6, 6, 5, 2], '22:30'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 2.9,
    slopePercent: 3.1,
  },
  // Minato Bike-share
  {
    id: 'gbfs-roppongi-hills',
    name: 'Roppongi Hills West Walk Port',
    nameJa: '六本木ヒルズ ウェストウォーク ポート',
    category: 'bike_ferry',
    mode: 'bike',
    location: { lat: 35.6606, lng: 139.7286 },
    lines: [
      mkLine('docomo-rh', 'GBFS', 'Minato Shared Cycle (Docomo)', 'みなとシェアサイクル', 'Docomo Bike Share', '#E31E24', 'bike', [12, 12, 12, 12, 12], '24:00'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.8,
    slopePercent: 1.0,
    bikeDocksAvailable: 14,
  },
  {
    id: 'gbfs-roppongi-midtown',
    name: 'Tokyo Midtown Hinokicho Port',
    nameJa: '東京ミッドタウン 檜町公園ポート',
    category: 'bike_ferry',
    mode: 'bike',
    location: { lat: 35.6656, lng: 139.7318 },
    lines: [
      mkLine('docomo-mt', 'GBFS', 'Minato Shared Cycle (Docomo)', 'みなとシェアサイクル', 'Docomo Bike Share', '#E31E24', 'bike', [10, 10, 10, 10, 10], '24:00'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.2,
    slopePercent: 1.4,
    bikeDocksAvailable: 11,
  },
  {
    id: 'gbfs-azabu-juban',
    name: 'Azabu-juban Patio Port',
    nameJa: '麻布十番 パティオ十番ポート',
    category: 'bike_ferry',
    mode: 'bike',
    location: { lat: 35.6558, lng: 139.7346 },
    lines: [
      mkLine('docomo-az', 'GBFS', 'Minato Shared Cycle (Docomo)', 'みなとシェアサイクル', 'Docomo Bike Share', '#E31E24', 'bike', [9, 9, 9, 9, 9], '24:00'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 3.6,
    slopePercent: 1.6,
    bikeDocksAvailable: 8,
  },

  // --- SHIBUYA ---
  {
    id: 'odpt-shibuya-jr',
    name: 'Shibuya Station (JR / Metro / Tokyu)',
    nameJa: '渋谷駅（JR・東京メトロ・東急）',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.658, lng: 139.7016 },
    lines: [
      mkLine('yamanote-sby', 'JY-20', 'JR Yamanote Line', 'JR山手線', 'JR East', '#80C241', 'rail', [26, 20, 20, 24, 10], '00:26'),
      mkLine('ginza-sby', 'G-01', 'Tokyo Metro Ginza Line', '東京メトロ銀座線', 'Tokyo Metro', '#FF9500', 'rail', [24, 20, 20, 22, 8], '00:05'),
      mkLine('hanzomon-sby', 'Z-01', 'Tokyo Metro Hanzomon Line', '東京メトロ半蔵門線', 'Tokyo Metro', '#8F76D6', 'rail', [20, 14, 14, 18, 7], '00:08'),
      mkLine('fukutoshin-sby', 'F-16', 'Tokyo Metro Fukutoshin Line', '東京メトロ副都心線', 'Tokyo Metro', '#9C5E31', 'rail', [18, 12, 12, 16, 6], '00:04'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 5.5,
    slopePercent: 1.5,
  },
  {
    id: 'odpt-omotesando',
    name: 'Omotesando Station',
    nameJa: '表参道駅',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.6652, lng: 139.7123 },
    lines: [
      mkLine('ginza-om', 'G-02', 'Tokyo Metro Ginza Line', '東京メトロ銀座線', 'Tokyo Metro', '#FF9500', 'rail', [24, 20, 20, 22, 8], '00:07'),
      mkLine('chiyoda-om', 'C-04', 'Tokyo Metro Chiyoda Line', '東京メトロ千代田線', 'Tokyo Metro', '#00BB85', 'rail', [20, 14, 14, 18, 7], '00:06'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.5,
    slopePercent: 1.6,
  },
  {
    id: 'bus-shibuya-east',
    name: 'Shibuya Station East Bus Terminal',
    nameJa: '渋谷駅東口バスターミナル',
    category: 'bus_drt',
    mode: 'bus',
    location: { lat: 35.6589, lng: 139.7034 },
    lines: [
      mkLine('to01-sby', '都01', 'Toei Bus To01 (Roppongi – Shimbashi)', '都営バス 都01', 'Toei Bus', '#00AEEF', 'bus', [14, 12, 12, 12, 4], '23:00'),
      mkLine('hachiko-bus', 'Hachi', 'Shibuya Hachiko Community Bus', 'ハチ公バス', 'Shibuya Ward', '#004B8D', 'drt', [4, 4, 4, 3, 0], '20:30'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.8,
    slopePercent: 1.2,
  },
  {
    id: 'gbfs-shibuya-stream',
    name: 'Shibuya Stream Cycle Port',
    nameJa: '渋谷ストリーム サイクルポート',
    category: 'bike_ferry',
    mode: 'bike',
    location: { lat: 35.6572, lng: 139.7028 },
    lines: [
      mkLine('docomo-sby', 'GBFS', 'Shibuya Shared Cycle', '渋谷シェアサイクル', 'Docomo Bike Share', '#E31E24', 'bike', [14, 14, 14, 14, 14], '24:00'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.4,
    slopePercent: 1.4,
    bikeDocksAvailable: 18,
  },

  // --- TOKYO STATION / MARUNOUCHI / GINZA ---
  {
    id: 'odpt-tokyo-station',
    name: 'Tokyo Station (JR / Marunouchi)',
    nameJa: '東京駅（JR各線・丸ノ内線）',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.6812, lng: 139.7671 },
    lines: [
      mkLine('yamanote-tyo', 'JY-01', 'JR Yamanote Line', 'JR山手線', 'JR East', '#80C241', 'rail', [28, 22, 22, 24, 10], '00:30'),
      mkLine('chuo-tyo', 'JC-01', 'JR Chuo Rapid Line', 'JR中央線快速', 'JR East', '#F15A22', 'rail', [24, 18, 18, 22, 9], '00:25'),
      mkLine('marunouchi-tyo', 'M-17', 'Tokyo Metro Marunouchi Line', '東京メトロ丸ノ内線', 'Tokyo Metro', '#F62E36', 'rail', [22, 16, 16, 20, 8], '00:10'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 6.2,
    slopePercent: 0.8,
  },
  {
    id: 'odpt-otemachi',
    name: 'Otemachi Station (5-Line Hub)',
    nameJa: '大手町駅（5路線連絡）',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.6848, lng: 139.7662 },
    lines: [
      mkLine('tozai-ote', 'T-09', 'Tokyo Metro Tozai Line', '東京メトロ東西線', 'Tokyo Metro', '#009BBF', 'rail', [22, 16, 16, 18, 7], '00:05'),
      mkLine('mita-ote', 'I-09', 'Toei Mita Line', '都営三田線', 'Toei', '#0079C2', 'rail', [18, 12, 12, 16, 6], '00:04'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 5.0,
    slopePercent: 1.0,
  },
  {
    id: 'bus-tokyo-marunouchi',
    name: 'Tokyo Station Marunouchi South Bus',
    nameJa: '東京駅丸の内南口 バス停',
    category: 'bus_drt',
    mode: 'bus',
    location: { lat: 35.6798, lng: 139.7652 },
    lines: [
      mkLine('to05-tyo', '都05', 'Toei Bus To05 (Harumi / Big Sight)', '都営バス 都05', 'Toei Bus', '#00AEEF', 'bus', [12, 10, 10, 10, 3], '22:55'),
      mkLine('marunouchi-shuttle', 'M-Shuttle', 'Marunouchi Shuttle (Free)', '丸の内シャトル', 'Hinomaru', '#004B8D', 'drt', [5, 5, 5, 4, 0], '20:00'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 5.5,
    slopePercent: 0.9,
  },
  {
    id: 'gbfs-marunouchi',
    name: 'Marunouchi Brick Square Port',
    nameJa: '丸の内ブリックスクエア ポート',
    category: 'bike_ferry',
    mode: 'bike',
    location: { lat: 35.6788, lng: 139.7634 },
    lines: [
      mkLine('docomo-tyo', 'GBFS', 'Chiyoda Shared Cycle', 'ちよだシェアサイクル', 'Docomo Bike Share', '#E31E24', 'bike', [12, 12, 12, 12, 12], '24:00'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 5.0,
    slopePercent: 0.8,
    bikeDocksAvailable: 16,
  },

  // --- SHINJUKU ---
  {
    id: 'odpt-shinjuku-hub',
    name: 'Shinjuku Station (JR / Metro / Toei)',
    nameJa: '新宿駅（JR・メトロ・都営）',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.6896, lng: 139.7006 },
    lines: [
      mkLine('yamanote-sj', 'JY-17', 'JR Yamanote Line', 'JR山手線', 'JR East', '#80C241', 'rail', [26, 20, 20, 24, 10], '00:28'),
      mkLine('marunouchi-sj', 'M-08', 'Tokyo Metro Marunouchi Line', '東京メトロ丸ノ内線', 'Tokyo Metro', '#F62E36', 'rail', [22, 16, 16, 20, 8], '00:12'),
      mkLine('shinjuku-toei', 'S-01', 'Toei Shinjuku Line', '都営新宿線', 'Toei', '#6CBB5A', 'rail', [18, 12, 12, 16, 6], '00:06'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 5.2,
    slopePercent: 1.2,
  },
  {
    id: 'bus-shinjuku-west',
    name: 'Shinjuku West Bus Terminal',
    nameJa: '新宿駅西口バスターミナル',
    category: 'bus_drt',
    mode: 'bus',
    location: { lat: 35.6911, lng: 139.6987 },
    lines: [
      mkLine('shuku91', '宿91', 'Toei Bus Shuku91', '都営バス 宿91', 'Toei Bus', '#00AEEF', 'bus', [10, 8, 8, 8, 2], '22:30'),
      mkLine('we-bus', 'WE', 'Shinjuku WE Bus Loop', '新宿WEバス', 'Keio Bus', '#004B8D', 'drt', [4, 4, 4, 3, 0], '20:45'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.5,
    slopePercent: 1.3,
  },
  {
    id: 'gbfs-shinjuku-south',
    name: 'NEWoMan Shinjuku Cycle Port',
    nameJa: 'NEWoMan新宿 サイクルポート',
    category: 'bike_ferry',
    mode: 'bike',
    location: { lat: 35.6884, lng: 139.7016 },
    lines: [
      mkLine('docomo-sj', 'GBFS', 'Shinjuku Shared Cycle', '新宿シェアサイクル', 'Docomo Bike Share', '#E31E24', 'bike', [11, 11, 11, 11, 11], '24:00'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.0,
    slopePercent: 1.4,
    bikeDocksAvailable: 12,
  },

  // --- ASAKUSA / SUMIDA (includes River Ferry!) ---
  {
    id: 'odpt-asakusa-station',
    name: 'Asakusa Station (Ginza / Asakusa)',
    nameJa: '浅草駅（銀座線・浅草線）',
    category: 'rail',
    mode: 'rail',
    location: { lat: 35.7107, lng: 139.7985 },
    lines: [
      mkLine('ginza-as', 'G-19', 'Tokyo Metro Ginza Line', '東京メトロ銀座線', 'Tokyo Metro', '#FF9500', 'rail', [22, 18, 18, 20, 7], '00:04'),
      mkLine('asakusa-toei', 'A-18', 'Toei Asakusa Line', '都営浅草線', 'Toei', '#E85298', 'rail', [16, 12, 12, 14, 5], '23:55'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.3,
    slopePercent: 0.7,
  },
  {
    id: 'ferry-asakusa-pier',
    name: 'Asakusa Sumida River Ferry Pier',
    nameJa: '浅草 水上バス乗場',
    category: 'bike_ferry',
    mode: 'ferry',
    location: { lat: 35.7102, lng: 139.7997 },
    lines: [
      mkLine('sumida-ferry', 'FERRY', 'Tokyo Cruise Sumida River Line', '東京都観光汽船 隅田川ライン', 'Tokyo Cruise', '#004B8D', 'ferry', [2, 3, 3, 2, 0], '18:50'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 5.0,
    slopePercent: 0.5,
  },
  {
    id: 'bus-kaminarimon',
    name: 'Asakusa Kaminarimon Bus Stop',
    nameJa: '浅草雷門 バス停',
    category: 'bus_drt',
    mode: 'bus',
    location: { lat: 35.7109, lng: 139.7962 },
    lines: [
      mkLine('kusa63', '草63', 'Toei Bus Kusa63', '都営バス 草63', 'Toei Bus', '#00AEEF', 'bus', [8, 7, 7, 7, 2], '22:15'),
      mkLine('megurin', 'めぐりん', 'Taito Megurin Loop Bus', '台東区循環バス めぐりん', 'Taito Ward', '#004B8D', 'drt', [4, 4, 4, 3, 0], '20:10'),
    ],
    hasElevator: true,
    stepFreeEntrance: true,
    sidewalkWidthMeters: 4.6,
    slopePercent: 0.6,
  },
];

/**
 * Deterministic spatial generator of Project PLATEAU building footprints + Project LINKS
 * commercial activation attributes around a given Tokyo coordinate.
 * Ensures clean urban block geometry clipped to the active radius.
 */
export function generatePlateauBuildingsAround(
  center: LatLngLiteral,
  radiusMeters: number
): PlateauBuildingFootprint[] {
  const buildings: PlateauBuildingFootprint[] = [];
  // Grid spacing ~52m in lat/lng (~0.00047 deg lat, ~0.00058 deg lng in Tokyo 35.66N)
  const stepLat = 0.00046;
  const stepLng = 0.00057;
  const maxOffsetSteps = Math.ceil(radiusMeters / 48) + 1;

  // Deterministic pseudo-random hash based on quantized grid coordinates
  const snapLat = Math.round(center.lat / stepLat) * stepLat;
  const snapLng = Math.round(center.lng / stepLng) * stepLng;

  for (let i = -maxOffsetSteps; i <= maxOffsetSteps; i++) {
    for (let j = -maxOffsetSteps; j <= maxOffsetSteps; j++) {
      const bLat = snapLat + i * stepLat;
      const bLng = snapLng + j * stepLng;

      // Deterministic hash in [0, 1)
      const seed = Math.abs(
        Math.sin(Math.round(bLat * 100000) * 12.9898 + Math.round(bLng * 100000) * 78.233) *
          43758.5453
      );
      const frac = seed - Math.floor(seed);

      // Leave street corridors (~28% open street/plaza space)
      if (frac < 0.28) continue;

      const wHalf = (0.00014 + (frac % 0.00009)) * (0.9 + ((seed * 7) % 0.25));
      const hHalf = (0.00012 + ((frac * 1.3) % 0.00008)) * (0.9 + ((seed * 5) % 0.25));

      const polygon: LatLngLiteral[] = [
        { lat: bLat - hHalf, lng: bLng - wHalf },
        { lat: bLat - hHalf, lng: bLng + wHalf },
        { lat: bLat + hHalf, lng: bLng + wHalf },
        { lat: bLat + hHalf, lng: bLng - wHalf },
      ];

      // Ground-floor land-use classification (PLATEAU + LINKS)
      const activationRoll = (frac * 100) % 1;
      const groundFloorUse: PlateauBuildingFootprint['groundFloorUse'] =
        activationRoll > 0.72
          ? 'retail_dining'
          : activationRoll > 0.56
          ? 'commercial_service'
          : 'residential_office';

      const heightMeters = Math.round(12 + frac * 48);
      const linksVibrancyScore = Math.round(
        groundFloorUse === 'retail_dining'
          ? 72 + frac * 26
          : groundFloorUse === 'commercial_service'
          ? 48 + frac * 30
          : 15 + frac * 30
      );

      buildings.push({
        id: `plateau-${Math.round(bLat * 1e5)}-${Math.round(bLng * 1e5)}`,
        center: { lat: bLat, lng: bLng },
        polygon,
        heightMeters,
        groundFloorUse,
        linksVibrancyScore,
      });
    }
  }

  return buildings;
}
