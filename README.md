# SoftMC — strona serwera

Statyczna, responsywna strona SoftMC hostowana przez GitHub Pages pod https://softmc.pl. DystryktMC pozostaje osobnym projektem i stroną.

## Pliki

- index.html — baśniowe intro z przyciskiem wejścia i rozbłyskiem kwiatów, strona główna, tryby, ekipa i dynamiczna sekcja aktualności.
- style-v2.css — tła świata i trybów, animacje, dopasowane przyciski i panel.
- script-v2.js — animacja kwiatowego portalu, kopiowanie IP, status serwera i aktualności.
- Panel ekipy — osobna strona bez odnośnika w publicznym menu; dostęp chronią Supabase Auth, lista administratorów, RLS i obowiązkowe 2FA.
- admin-v2.js — obsługa panelu.
- supabase-setup.sql — osobne tabele i reguły bezpieczeństwa SoftMC.
- supabase-config.js — publiczny Project URL oraz anon key; pola są celowo puste do czasu podłączenia.
- assets/server-icon.png — ikona 64×64 z miniprofilu serwera.
- assets/softmc-enchanted-forest.png — pełnoekranowe tło zaczarowanego, blokowego lasu z domkami i kwiatowymi drzewami.
- assets/softmc-axolotl.png — latający przewodnik SoftMC, używany w intro, bohaterze i sklepie.
- assets/survival-plots.jpg, assets/anarchy-practice.jpg i assets/duels-ffa.jpg — osobne grafiki trybów.

## Włączenie panelu

1. Utwórz osobny projekt Supabase dla SoftMC.
2. Uruchom cały plik supabase-setup.sql w SQL Editor. Przy istniejącym projekcie uruchom zaktualizowany skrypt ponownie, aby włączyć wymagane 2FA w regułach dostępu.
3. Dodaj konto właściciela przez Authentication → Users i dopisz jego UUID do `softmc_admins`.
4. Wyłącz publiczną rejestrację. Twórz konta ręcznie i dodawaj do listy tylko osoby, które mają mieć dostęp.
5. W `supabase-config.js` wpisz wyłącznie Project URL i anon/public key.
6. Właściciel loguje się ze swojego zaufanego urządzenia i od razu konfiguruje aplikację uwierzytelniającą. Każde logowanie do panelu wymaga hasła i kodu 2FA.
7. Zachowaj bezpośredni adres panelu prywatnie. Na stronie SoftMC nie ma odnośnika do panelu.

Nie zapisuj w plikach `service_role`, klucza `secret` ani hasła do Supabase. Anonimowi goście mogą tylko odczytać publiczne wpisy i zdjęcia. Zapis, upload i usuwanie wymaga zatwierdzonego administratora oraz sesji 2FA (`aal2`). Dane i pliki SoftMC mają własne tabele i bucket `softmc-gallery`. Sesja panelu jest przechowywana w pamięci karty, nie w trwałym magazynie przeglądarki.

## Publikacja strony

GitHub Pages jest ustawiony na gałąź main, katalog główny root, domena softmc.pl. W DNS pozostaw rekord Minecraft SRV _minecraft._tcp.softmc.pl wskazujący pl11.icehost.pl, port 50084.
