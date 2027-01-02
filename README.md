# MemLeak

Aplikacja do nauki z fiszek: własne, udostępnione i publiczne zestawy, sesje w trybie zwykłym oraz sesje z ustawieniami FSRS.

> Projekt jest w trakcie budowy. Odpowiedzi z sesji FSRS nie są jeszcze zapisywane, bo scheduler nie jest podłączony.

## Technologie

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Prisma ORM 8 i PostgreSQL 18.

## Uruchomienie

Wymagane są Node.js 24 i pusta baza PostgreSQL 18 lub nowsza.

1. Zainstaluj zależności: `npm ci`.
2. Utwórz plik `.env` z adresem bazy:

   ```env
   DATABASE_URL="postgresql://<użytkownik>:<hasło>@localhost:<port>/<nazwa_bazy>"
   ```

3. Zastosuj migracje: `npx prisma db migrate`.
4. Opcjonalnie dodaj dane i konta przykładowe: `npm run db:seed`.
5. Uruchom aplikację: `npm run dev` i otwórz http://localhost:3000.

Szczegóły bazy, kont przykładowych i rozwiązywania problemów opisuje [SEED.md](SEED.md).

## Polecenia

| Polecenie | Działanie |
| --- | --- |
| `npm run dev` | Serwer deweloperski |
| `npm run build` | Build produkcyjny (najpierw generuje kontrakt Prisma) |
| `npm run start` | Uruchomienie builda |
| `npm run lint` | ESLint |
| `npm run typecheck` | Typy TypeScript, także adresów stron |
| `npm test` | Testy jednostkowe |
| `npm run check` | ESLint, typy i testy jednostkowe naraz |
| `npm run test:e2e` | Testy w przeglądarce (Playwright) |
| `npm run contract:emit` | Generowanie `contract.json` i `contract.d.ts` |
| `npm run db:seed` | Dane przykładowe, tylko lokalna baza |

## Struktura

- `src/app` – strony, server actions (`actions`) i endpointy (`api`)
- `src/components` – komponenty; wspólne elementy, takie jak `Button`, `Input` i `Modal`, są w `ui`, a reszta według miejsca: `dashboard`, `editor` (edytor zestawu) i `study` (sesja nauki)
- `src/hooks` – hooki React
- `src/lib` – logika: logowanie, uprawnienia, znajomi, nauka, zdjęcia
- `src/prisma` – kontrakt bazy, klient i seed
- `migrations` – migracje bazy
- `e2e` – testy w przeglądarce
- `scripts` – polecenia sprawdzające projekt
- `uploads` – przesłane zdjęcia (poza gitem, tworzony automatycznie)

## Zmiana schematu bazy

1. Edytuj `src/prisma/contract.prisma`.
2. Uruchom `npx prisma contract emit`.
3. Uruchom `npx prisma migration plan --name <nazwa>` i przejrzyj wynik.
4. Uruchom `npx prisma db migrate`.

## Tryb nauki i gra

To dwie niezależne rzeczy. **Tryb nauki** (Normal, FSRS) wybiera się przy tworzeniu sesji i decyduje on, które słówka i kiedy wracają. **Grę** wybiera się przy każdym „Play”:

- Flashcards: odsłanianie odpowiedzi i samodzielna ocena
- Multiple choice: jedna poprawna i do trzech błędnych odpowiedzi, najpierw z pola „Wrong answers”, potem z innych słówek zestawu
- Type the answer: wpisywanie odpowiedzi

Jedna sesja może mieszać gry, a credity są wspólne. Quizy działają na razie tylko w trybie normalnym. Przy „Play” wybiera się też kierunek: „Prompt → Answer”, „Answer → Prompt” lub „Mixed”. Ostatni wybór pamięta przeglądarka.

Listy gier i kierunków są w `src/lib/study/games.ts`. Odpowiedzi w quizach ocenia serwer, a poprawna nie trafia wcześniej do przeglądarki jako poprawna.

Zasady wpisywania (`src/lib/study/typed-answer.ts`):

- Wielkość liter, interpunkcja i zbędne spacje nie mają znaczenia.
- Brak ogonków i literówki są zaliczane, z pokazaniem poprawnej pisowni. W słowie do 3 liter nie może być literówki, w słowie 4–7 liter może być jedna, a w dłuższym dwie.
- Słowa z cyframi i przeczenia typu „can't” muszą być dokładne.
- Tekst z pola „Wrong answers” lub odpowiedź do innego słówka jest zawsze błędem.
- „I was right” zalicza odpowiedź, której aplikacja nie rozpoznała.

Zakładka „Statistics” w podglądzie zestawu pokazuje wyniki zalogowanej osoby w każdej grze i do 5 najtrudniejszych słówek.

## Tryb normalny

Sesja normalna składa się z podejść. Podejście obejmuje w losowej kolejności słówka z creditem poniżej 3:

- Każde słówko pojawia się w podejściu raz. Dobra odpowiedź daje +1 credit, a zła lub „Don't know” odejmuje 1, w granicach 0–3.
- Nieznane słówko wraca dopiero w następnym podejściu.
- Przerwane podejście można dokończyć później. Słówka dodane do zestawu wchodzą od następnego podejścia.
- Gdy wszystkie słówka mają credit 3, sesja kończy się sama.

Zasady są w `src/lib/study/normal-session.ts`, a zapis w `src/lib/study/normal-session-store.ts`. Tryb normalny nie korzysta z postępu FSRS.

## Testy w przeglądarce

Wymagają Dockera i jednorazowego pobrania przeglądarki testowej:

```bash
npx playwright install --only-shell chromium
```

`npm run test:e2e` buduje aplikację i uruchamia testy z `e2e` na nowej, tymczasowej bazie, którą potem usuwa. Baza z `.env` i katalog `uploads` nie są używane. Jeden plik: `npm run test:e2e -- editor`. Zrzuty ekranu nieudanych testów są w `test-results`.

## Adresy stron

- Edytor: `/edit/<nazwa>-<kod>`
- Sesja: `/study/<nazwa>-<kod>/` i gra: `flashcards`, `multiple-choice` lub `type-answer`. Kierunek inny niż domyślny jest w parametrze: `?direction=reverse` lub `?direction=mixed`.

Zestaw i sesję wskazuje własny losowy kod (`linkCode`, 8 znaków), który nadaje baza. Nazwa zestawu (do 30 znaków) jest tylko dla czytelności: po zmianie tytułu stary link przekierowuje na nowy. Adresy buduj funkcjami z `src/lib/links.ts`.

## Gdy baza nie działa

`src/proxy.ts` przed wczytaniem strony sprawdza połączenie z bazą. Jeśli go nie ma, pod tym samym adresem pojawia się strona „MemLeak is temporarily unavailable” z kodem 503, która sama sprawdza co 30 sekund, czy aplikacja już działa.

- Wynik jest pamiętany przez 2 sekundy, więc baza dostaje najwyżej jedno takie zapytanie na 2 sekundy, niezależnie od ruchu (`src/lib/database`).
- Jeśli baza przestanie działać między sprawdzeniami albo podczas wysyłania innego formularza, pojawia się `src/app/error.tsx`. `npm run dev` pokazuje wtedy także swój szczegółowy błąd.
- Formularze w edytorze zostają wtedy otwarte z całą treścią i wybranymi zdjęciami, więc zapis można powtórzyć (`src/hooks/useSaveForm.ts`).
- Endpointy `/api` nie są sprawdzane i zwracają zwykły błąd.

## Paginacja

Listy zestawów i publiczna biblioteka pobierają z bazy po 6 zestawów (`STUDY_SETS_PER_PAGE` w `src/lib/study/study-set-collections.ts`), a wyszukiwanie działa po stronie serwera. Do nowych list służą `loadPage` z `src/lib/pagination.ts` i komponent `src/components/ui/Pagination.tsx`.

## Import z CSV

W edytorze zestawu przycisk „Import CSV” dodaje pozycje z pliku, do 1000 pozycji i 1 MB. Każdy wiersz to jedna pozycja, a kolumny to kolejno: przód, tył, inne poprawne odpowiedzi, błędne odpowiedzi i wyjaśnienie. Wymagane są tylko dwie pierwsze. Kilka odpowiedzi w jednej kolumnie rozdziela znak `|`. Wiersze z błędami i duplikaty (pozycje identyczne we wszystkich polach) są pomijane, co widać w podglądzie przed importem. Przykład: `public/content-example.csv`.

## Zdjęcia w fiszkach

Każda strona fiszki może mieć jedno zdjęcie JPEG, PNG, WebP lub HEIC do 5 MB. Serwer usuwa z niego metadane, zmniejsza je do 1600 px i zapisuje jako WebP razem z miniaturą. Zdjęcia widzą tylko osoby z dostępem do zestawu.

Opcjonalne ustawienia w `.env`:

| Zmienna | Domyślnie | Znaczenie |
| --- | --- | --- |
| `UPLOADS_DIR` | `uploads` | Katalog ze zdjęciami, względem katalogu projektu lub ścieżka bezwzględna |
| `IMAGE_QUOTA_MB` | `50` | Miejsce na zdjęcia jednego użytkownika, po kompresji |

- Katalog musi leżeć na trwałym dysku lub wolumenie. Na platformach bez trwałego dysku, np. Vercel, trzeba podmienić `src/lib/images/image-storage.ts` na magazyn obiektów.
- Kopię zapasową katalogu rób razem z kopią bazy: baza przechowuje tylko nazwy plików.
- Proxy przed aplikacją musi przepuszczać żądania do 11 MB.

## Limit logowań za proxy

Limit prób logowania jest przechowywany w bazie i korzysta z ostatniego adresu w nagłówku `X-Forwarded-For`. W produkcji aplikacja powinna działać za jednym proxy, które dopisuje lub nadpisuje ten nagłówek. Bez proxy klient może podać w nim dowolny adres.

## Skille Prisma

Pliki w `.claude/skills` generuje `prisma skills sync` podczas `npm install`. Listę agentów, dla których powstają kopie, ustawia `skills.agents` w `prisma.config.ts`.
