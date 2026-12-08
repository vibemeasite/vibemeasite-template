// BSA Phase 27 Area 7 (US-VMAS-TRAVEL-17, template v71) — fixed UI strings of
// the paid trip booking form (public/trip-book.js) and the /trip-booked page.
// {n}, {email}, {trip} are placeholders. Unknown locales fall back to English.

export interface TripBookStrings {
  formTitle: string;
  from: string;
  perPerson: string;
  perBooking: string;
  depositNote: string;
  seatsLeft: string;
  soldOut: string;
  leadName: string;
  leadEmail: string;
  emailHint: string;
  phone: string;
  travellers: string;
  traveller: string;
  name: string;
  optionalEmail: string;
  otherEmailHint: string;
  total: string;
  payNow: string;
  pay: string;
  paying: string;
  secure: string;
  cancel: string;
  errName: string;
  errEmail: string;
  errTraveller: string;
  errSoldOut: string;
  errSeats: string;
  errClosed: string;
  errPayments: string;
  errRate: string;
  errGeneric: string;
  // /trip-booked
  okTitle: string;
  okBody: string;
  okNext: string;
  okSteps: string[];
  okReceipt: string;
  startOpens: string;
  paid: string;
  deposit: string;
  tripTotal: string;
  seats: string;
  openTrip: string;
  pendingTitle: string;
  pendingBody: string;
  expiredTitle: string;
  expiredBody: string;
  soldTitle: string;
  soldBody: string;
  notFound: string;
}

const EN: TripBookStrings = {
  formTitle: "Book this trip",
  from: "Price",
  perPerson: "per person",
  perBooking: "per booking",
  depositNote: "Pay a deposit of {amount} now; the rest is paid later.",
  seatsLeft: "Seats left: {n}",
  soldOut: "Sold out",
  leadName: "Your full name",
  leadEmail: "Email",
  emailHint: "This email becomes your trip registration: after payment you sign in with it on the trip page (Start → email → code).",
  phone: "Phone (optional)",
  travellers: "Number of travellers",
  traveller: "Traveller {n}",
  name: "Name",
  optionalEmail: "Email (optional)",
  otherEmailHint: "With an email they can open the trip on their own phone; without one they share yours.",
  total: "Total",
  payNow: "To pay now",
  pay: "Continue to payment",
  paying: "Opening the secure payment page…",
  secure: "You'll pay on a secure payment page. Your seats are held for 20 minutes.",
  cancel: "Cancel",
  errName: "Please enter your name.",
  errEmail: "Please enter a valid email address.",
  errTraveller: "Please enter a name for every traveller (and check their emails).",
  errSoldOut: "Sorry, this trip is sold out.",
  errSeats: "There aren't enough seats left for that many travellers.",
  errClosed: "Booking for this trip is closed.",
  errPayments: "Online payment isn't available right now — please contact us to book.",
  errRate: "Too many attempts — please wait a few minutes and try again.",
  errGeneric: "Something went wrong. Please try again.",
  okTitle: "You're booked!",
  okBody: "Payment received. {email} is now registered for {trip}.",
  okNext: "What's next",
  okSteps: [
    "Open the trip page and tap Start.",
    "Enter {email} and the 6-digit code we email you.",
    "Download the trip before you leave — it then works without internet.",
  ],
  okReceipt: "A receipt with these steps is on its way to your email.",
  startOpens: "Start opens on {date} (a few days before the trip) — sign in then.",
  paid: "Paid",
  deposit: "Deposit paid",
  tripTotal: "Trip total",
  seats: "Travellers",
  openTrip: "Open the trip page",
  pendingTitle: "Confirming your payment…",
  pendingBody: "This usually takes a few seconds. This page updates by itself.",
  expiredTitle: "Payment not completed",
  expiredBody: "The payment wasn't completed in time, so the seats were released. You can book again on the trip page.",
  soldTitle: "Sorry — the trip sold out",
  soldBody: "Your payment arrived after the last seats were taken, so it has been refunded in full.",
  notFound: "We couldn't find this booking.",
};

const TABLE: Record<string, Partial<TripBookStrings>> = {
  en: EN,
  uk: {
    formTitle: "Забронювати поїздку",
    from: "Ціна",
    perPerson: "з особи",
    perBooking: "за бронювання",
    depositNote: "Зараз сплачується завдаток {amount}, решта — пізніше.",
    seatsLeft: "Залишилось місць: {n}",
    soldOut: "Місць немає",
    leadName: "Ваше ім'я та прізвище",
    leadEmail: "Електронна пошта",
    emailHint: "Ця адреса стає вашою реєстрацією на поїздку: після оплати ви входите з нею на сторінці поїздки (Почати → пошта → код).",
    phone: "Телефон (необов'язково)",
    travellers: "Кількість учасників",
    traveller: "Учасник {n}",
    name: "Ім'я",
    optionalEmail: "Пошта (необов'язково)",
    otherEmailHint: "З поштою учасник відкриє поїздку на власному телефоні; без неї — користується вашим.",
    total: "Разом",
    payNow: "До сплати зараз",
    pay: "Перейти до оплати",
    paying: "Відкриваємо захищену сторінку оплати…",
    secure: "Оплата — на захищеній сторінці. Місця тримаємо для вас 20 хвилин.",
    cancel: "Скасувати",
    errName: "Вкажіть ваше ім'я.",
    errEmail: "Вкажіть правильну електронну адресу.",
    errTraveller: "Вкажіть ім'я кожного учасника (і перевірте їхні адреси).",
    errSoldOut: "На жаль, місць на цю поїздку більше немає.",
    errSeats: "Вільних місць менше, ніж учасників.",
    errClosed: "Бронювання цієї поїздки закрите.",
    errPayments: "Онлайн-оплата зараз недоступна — зв'яжіться з нами, щоб забронювати.",
    errRate: "Забагато спроб — зачекайте кілька хвилин.",
    errGeneric: "Щось пішло не так. Спробуйте ще раз.",
    okTitle: "Бронювання підтверджено!",
    okBody: "Оплату отримано. {email} зареєстровано на поїздку «{trip}».",
    okNext: "Що далі",
    okSteps: [
      "Відкрийте сторінку поїздки й натисніть «Почати».",
      "Введіть {email} і 6-значний код із листа.",
      "Завантажте поїздку до виїзду — далі вона працює без інтернету.",
    ],
    okReceipt: "Квитанцію з цими кроками надіслано на вашу пошту.",
    startOpens: "Кнопка «Почати» стане доступною {date} (за кілька днів до поїздки) — тоді й увійдете.",
    paid: "Сплачено",
    deposit: "Сплачено завдаток",
    tripTotal: "Вартість поїздки",
    seats: "Учасників",
    openTrip: "Відкрити сторінку поїздки",
    pendingTitle: "Підтверджуємо оплату…",
    pendingBody: "Зазвичай це кілька секунд. Сторінка оновиться сама.",
    expiredTitle: "Оплату не завершено",
    expiredBody: "Оплату не було завершено вчасно, тому місця звільнено. Забронювати можна знову на сторінці поїздки.",
    soldTitle: "На жаль, місця закінчились",
    soldBody: "Ваша оплата надійшла після того, як останні місця зайняли, тому її повністю повернено.",
    notFound: "Не вдалося знайти це бронювання.",
  },
  ru: {
    formTitle: "Забронировать поездку",
    from: "Цена",
    perPerson: "с человека",
    perBooking: "за бронирование",
    depositNote: "Сейчас оплачивается задаток {amount}, остальное — позже.",
    seatsLeft: "Осталось мест: {n}",
    soldOut: "Мест нет",
    leadName: "Ваше имя и фамилия",
    leadEmail: "Электронная почта",
    emailHint: "Этот адрес становится вашей регистрацией на поездку: после оплаты вы входите с ним на странице поездки (Начать → почта → код).",
    phone: "Телефон (необязательно)",
    travellers: "Количество участников",
    traveller: "Участник {n}",
    name: "Имя",
    optionalEmail: "Почта (необязательно)",
    otherEmailHint: "С почтой участник откроет поездку на своём телефоне; без неё — пользуется вашим.",
    total: "Итого",
    payNow: "К оплате сейчас",
    pay: "Перейти к оплате",
    paying: "Открываем защищённую страницу оплаты…",
    secure: "Оплата — на защищённой странице. Места держим для вас 20 минут.",
    cancel: "Отмена",
    errName: "Укажите ваше имя.",
    errEmail: "Укажите правильный адрес электронной почты.",
    errTraveller: "Укажите имя каждого участника (и проверьте их адреса).",
    errSoldOut: "К сожалению, мест на эту поездку больше нет.",
    errSeats: "Свободных мест меньше, чем участников.",
    errClosed: "Бронирование этой поездки закрыто.",
    errPayments: "Онлайн-оплата сейчас недоступна — свяжитесь с нами, чтобы забронировать.",
    errRate: "Слишком много попыток — подождите несколько минут.",
    errGeneric: "Что-то пошло не так. Попробуйте ещё раз.",
    okTitle: "Бронирование подтверждено!",
    okBody: "Оплата получена. {email} зарегистрирован(а) на поездку «{trip}».",
    okNext: "Что дальше",
    okSteps: [
      "Откройте страницу поездки и нажмите «Начать».",
      "Введите {email} и 6-значный код из письма.",
      "Скачайте поездку до отъезда — дальше она работает без интернета.",
    ],
    okReceipt: "Квитанция с этими шагами отправлена на вашу почту.",
    startOpens: "Кнопка «Начать» станет доступна {date} (за несколько дней до поездки) — тогда и войдёте.",
    paid: "Оплачено",
    deposit: "Оплачен задаток",
    tripTotal: "Стоимость поездки",
    seats: "Участников",
    openTrip: "Открыть страницу поездки",
    pendingTitle: "Подтверждаем оплату…",
    pendingBody: "Обычно это несколько секунд. Страница обновится сама.",
    expiredTitle: "Оплата не завершена",
    expiredBody: "Оплата не была завершена вовремя, поэтому места освобождены. Забронировать можно снова на странице поездки.",
    soldTitle: "К сожалению, места закончились",
    soldBody: "Ваша оплата пришла после того, как последние места заняли, поэтому она полностью возвращена.",
    notFound: "Не удалось найти это бронирование.",
  },
  fr: {
    formTitle: "Réserver ce voyage",
    from: "Prix",
    perPerson: "par personne",
    perBooking: "par réservation",
    depositNote: "Payez un acompte de {amount} maintenant; le reste plus tard.",
    seatsLeft: "Places restantes : {n}",
    soldOut: "Complet",
    leadName: "Votre nom complet",
    leadEmail: "Courriel",
    emailHint: "Ce courriel devient votre inscription au voyage : après le paiement, vous vous connectez avec lui sur la page du voyage (Commencer → courriel → code).",
    phone: "Téléphone (facultatif)",
    travellers: "Nombre de voyageurs",
    traveller: "Voyageur {n}",
    name: "Nom",
    optionalEmail: "Courriel (facultatif)",
    otherEmailHint: "Avec un courriel, la personne ouvre le voyage sur son propre téléphone; sinon elle utilise le vôtre.",
    total: "Total",
    payNow: "À payer maintenant",
    pay: "Passer au paiement",
    paying: "Ouverture de la page de paiement sécurisée…",
    secure: "Vous payez sur une page sécurisée. Vos places sont réservées 20 minutes.",
    cancel: "Annuler",
    errName: "Veuillez entrer votre nom.",
    errEmail: "Veuillez entrer une adresse courriel valide.",
    errTraveller: "Entrez le nom de chaque voyageur (et vérifiez leurs courriels).",
    errSoldOut: "Désolé, ce voyage est complet.",
    errSeats: "Il ne reste pas assez de places pour autant de voyageurs.",
    errClosed: "Les réservations pour ce voyage sont fermées.",
    errPayments: "Le paiement en ligne n'est pas disponible pour le moment — contactez-nous pour réserver.",
    errRate: "Trop d'essais — attendez quelques minutes.",
    errGeneric: "Une erreur est survenue. Veuillez réessayer.",
    okTitle: "C'est réservé!",
    okBody: "Paiement reçu. {email} est maintenant inscrit(e) au voyage « {trip} ».",
    okNext: "La suite",
    okSteps: [
      "Ouvrez la page du voyage et touchez Commencer.",
      "Entrez {email} et le code à 6 chiffres reçu par courriel.",
      "Téléchargez le voyage avant de partir : il fonctionne ensuite sans Internet.",
    ],
    okReceipt: "Un reçu avec ces étapes vous a été envoyé par courriel.",
    startOpens: "Le bouton Commencer s'ouvre le {date} (quelques jours avant le voyage) — connectez-vous à ce moment-là.",
    paid: "Payé",
    deposit: "Acompte payé",
    tripTotal: "Total du voyage",
    seats: "Voyageurs",
    openTrip: "Ouvrir la page du voyage",
    pendingTitle: "Confirmation du paiement…",
    pendingBody: "Cela prend habituellement quelques secondes. La page se met à jour toute seule.",
    expiredTitle: "Paiement non complété",
    expiredBody: "Le paiement n'a pas été complété à temps; les places ont été libérées. Vous pouvez réserver de nouveau sur la page du voyage.",
    soldTitle: "Désolé — le voyage est complet",
    soldBody: "Votre paiement est arrivé après la vente des dernières places; il a été entièrement remboursé.",
    notFound: "Réservation introuvable.",
  },
  es: {
    formTitle: "Reservar este viaje",
    from: "Precio",
    perPerson: "por persona",
    perBooking: "por reserva",
    depositNote: "Paga ahora un depósito de {amount}; el resto, más tarde.",
    seatsLeft: "Plazas libres: {n}",
    soldOut: "Completo",
    leadName: "Tu nombre completo",
    leadEmail: "Correo electrónico",
    emailHint: "Este correo será tu inscripción en el viaje: tras el pago, entras con él en la página del viaje (Empezar → correo → código).",
    phone: "Teléfono (opcional)",
    travellers: "Número de viajeros",
    traveller: "Viajero {n}",
    name: "Nombre",
    optionalEmail: "Correo (opcional)",
    otherEmailHint: "Con correo, abre el viaje en su propio teléfono; sin él, usa el tuyo.",
    total: "Total",
    payNow: "A pagar ahora",
    pay: "Continuar al pago",
    paying: "Abriendo la página de pago segura…",
    secure: "Pagarás en una página segura. Tus plazas quedan reservadas 20 minutos.",
    cancel: "Cancelar",
    errName: "Escribe tu nombre.",
    errEmail: "Escribe un correo electrónico válido.",
    errTraveller: "Escribe el nombre de cada viajero (y revisa sus correos).",
    errSoldOut: "Lo sentimos, este viaje está completo.",
    errSeats: "No quedan plazas suficientes para tantos viajeros.",
    errClosed: "Las reservas para este viaje están cerradas.",
    errPayments: "El pago en línea no está disponible ahora; contáctanos para reservar.",
    errRate: "Demasiados intentos; espera unos minutos.",
    errGeneric: "Algo salió mal. Inténtalo de nuevo.",
    okTitle: "¡Reserva confirmada!",
    okBody: "Pago recibido. {email} ya está inscrito en «{trip}».",
    okNext: "Siguientes pasos",
    okSteps: [
      "Abre la página del viaje y toca Empezar.",
      "Escribe {email} y el código de 6 dígitos que te enviamos.",
      "Descarga el viaje antes de salir: después funciona sin internet.",
    ],
    okReceipt: "Te hemos enviado un recibo con estos pasos.",
    startOpens: "El botón Empezar se abre el {date} (unos días antes del viaje); entra entonces.",
    paid: "Pagado",
    deposit: "Depósito pagado",
    tripTotal: "Total del viaje",
    seats: "Viajeros",
    openTrip: "Abrir la página del viaje",
    pendingTitle: "Confirmando tu pago…",
    pendingBody: "Suele tardar unos segundos. La página se actualiza sola.",
    expiredTitle: "Pago no completado",
    expiredBody: "El pago no se completó a tiempo, así que las plazas se liberaron. Puedes reservar de nuevo en la página del viaje.",
    soldTitle: "Lo sentimos: el viaje se completó",
    soldBody: "Tu pago llegó después de venderse las últimas plazas, así que se ha reembolsado íntegramente.",
    notFound: "No encontramos esta reserva.",
  },
};

export function tripBookStrings(locale: string): TripBookStrings {
  const base = (locale || "en").toLowerCase().split("-")[0];
  return { ...EN, ...(TABLE[base] ?? {}) };
}
