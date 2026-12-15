# SoftMC — strona serwera

Statyczna, responsywna strona SoftMC hostowana przez GitHub Pages pod https://softmc.pl. DystryktMC pozostaje osobnym projektem i stroną.

## Pliki

- index.html — baśniowe intro z przyciskiem wejścia i rozbłyskiem kwiatów, strona główna, tryby, ekipa i dynamiczna sekcja aktualności.
- style-v2.css — tła świata i trybów, animacje, dopasowane przyciski i panel.
- script-v2.js — animacja kwiatowego portalu, kopiowanie IP, status serwera i aktualności.
- admin.html — logowanie, formularz ogłoszeń i upload screenów.
- admin-v2.js — obsługa panelu.
- supabase-setup.sql — osobne tabele i reguły bezpieczeństwa SoftMC.
- supabase-config.js — publiczny Project URL oraz anon key; pola są celowo puste do czasu podłączenia.
- assets/server-icon.png — ikona 64×64 z miniprofilu serwera.
- assets/softmc-enchanted-forest.png — pełnoekranowe tło zaczarowanego, blokowego lasu z domkami i kwiatowymi drzewami.
- assets/softmc-axolotl.png — latający przewodnik SoftMC, używany w intro, bohaterze i sklepie.
- assets/survival-plots.jpg, assets/anarchy-practice.jpg i assets/duels-ffa.jpg — osobne grafiki trybów.

## Włączenie panelu

1. Utwórz osobny projekt Supabase dla SoftMC.
2. Uruchom w nim cały plik supabase-setup.sql w SQL Editor.
3. Dodaj konto właściciela przez Authentication → Users. W tabeli softmc_admins dopisz UUID tego konta, korzystając z zapytania z admin-setup.html.
4. Wyłącz publiczną rejestrację kont.
5. W supabase-config.js wpisz wyłącznie Project URL i anon/public key.
6. Zapisz zmiany w repozytorium i otwórz https://softmc.pl/admin.html.

Nie zapisuj w plikach service_role, klucza secret ani hasła do Supabase. Baza używa RLS: anonimowi goście mogą tylko odczytać publiczne wpisy i zdjęcia, a publikować, przesyłać i usuwać treści mogą jedynie zatwierdzeni administratorzy. Dane i pliki SoftMC mają własne tabele i bucket softmc-gallery.

## Publikacja strony

GitHub Pages jest ustawiony na gałąź main, katalog główny root, domena softmc.pl. W DNS pozostaw rekord Minecraft SRV _minecraft._tcp.softmc.pl wskazujący pl11.icehost.pl, port 50084.
