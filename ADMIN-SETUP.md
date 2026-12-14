# Podłączenie panelu SoftMC

Panel /admin.html używa Supabase Auth, Postgres i Storage. Nie przechowuje haseł w kodzie strony. Uprawnienia do zapisu wymuszają polityki Row Level Security z supabase-setup.sql.

1. Utwórz osobny bezpłatny projekt Supabase dla SoftMC.
2. Uruchom całą zawartość supabase-setup.sql w SQL Editor.
3. W Authentication → Users utwórz konto właściciela.
4. Skopiuj UUID tego konta. Uruchom w SQL Editor:
   insert into public.softmc_admins (user_id) values ('UUID-TWOJEGO-KONTA');
5. Wyłącz publiczne rejestrowanie nowych użytkowników.
6. W Project Settings → API skopiuj Project URL i anon/public key. Wpisz je do supabase-config.js. Nie używaj service_role ani secret key.
7. Zapisz plik w repozytorium. Zaloguj się na https://softmc.pl/admin.html.

W panelu można publikować ogłoszenia oraz wysyłać JPG, PNG i WebP do 8 MB. Opublikowane treści i screeny pojawiają się w sekcji Aktualności na dole strony. Baza, tabele oraz magazyn softmc-gallery są odrębne od DystryktMC.
