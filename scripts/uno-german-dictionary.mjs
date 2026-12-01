/**
 * One shared German dictionary fixture (`F6.8`).
 *
 * WHAT THIS IS. The complete German catalogue the verification gates install when they need a second authored locale. It lives in one file so
 * three gates cannot drift into three different German dictionaries, and so every one of them measures the *same* complete set against the same
 * catalogue.
 *
 * WHY IT IS COMPLETE. A partial dictionary is refused by the contract — completeness is the property that makes a silent English substitution
 * impossible — so a fixture that wants a German Page must author every key, exactly as an operator migrating a Site would. Placeholders are
 * preserved verbatim, because a translation that drops or renames one is refused for the same reason.
 */
export const GERMAN_DICTIONARY = {
  "a11y.skipToContent": "Zum Hauptinhalt springen",
  "nav.primary": "Hauptnavigation",
  "language.label": "Sprache",
  "language.name": "Deutsch",
  "language.current": "Aktuelle Sprache",
  "language.preferred": "Ihre frühere Auswahl",
  "carousel.label": "Bildergalerie",
  "carousel.role": "Karussell",
  "carousel.previous": "Vorheriges Bild",
  "carousel.next": "Nächstes Bild",
  "carousel.position": "Bild {index} von {count}",
  "video.activate": "Video von {provider} laden",
  "video.openOn": "Auf {provider} öffnen",
  "video.unload": "Video entladen",
  "video.restricted":
    "Falls der Player nicht startet, kann {provider} die Wiedergabe eingeschränkt haben, eine Anmeldung verlangen, oder das Netzwerk ist nicht erreichbar. Uno kann nicht bestätigen, ob das Video tatsächlich abgespielt wurde.",
  "video.consent":
    "Dieses Video wird von {provider} bereitgestellt. Beim Laden verbindet Ihr Browser sich mit {provider}, der Ihre Adresse und Gerätedaten erhalten kann.",
  "contact.formHeading": "Nachricht senden",
  "contact.labelName": "Name",
  "contact.labelEmail": "E-Mail",
  "contact.labelSubject": "Betreff",
  "contact.labelMessage": "Nachricht",
  "contact.requiredHint": "Erforderlich.",
  "contact.lengthHint": "Bis zu {count} Zeichen.",
  "contact.submit": "Nachricht senden",
  "contact.sending": "Die Nachricht wird jetzt gesendet.",
  "contact.statusInvalid": "Einige Felder benötigen Aufmerksamkeit, bevor dies gesendet werden kann.",
  "contact.summaryHeading": "Diese Felder prüfen",
  "contact.statusOff": "Der Versand ist ausgeschaltet. Nichts von dem, was hier eingegeben wird, wird gesendet oder gespeichert.",
  "contact.statusUnavailable": "Nachrichten sind derzeit nicht möglich. Es wurde nichts gesendet.",
  "contact.statusNotSent": "Diese Nachricht wurde nicht gesendet. Es wurde nichts gespeichert.",
  "contact.statusOfflineAccepted": "Diese Demonstration hat das Formular angenommen, aber keine Nachricht gesendet.",
  "contact.statusProviderAccepted": "Diese Nachricht wurde an den Maildienst übergeben. Der Empfang ist nicht bestätigt.",
  "contact.statusRefused": "Der Maildienst hat diese Nachricht abgelehnt. Es wurde nichts gesendet.",
  "contact.statusAmbiguous": "Das Ergebnis ist unbekannt. Die Nachricht wurde möglicherweise nicht gesendet; bitte versuchen Sie es später erneut.",
  "contact.fieldRequired": "benötigt einen Wert",
  "contact.fieldEmailInvalid": "benötigt eine Adresse der Form name@example.com",
  "contact.fieldTooLong": "ist zu lang",
  "contact.honeypot": "Webseite",
  "contact.labelPhone": "Telefon",
  "notFound.title": "Seite nicht gefunden",
  "notFound.body": "Diese Adresse gehört nicht zur veröffentlichten Website. An ihr ist nichts verfasst, ausgewählt oder ausgeliefert.",
  "notFound.home": "Zur Startseite",
  "error.title": "Diese Seite konnte nicht angezeigt werden",
  "error.body": "Beim Vorbereiten dieser Seite ist etwas fehlgeschlagen. Es wurde nichts geändert.",
  "error.retry": "Erneut versuchen",
  "footer.nav": "Fußzeile",
  "footer.legal": "Rechtliches",
  "footer.contact": "Kontakt",
  "theme.label": "Farbschema",
  "theme.light": "Hell",
  "theme.dark": "Dunkel",
  "theme.auto": "System",
  "business.heading": "Geschäftsangaben",
  "business.hours": "Öffnungszeiten",
  "business.timeZone": "Zeitzone",
  "business.exceptional": "Sonderöffnungszeiten",
  "business.social": "Anderswo",
  "business.locations": "Standorte",
  "business.directions": "Wegbeschreibung",
  "layout.label": "Lesebreite",
  "layout.narrow": "Schmal",
  "layout.wide": "Breit",
  "business.closed": "Geschlossen",
  "error.home": "Zur Startseite",
};
