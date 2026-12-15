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

  eventTitle: "Свадьба Нермины и Алдияра",
  placeName: "Ресторан «Асату»",
  address: "ул. Сарыарка, 22",

  // Ссылка «Построить маршрут». Лучше вставить точную ссылку из 2ГИС / Google Maps.
  mapUrl: "",
};
