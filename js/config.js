/**
 * Настройки приглашения.
 *
 * rsvpEndpoint — адрес веб-приложения Google Apps Script, куда уходят ответы анкеты
 *   (инструкция в README.md, код — в google-apps-script/Code.gs).
 *   Пока адрес пустой, ответы сохраняются только в браузере гостя (режим разработки).
 */
window.WEDDING_CONFIG = {
  rsvpEndpoint: "https://script.google.com/macros/s/AKfycbyCexhGctYzp03U2CSuol1qesD9o0LgH6TRXsSQRa0HKntXSbLcJodnt8y0Z_EqF3eaiQ/exec",

  // Начало сбора гостей. Казахстан: UTC+5.
  eventStart: "2027-01-07T16:00:00+05:00",
  eventEnd: "2027-01-07T23:00:00+05:00",

  eventTitle: "Свадьба Алдияра и Нермины",
  placeName: "Ресторан «Асату»",
  address: "ул. Сарыарка, 22",

  // «Построить маршрут»: маршрут в 2ГИС от текущего местоположения гостя до ресторана Asatu
  // (Астана, пр. Сарыарка, 22). Пустая первая точка = «Откуда: моё местоположение».
  mapUrl: "https://2gis.kz/astana/directions/points/%7C71.409225%2C51.166765%3B70000001098578641",
};
