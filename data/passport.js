// Heritage Passport: where each stamp can be checked in.
// Coordinates are APPROXIMATE (hand-placed near the main entrance / museum building, roughly 100-300 m off),
// good enough for a generous proximity check, not for navigation. Verify on site before printing signage.
// [lat, lon, radius km (default 1.5)]. Museum objects share their museum's location.
window.PASSPORT_SITES = {
  gyeongbokgung: [37.5796, 126.9770], changdeokgung: [37.5794, 126.9910], jongmyo: [37.5744, 126.9942],
  sungnyemun: [37.5600, 126.9752],
  pensive: [37.5240, 126.9803], celadon: [37.5240, 126.9803], moonjar: [37.5240, 126.9803], // National Museum of Korea
  inwang: [37.5240, 126.9803], ssireum: [37.5240, 126.9803],
  hunminjeongeum: [37.5935, 126.9970], // Kansong Art Museum (the book is shown only in special exhibitions)
  bulguksa: [35.7900, 129.3320], seokguram: [35.7950, 129.3490], cheomseongdae: [35.8347, 129.2190],
  daereungwon: [35.8380, 129.2120], wolji: [35.8349, 129.2266], bunhwangsa: [35.8400, 129.2340],
  crown: [35.8295, 129.2280], bell: [35.8295, 129.2280], // Gyeongju National Museum
  woljeonggyo: [35.8290, 129.2180], yangdong: [35.9990, 129.2560],
  yonggungsa: [35.1885, 129.2233], beomeosa: [35.2840, 129.0680], dongnae: [35.2180, 129.0870],
  busantower: [35.1010, 129.0320], jagalchi: [35.0966, 129.0306], yeongdo: [35.0950, 129.0360],
  gamcheon: [35.0975, 129.0106], unmemorial: [35.1275, 129.0970], taejongdae: [35.0530, 129.0870],
  gwangan: [35.1470, 129.1300],
  hallasan: [33.3617, 126.5292, 9], // summit; wide radius so the trailheads count
  seongsan: [33.4580, 126.9425], manjanggul: [33.5280, 126.7710], jusangjeolli: [33.2378, 126.4250],
  jeongbang: [33.2448, 126.5720], yongduam: [33.5160, 126.5120], dolhareubang: [33.4440, 126.6600],
  seongeup: [33.3870, 126.8020], mokgwana: [33.5130, 126.5220], haenyeo: [33.5230, 126.8630],
};
