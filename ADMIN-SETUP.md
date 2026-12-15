# Podłączenie panelu SoftMC

Panel ekipy korzysta z osobnego projektu Supabase. Hasła nie są zapisane w kodzie strony. Operacje administracyjne chronią równocześnie lista `softmc_admins`, włączone RLS i wymagane 2FA. Sesja panelu istnieje tylko w pamięci bieżącej karty.

1. Utwórz osobny projekt Supabase dla SoftMC.
2. Uruchom całą zawartość `supabase-setup.sql` w SQL Editor. Przy istniejącym projekcie uruchom zaktualizowany skrypt ponownie, żeby wymusić 2FA w funkcji dostępu.
3. W Authentication → Users utwórz konto właściciela i dodaj jego UUID do `public.softmc_admins`:
   `insert into public.softmc_admins (user_id) values ('UUID-TWOJEGO-KONTA');`
4. Wyłącz publiczną rejestrację nowych użytkowników. Konta ekipy twórz ręcznie i dopisuj do `softmc_admins` tylko wtedy, gdy dana osoba ma mieć dostęp.
5. W Project Settings → API skopiuj Project URL i anon/public key. Wpisz je do `supabase-config.js`. Nigdy nie używaj klucza `service_role`, `secret` ani hasła do bazy.
6. Właściciel powinien zalogować się ze swojego zaufanego urządzenia i od razu skonfigurować aplikację uwierzytelniającą. Każde następne logowanie wymaga kodu 2FA. Nie wysyłaj nikomu hasła ani klucza z aplikacji.
7. Zachowaj bezpośredni adres panelu prywatnie. Na publicznej stronie nie ma linku do panelu. Sam adres nie jest zabezpieczeniem — dostęp nadal wymaga hasła, konta na allowliście i 2FA.

Ogłoszenia i screeny są przechowywane osobno od DystryktMC. Publicznie można odczytać tylko opublikowane wpisy i zdjęcia; dodawanie, zmiana i usuwanie wymagają zalogowanego administratora z 2FA.
