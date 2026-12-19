/**
 * Australian States, Cities/Regions, and Suburbs with Postcodes for Checkout.
 * Covers all 8 Australian states/territories with rich coverage across Sydney,
 * Melbourne, Brisbane, Adelaide, Canberra, Perth, Hobart, and Darwin.
 */

export const AU_STATES = [
  { code: "NSW", name: "New South Wales" },
  { code: "VIC", name: "Victoria" },
  { code: "QLD", name: "Queensland" },
  { code: "WA", name: "Western Australia" },
  { code: "SA", name: "South Australia" },
  { code: "TAS", name: "Tasmania" },
  { code: "ACT", name: "Australian Capital Territory" },
  { code: "NT", name: "Northern Territory" },
];

export const AU_CITIES_BY_STATE = {
  NSW: [
    "Sydney",
    "Parramatta",
    "Liverpool",
    "Campbelltown",
    "Camden",
    "Blacktown",
    "Penrith",
    "The Hills / Rouse Hill",
    "Wollongong",
    "Newcastle",
    "Central Coast",
  ],
  VIC: ["Melbourne", "Geelong", "Ballarat", "Bendigo", "Dandenong", "Werribee"],
  QLD: ["Brisbane", "Gold Coast", "Sunshine Coast", "Ipswich", "Toowoomba", "Townsville", "Cairns"],
  WA: ["Perth", "Fremantle", "Joondalup", "Mandurah", "Bunbury"],
  SA: ["Adelaide", "Glenelg", "Elizabeth", "Mount Gambier"],
  TAS: ["Hobart", "Launceston", "Devonport", "Burnie"],
  ACT: ["Canberra", "Belconnen", "Gungahlin", "Woden", "Tuggeranong"],
  NT: ["Darwin", "Palmerston", "Alice Springs"],
};

export const AU_SUBURBS_BY_CITY = {
  // NSW
  Sydney: [
    { name: "Sydney CBD", postcode: "2000" },
    { name: "Haymarket", postcode: "2000" },
    { name: "Surry Hills", postcode: "2010" },
    { name: "Strathfield", postcode: "2135" },
    { name: "Burwood", postcode: "2134" },
    { name: "Ashfield", postcode: "2131" },
    { name: "Auburn", postcode: "2144" },
    { name: "Granville", postcode: "2142" },
    { name: "Rockdale", postcode: "2216" },
    { name: "Kogarah", postcode: "2217" },
    { name: "Hurstville", postcode: "2220" },
    { name: "Campsie", postcode: "2194" },
    { name: "Bankstown", postcode: "2200" },
    { name: "Chatswood", postcode: "2067" },
    { name: "Ryde", postcode: "2112" },
    { name: "Bondi Junction", postcode: "2022" },
    { name: "Marrickville", postcode: "2204" },
  ],
  Parramatta: [
    { name: "Parramatta", postcode: "2150" },
    { name: "Harris Park", postcode: "2150" },
    { name: "Westmead", postcode: "2145" },
    { name: "Wentworthville", postcode: "2145" },
    { name: "Merrylands", postcode: "2160" },
    { name: "North Parramatta", postcode: "2151" },
    { name: "Northmead", postcode: "2152" },
    { name: "Baulkham Hills", postcode: "2153" },
  ],
  Liverpool: [
    { name: "Liverpool", postcode: "2170" },
    { name: "Casula", postcode: "2170" },
    { name: "Moorebank", postcode: "2170" },
    { name: "Carnes Hill", postcode: "2171" },
    { name: "Horningsea Park", postcode: "2171" },
    { name: "Hoxton Park", postcode: "2171" },
    { name: "Holsworthy", postcode: "2173" },
    { name: "Wattle Grove", postcode: "2173" },
    { name: "Edmondson Park", postcode: "2174" },
    { name: "Leppington", postcode: "2179" },
    { name: "Austral", postcode: "2179" },
    { name: "Glenfield", postcode: "2167" },
  ],
  Campbelltown: [
    { name: "Campbelltown", postcode: "2560" },
    { name: "Leumeah", postcode: "2560" },
    { name: "Macquarie Fields", postcode: "2564" },
    { name: "Glenquarie", postcode: "2564" },
    { name: "Ingleburn", postcode: "2565" },
    { name: "Bardia", postcode: "2565" },
    { name: "Minto", postcode: "2566" },
    { name: "Raby", postcode: "2566" },
    { name: "Eagle Vale", postcode: "2558" },
    { name: "Claymore", postcode: "2559" },
    { name: "Gregory Hills", postcode: "2557" },
    { name: "Gledswood Hills", postcode: "2557" },
    { name: "Bringelly", postcode: "2556" },
    { name: "Menangle Park", postcode: "2563" },
  ],
  Camden: [
    { name: "Camden", postcode: "2570" },
    { name: "Elderslie", postcode: "2570" },
    { name: "Spring Farm", postcode: "2570" },
    { name: "Narellan", postcode: "2567" },
    { name: "Oran Park", postcode: "2570" },
    { name: "Harrington Park", postcode: "2567" },
    { name: "Mount Annan", postcode: "2567" },
    { name: "Currans Hill", postcode: "2567" },
  ],
  Blacktown: [
    { name: "Blacktown", postcode: "2148" },
    { name: "Seven Hills", postcode: "2147" },
    { name: "Toongabbie", postcode: "2146" },
    { name: "Rooty Hill", postcode: "2766" },
    { name: "Mount Druitt", postcode: "2770" },
    { name: "Quakers Hill", postcode: "2763" },
    { name: "Schofields", postcode: "2762" },
    { name: "Marsden Park", postcode: "2765" },
    { name: "Riverstone", postcode: "2765" },
  ],
  Penrith: [
    { name: "Penrith", postcode: "2750" },
    { name: "Kingswood", postcode: "2747" },
    { name: "Jordan Springs", postcode: "2747" },
    { name: "Werrington", postcode: "2747" },
    { name: "Glenmore Park", postcode: "2745" },
    { name: "Cranebrook", postcode: "2749" },
    { name: "Emu Plains", postcode: "2750" },
    { name: "St Marys", postcode: "2760" },
    { name: "Wallacia", postcode: "2745" },
  ],
  "The Hills / Rouse Hill": [
    { name: "Rouse Hill", postcode: "2155" },
    { name: "Kellyville", postcode: "2155" },
    { name: "Beaumont Hills", postcode: "2155" },
    { name: "Castle Hill", postcode: "2154" },
    { name: "Stanhope Gardens", postcode: "2768" },
    { name: "Glenwood", postcode: "2768" },
    { name: "The Ponds", postcode: "2769" },
  ],
  Wollongong: [
    { name: "Wollongong", postcode: "2500" },
    { name: "Fairy Meadow", postcode: "2519" },
    { name: "Shellharbour", postcode: "2529" },
    { name: "Dapto", postcode: "2530" },
  ],
  Newcastle: [
    { name: "Newcastle", postcode: "2300" },
    { name: "Charlestown", postcode: "2290" },
    { name: "Jesmond", postcode: "2299" },
    { name: "Maitland", postcode: "2320" },
  ],
  "Central Coast": [
    { name: "Gosford", postcode: "2250" },
    { name: "Wyong", postcode: "2259" },
    { name: "Tuggerah", postcode: "2259" },
    { name: "Woy Woy", postcode: "2256" },
  ],

  // VIC
  Melbourne: [
    { name: "Melbourne CBD", postcode: "3000" },
    { name: "Carlton", postcode: "3053" },
    { name: "Footscray", postcode: "3011" },
    { name: "Sunshine", postcode: "3020" },
    { name: "Glenroy", postcode: "3046" },
    { name: "Craigieburn", postcode: "3064" },
    { name: "Epping", postcode: "3076" },
    { name: "Reservoir", postcode: "3073" },
    { name: "Box Hill", postcode: "3128" },
    { name: "Clayton", postcode: "3168" },
    { name: "Tarneit", postcode: "3029" },
    { name: "Point Cook", postcode: "3030" },
  ],
  Geelong: [
    { name: "Geelong", postcode: "3220" },
    { name: "Belmont", postcode: "3216" },
    { name: "Corio", postcode: "3214" },
  ],
  Ballarat: [
    { name: "Ballarat Central", postcode: "3350" },
    { name: "Wendouree", postcode: "3355" },
  ],
  Bendigo: [
    { name: "Bendigo", postcode: "3550" },
    { name: "Kangaroo Flat", postcode: "3555" },
  ],
  Dandenong: [
    { name: "Dandenong", postcode: "3175" },
    { name: "Noble Park", postcode: "3174" },
    { name: "Springvale", postcode: "3171" },
  ],
  Werribee: [
    { name: "Werribee", postcode: "3030" },
    { name: "Hoppers Crossing", postcode: "3029" },
    { name: "Truganina", postcode: "3029" },
  ],

  // QLD
  Brisbane: [
    { name: "Brisbane CBD", postcode: "4000" },
    { name: "South Brisbane", postcode: "4101" },
    { name: "Chermside", postcode: "4032" },
    { name: "Sunnybank", postcode: "4109" },
    { name: "Mount Gravatt", postcode: "4122" },
    { name: "Logan Central", postcode: "4114" },
    { name: "Springfield Lakes", postcode: "4300" },
  ],
  "Gold Coast": [
    { name: "Southport", postcode: "4215" },
    { name: "Surfers Paradise", postcode: "4217" },
    { name: "Robina", postcode: "4226" },
    { name: "Coomera", postcode: "4209" },
  ],
  "Sunshine Coast": [
    { name: "Maroochydore", postcode: "4558" },
    { name: "Caloundra", postcode: "4551" },
    { name: "Sippy Downs", postcode: "4556" },
  ],
  Ipswich: [
    { name: "Ipswich", postcode: "4305" },
    { name: "Goodna", postcode: "4300" },
  ],
  Toowoomba: [{ name: "Toowoomba City", postcode: "4350" }],
  Townsville: [{ name: "Townsville City", postcode: "4810" }],
  Cairns: [{ name: "Cairns City", postcode: "4870" }],

  // WA
  Perth: [
    { name: "Perth CBD", postcode: "6000" },
    { name: "Cannington", postcode: "6107" },
    { name: "Mirrabooka", postcode: "6061" },
    { name: "Morley", postcode: "6062" },
    { name: "Victoria Park", postcode: "6100" },
    { name: "Armadale", postcode: "6112" },
  ],
  Fremantle: [{ name: "Fremantle", postcode: "6160" }],
  Joondalup: [{ name: "Joondalup", postcode: "6027" }],
  Mandurah: [{ name: "Mandurah", postcode: "6210" }],
  Bunbury: [{ name: "Bunbury", postcode: "6230" }],

  // SA
  Adelaide: [
    { name: "Adelaide CBD", postcode: "5000" },
    { name: "Salisbury", postcode: "5108" },
    { name: "Mawson Lakes", postcode: "5095" },
    { name: "Norwood", postcode: "5067" },
    { name: "Marion", postcode: "5043" },
    { name: "Modbury", postcode: "5092" },
  ],
  Glenelg: [{ name: "Glenelg", postcode: "5045" }],
  Elizabeth: [{ name: "Elizabeth", postcode: "5112" }],
  "Mount Gambier": [{ name: "Mount Gambier", postcode: "5290" }],

  // TAS
  Hobart: [
    { name: "Hobart CBD", postcode: "7000" },
    { name: "Glenorchy", postcode: "7010" },
    { name: "Sandy Bay", postcode: "7005" },
    { name: "Kingston", postcode: "7050" },
  ],
  Launceston: [{ name: "Launceston", postcode: "7250" }],
  Devonport: [{ name: "Devonport", postcode: "7310" }],
  Burnie: [{ name: "Burnie", postcode: "7320" }],

  // ACT
  Canberra: [
    { name: "Canberra City", postcode: "2601" },
    { name: "Braddon", postcode: "2612" },
    { name: "Dickson", postcode: "2602" },
    { name: "Kingston", postcode: "2604" },
  ],
  Belconnen: [
    { name: "Belconnen", postcode: "2617" },
    { name: "Bruce", postcode: "2617" },
  ],
  Gungahlin: [{ name: "Gungahlin", postcode: "2912" }],
  Woden: [
    { name: "Phillip", postcode: "2606" },
    { name: "Weston Creek", postcode: "2611" },
  ],
  Tuggeranong: [{ name: "Greenway", postcode: "2900" }],

  // NT
  Darwin: [
    { name: "Darwin City", postcode: "0800" },
    { name: "Casuarina", postcode: "0810" },
    { name: "Nightcliff", postcode: "0810" },
  ],
  Palmerston: [{ name: "Palmerston City", postcode: "0830" }],
  "Alice Springs": [{ name: "Alice Springs", postcode: "0870" }],
};

export function getCitiesForState(stateCode) {
  return AU_CITIES_BY_STATE[stateCode] || [];
}

export function getSuburbsForCity(cityName) {
  return AU_SUBURBS_BY_CITY[cityName] || [];
}
