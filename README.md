# MemLeak

Aplikacja do nauki z fiszek: własne, udostępnione i publiczne zestawy, sesje w trybie zwykłym oraz powtórki FSRS planowane tak jak w Anki.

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

Każda gra działa w obu trybach. Jedna sesja może mieszać gry, a postęp jest wspólny. Przy „Play” wybiera się też kierunek: „Prompt → Answer”, „Answer → Prompt” lub „Mixed”. Ostatni wybór pamięta przeglądarka.

Listy gier i kierunków są w `src/lib/study/games.ts`. Odpowiedzi w quizach ocenia serwer, a poprawna nie trafia wcześniej do przeglądarki jako poprawna.

Zasady wpisywania (`src/lib/study/typed-answer.ts`):

- Wielkość liter, interpunkcja i zbędne spacje nie mają znaczenia.
- Brak ogonków i literówki są zaliczane, z pokazaniem poprawnej pisowni. W słowie do 3 liter nie może być literówki, w słowie 4–7 liter może być jedna, a w dłuższym dwie.
- Słowa z cyframi i przeczenia typu „can't” muszą być dokładne.
- Tekst z pola „Wrong answers” lub odpowiedź do innego słówka jest zawsze błędem.
- W trybie normalnym „I was right” zalicza odpowiedź, której aplikacja nie rozpoznała. W FSRS wystarczy wybrać inną ocenę niż podpowiedziane Again.

Zakładka „Statistics” w podglądzie zestawu pokazuje wyniki zalogowanej osoby w każdej grze i do 5 najtrudniejszych słówek.

## Tryb normalny

Sesja normalna składa się z podejść. Podejście obejmuje w losowej kolejności słówka z creditem poniżej 3:

- Każde słówko pojawia się w podejściu raz. Dobra odpowiedź daje +1 credit, a zła lub „Don't know” odejmuje 1, w granicach 0–3.
- Nieznane słówko wraca dopiero w następnym podejściu.
- Przerwane podejście można dokończyć później. Słówka dodane do zestawu wchodzą od następnego podejścia.
- Gdy wszystkie słówka mają credit 3, sesja kończy się sama.

Zasady są w `src/lib/study/normal-session.ts`, a zapis w `src/lib/study/normal-session-store.ts`. Tryb normalny nie korzysta z postępu FSRS.

## Jak działa FSRS

FSRS (Free Spaced Repetition Scheduler) planuje powtórki. Dla każdego słówka szacuje, jak szybko je zapominasz, i pokazuje je ponownie wtedy, gdy szansa, że je pamiętasz, spadnie do wybranego poziomu (domyślnie 90%).

MemLeak używa wersji **FSRS-6** z takimi samymi wzorami, parametrami i zasadami kolejki jak Anki 26.11 (biblioteka `fsrs` 6.6.2). Kod jest własny i leży w `src/lib/study/fsrs`. Test `scheduler.test.ts` porównuje go z odpowiedziami nagranymi z prawdziwego Anki.

Spis rozdziału:

1. [Gdzie są dane](#1-gdzie-są-dane)
2. [Trzy liczby opisujące pamięć](#2-trzy-liczby-opisujące-pamięć)
3. [Parametry i wzory](#3-parametry-i-wzory)
4. [Stany słówka i kroki nauki](#4-stany-słówka-i-kroki-nauki)
5. [Od stabilności do terminu](#5-od-stabilności-do-terminu)
6. [Dzień, kolejka i limity](#6-dzień-kolejka-i-limity)
7. [Co się dzieje po ocenie](#7-co-się-dzieje-po-ocenie)
8. [Gry, kierunki, cofanie i anulowanie](#8-gry-kierunki-cofanie-i-anulowanie)
9. [Przykład: jedno słówko krok po kroku](#9-przykład-jedno-słówko-krok-po-kroku)
10. [Wszystkie kolumny FSRS](#10-wszystkie-kolumny-fsrs)
11. [Różnice względem Anki i źródła](#11-różnice-względem-anki-i-źródła)

### 1. Gdzie są dane

Postęp należy do **sesji**, a nie do użytkownika ani zestawu:

```
study_presets ──(wartości formularza)──► study_sessions
                                          │  ustawienia, strefa czasowa, początek dnia
                                          ├── fsrs_cards       obecny stan każdego słówka
                                          ├── fsrs_days        liczniki i rozszerzenie limitu dnia
                                          └── study_attempts   historia wszystkich odpowiedzi
flashcards ──► fsrs_cards, study_attempts
```

| Tabela | Jeden wiersz to | Klucz |
| --- | --- | --- |
| `study_presets` | domyślne ustawienia użytkownika (preset „Default”) | `id` |
| `study_sessions` | jedna sesja; dla FSRS `mode = 'spaced_repetition'` | `id` |
| `fsrs_cards` | pamięć jednego słówka w jednym kierunku | `study_session_id`, `flashcard_id`, `question_side` |
| `fsrs_days` | jeden dzień nauki w sesji | `study_session_id`, `day_starts_at` |
| `study_attempts` | jedna odpowiedź | `id` |

- Słówko bez wiersza w `fsrs_cards` jest **nowe**. Utworzenie sesji ani dodanie słówka do zestawu niczego tam nie zapisuje.
- Jeden użytkownik może mieć jedną aktywną sesję FSRS danego zestawu. Pilnuje tego baza: unikalny indeks `study_sessions_active_fsrs` na (`user_id`, `study_set_id`) obejmuje tylko sesje FSRS z pustym `ended_at`. Sesji normalnych nie ogranicza.
- Przy tworzeniu sesji ustawienia z formularza są kopiowane do `study_sessions.fsrs_settings` (JSON). Późniejsza zmiana presetu nie zmienia trwającej sesji. Ustawienia samej sesji można zmienić w każdej chwili (patrz niżej).
- Usunięcie słówka, zestawu lub konta usuwa powiązane wiersze (klucze obce z `ON DELETE CASCADE`).

Ustawienia w `fsrs_settings`:

| Pole | Domyślnie | Znaczenie |
| --- | --- | --- |
| `desiredRetention` | `0.9` | Szansa przypomnienia, przy której słówko ma wrócić |
| `learningStepsSeconds` | `[60, 600]` | Kroki nauki nowego słówka: 1 i 10 minut |
| `relearningStepsSeconds` | `[600]` | Kroki po zapomnieniu: 10 minut |
| `maximumIntervalDays` | `36500` | Najdłuższy odstęp w dniach |
| `newCardsPerDay` | `20` | Dzienny limit nowych słówek |
| `maximumReviewsPerDay` | `200` | Dzienny limit powtórek |
| `fsrsParameters` | `null` | Własne 21 parametrów; `null` oznacza domyślne |
| `algorithmVersion` | `fsrs-6.6.2` | Wersja, dla której zapisano ustawienia (informacyjnie) |

**Zmiana ustawień trwającej sesji.** Przycisk „Settings” przy sesji na dashboardzie zmienia pierwsze sześć pól `fsrs_settings`. Postęp (`fsrs_cards`), liczniki i rozszerzenie dnia (`fsrs_days`) oraz historia zostają. Działa to jak w Anki z domyślnymi opcjami:

- Limity dzienne obowiązują od razu. Słówka poznane już dzisiaj nadal się liczą, więc po obniżeniu limitu poniżej ich liczby nowe słówka wrócą dopiero jutro.
- Terminy już zapisane w `due_at` się nie zmieniają. Nowe `desiredRetention`, `maximumIntervalDays` i kroki działają od następnej odpowiedzi na dane słówko.
- Jeśli słówko jest na kroku, którego już nie ma, liczy się jak na ostatnim kroku. Gdy usuniesz wszystkie kroki, następna ocena przenosi je zwykle do `review`.

### 2. Trzy liczby opisujące pamięć

- **Stabilność S** (`fsrs_cards.stability`): liczba dni, po której szansa przypomnienia spada do 90%. S = 10 oznacza, że po 10 dniach pamiętasz słówko z prawdopodobieństwem 90%. Zakres: 0,001–36500.
- **Trudność D** (`fsrs_cards.difficulty`): od 1 (łatwe) do 10 (trudne). Im większa, tym wolniej rośnie stabilność.
- **Przypominalność R**: szansa, że pamiętasz słówko w tej chwili. Nie ma jej w bazie, bo zmienia się cały czas. Jest liczona z S i z liczby dni `t` od `fsrs_cards.last_reviewed_at`.

Przykład dla S = 10:

| Dni od powtórki | 0 | 5 | 10 | 20 | 50 | 100 | 365 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R | 100% | 94% | 90% | 85% | 76% | 69% | 57% |

Po każdej odpowiedzi S jest zapisywane z dokładnością do 4 miejsc po przecinku, a D do 3, tak jak w Anki.

### 3. Parametry i wzory

Wzory są w `src/lib/study/fsrs/memory.ts`. Używają 21 parametrów, które autorzy FSRS dopasowali do powtórek wielu osób:

| Parametr | Wartość | Do czego służy |
| --- | --- | --- |
| w0 | 0.212 | Pierwsza stabilność po Again |
| w1 | 1.2931 | Pierwsza stabilność po Hard |
| w2 | 2.3065 | Pierwsza stabilność po Good |
| w3 | 8.2956 | Pierwsza stabilność po Easy |
| w4 | 6.4133 | Pierwsza trudność po Again |
| w5 | 0.8334 | Jak bardzo lepsza pierwsza ocena obniża trudność |
| w6 | 3.0194 | Jak bardzo kolejna ocena zmienia trudność |
| w7 | 0.001 | Siła powolnego powrotu trudności do wartości łatwego słówka |
| w8 | 1.8722 | Ogólne tempo wzrostu stabilności |
| w9 | 0.1666 | Im większa stabilność, tym wolniej rośnie |
| w10 | 0.796 | Im później udana powtórka, tym większy wzrost |
| w11 | 1.4835 | Ogólna wielkość stabilności po zapomnieniu |
| w12 | 0.0614 | Wpływ trudności na stabilność po zapomnieniu |
| w13 | 0.2629 | Wpływ poprzedniej stabilności po zapomnieniu |
| w14 | 1.6483 | Wpływ R na stabilność po zapomnieniu |
| w15 | 0.6014 | Mnożnik wzrostu dla Hard (mniej niż 1) |
| w16 | 1.8729 | Mnożnik wzrostu dla Easy (więcej niż 1) |
| w17 | 0.5425 | Wpływ oceny przy powtórce tego samego dnia |
| w18 | 0.0912 | Przesunięcie tego wpływu |
| w19 | 0.0658 | Im większa stabilność, tym słabszy wpływ powtórki tego samego dnia |
| w20 | 0.1542 | Kształt krzywej zapominania |

We wzorach ocena **G** to liczba: Again = 1, Hard = 2, Good = 3, Easy = 4. Znak `^` to potęga, a `exp(x)` to liczba e do potęgi x.

**Krzywa zapominania.** Stała `F` jest dobrana tak, żeby dla t = S wychodziło dokładnie 90%:

```
F = 0.9^(-1 / w20) - 1          (≈ 0.980)
R(t) = (1 + F * t / S)^(-w20)
```

**Pierwsza ocena nowego słówka:**

```
S = w[G - 1]
D = w4 - exp(w5 * (G - 1)) + 1
```

**Trudność po kolejnej ocenie.** Again i Hard ją zwiększają, Good prawie nie zmienia, Easy zmniejsza. Im bliżej 10, tym mniejsza zmiana:

```
D' = D - w6 * (G - 3) * (10 - D) / 9
D  = w7 * D_easy + (1 - w7) * D'
```

`D_easy` to pierwsza trudność dla Easy ze wzoru wyżej, bez ograniczenia do zakresu 1–10.

**Stabilność po udanej powtórce w innym dniu** (Hard, Good, Easy):

```
wzrost = exp(w8) * (11 - D) * S^(-w9) * (exp((1 - R) * w10) - 1)
         * (w15 dla Hard) * (w16 dla Easy)
S = S * (1 + wzrost)
```

Wynika z tego, że stabilność rośnie najbardziej, gdy słówko jest łatwe (małe D), jeszcze słabo utrwalone (małe S) i przypomniane w ostatniej chwili (małe R).

**Stabilność po zapomnieniu w innym dniu** (Again):

```
S_nowe = w11 * D^(-w12) * ((S + 1)^w13 - 1) * exp((1 - R) * w14)
S = min(S_nowe, S / exp(w17 * w18))
```

Druga linia pilnuje, żeby zapomnienie zawsze zmniejszało stabilność. Nie wraca ona jednak do zera: dobrze utrwalone słówko odzyskuje się szybciej.

**Powtórka tego samego dnia:**

```
zmiana = exp(w17 * (G - 3 + w18)) * S^(-w19)
zmiana = max(zmiana, 1)          dla Hard, Good i Easy
S = S * zmiana
```

Na końcu S i D są ograniczane do swoich zakresów. We wszystkich wzorach po prawej stronie są wartości **sprzed** odpowiedzi.

Liczba dni `t` to różnica numerów dni nauki, a nie doba zegarowa: odpowiedź o 23:00 i następna o 8:00 rano to 1 dzień. Zapisuje ją `study_attempts.elapsed_days`; 0 oznacza ten sam dzień.

### 4. Stany słówka i kroki nauki

`fsrs_cards.state` ma trzy wartości, a brak wiersza to czwarty stan:

| Stan | Znaczenie | `learning_step` | `due_at` |
| --- | --- | --- | --- |
| new (brak wiersza) | Jeszcze niepokazane | – | – |
| `learning` | Pierwsza nauka, krótkie kroki | numer kroku od 0 | dokładna godzina |
| `review` | Nauczone, odstępy w dniach | `null` | początek dnia |
| `relearning` | Zapomniane, ponowne kroki | numer kroku od 0 | dokładna godzina |

```
new ──► learning ──► review ◄──► relearning
 └────── Easy ─────────┘
```

Nowe słówko zachowuje się tak, jakby było w `learning` na kroku 0. `learning` używa `learningStepsSeconds`, a `relearning` używa `relearningStepsSeconds`.

**Oceny w stanach new, learning i relearning:**

| Ocena | Co się dzieje |
| --- | --- |
| Again | Powrót do kroku 0 |
| Hard | Ten sam krok jeszcze raz. Na kroku 0 czas jest średnią kroków 0 i 1, a gdy jest tylko jeden krok, 1,5 raza dłuższy (najwyżej o dzień) |
| Good | Następny krok, a po ostatnim przejście do `review` |
| Easy | Od razu `review` |

Dla kroków `[60, 600]` nowe słówko ma więc przyciski: Again 1 min, Hard 5,5 min (na przycisku `<6m`), Good 10 min, Easy około 8 dni.

**Oceny w stanie review:**

| Ocena | Co się dzieje |
| --- | --- |
| Again | `lapses` + 1 i przejście do `relearning` na krok 0 |
| Hard, Good, Easy | Zostaje w `review` z nowym odstępem |

Szczególne przypadki:

- **Brak kroków** (puste pole w formularzu): słówko idzie od razu do `review`. Jeśli jednak FSRS wyliczy odstęp krótszy niż pół dnia, słówko zostaje w nauce i wraca po tylu sekundach, ile wynika ze wzoru.
- **Krok, który nie mieści się w dzisiejszym dniu**, zamienia się na całe dni. Słówko zostaje w `learning` lub `relearning`, ale `due_at` to początek dnia. Takie słówko liczy się do limitu powtórek.
- **Trudne słówko (leech)**: gdy `lapses` dojdzie do 8, a potem co 4 kolejne (12, 16…), aplikacja radzi dodać wskazówkę, zdjęcie lub przykład. Od 8 pomyłek karta ma etykietę „Hard item”. W odróżnieniu od domyślnego ustawienia Anki słówko nie jest zawieszane.

FSRS liczy S i D po **każdej** odpowiedzi, także w krokach nauki. Kroki decydują tylko o tym, kiedy słówko wróci, dopóki nie trafi do `review`.

### 5. Od stabilności do terminu

**Dokładny odstęp.** To odwrócona krzywa zapominania: po ilu dniach R spadnie do `desiredRetention`:

```
odstęp = S / F * (desiredRetention^(-1 / w20) - 1)
```

Dla 0,9 odstęp jest równy S. Wyższa wartość oznacza częstsze powtórki. Dla S = 10:

| `desiredRetention` | 0.70 | 0.80 | 0.85 | 0.90 | 0.95 | 0.97 |
| --- | --- | --- | --- | --- | --- | --- |
| Odstęp w dniach | 92,9 | 33,2 | 19,1 | 10,0 | 4,0 | 2,2 |

**Kolejność ocen.** W stanie `review` lepsza ocena zawsze daje dłuższy odstęp: Good co najmniej o dzień dłuższy niż Hard, a Easy co najmniej o dzień dłuższy niż Good. Jeśli wyliczony odstęp jest dłuższy niż poprzedni (`scheduled_days`), to nowy termin też musi być dłuższy co najmniej o dzień. Ważniejsze od tych zasad jest tylko `maximumIntervalDays`.

**Rozrzut** (`fuzz.ts`). Słówka poznane razem wracałyby zawsze tego samego dnia, dlatego odstęp jest wybierany z zakresu. Poniżej 2,5 dnia rozrzutu nie ma. Dalej wynosi on 1 dzień oraz 15% części odstępu między 2,5 a 7 dni, 10% części między 7 a 20 dni i 5% części powyżej 20 dni:

| Odstęp | 2 | 3 | 5 | 10 | 20 | 30 | 60 | 100 | 365 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Możliwe dni | 2 | 2–4 | 4–6 | 8–12 | 17–23 | 27–33 | 55–65 | 93–107 | 345–385 |

**Równoważenie dni.** Dla odstępów do 90 dni dzień z tego zakresu nie jest zupełnie losowy. Aplikacja liczy, ile słówek tej sesji ma już termin w każdym z tych dni (`fsrs_cards.due_at`), i nadaje dniom wagi:

```
waga = 1                                   gdy dzień jest pusty
waga = słówka^(-2.15) * dzień^(-3) * k     w pozostałych
```

`k` zmniejsza wagę dni w pobliżu terminu tego samego słówka w drugim kierunku: od prawie zera w tym samym dniu do 1 w odległości 5 dni. Dłuższe odstępy są losowane równomiernie.

**Losowość jest powtarzalna.** Zależy od sesji, słówka, kierunku i liczby odpowiedzi (`repetitions`). Dlatego odświeżenie strony nie losuje od nowa, a przycisk pokazuje ten termin, który zostanie zapisany.

**Termin** (`due.ts`, `fsrs_cards.due_at`):

- Odstęp w dniach kończy się o początku dnia, więc słówko jest dostępne od rana, a nie od godziny poprzedniej odpowiedzi.
- Krok nauki kończy się o dokładnej godzinie, z losowym opóźnieniem do 25% kroku, najwyżej 5 minut. Przycisk pokazuje czas bez opóźnienia.

Znak `<` na przycisku (np. `<10m`) oznacza, że słówko może wrócić wcześniej, gdy nie ma nic innego do nauki.

### 6. Dzień, kolejka i limity

**Dzień nauki** zaczyna się o `study_sessions.day_rollover_hour` (domyślnie o 4:00) w strefie `study_sessions.time_zone`. Strefa pochodzi z przeglądarki w chwili tworzenia sesji. Nauka o 1:00 w nocy należy więc jeszcze do poprzedniego dnia, a zmiana czasu na letni lub zimowy nie przesuwa tej godziny (`day.ts`).

**Kolejka** (`queue.ts`) nie jest zapisana w bazie. Powstaje za każdym razem ze słówek zestawu, `fsrs_cards` i dzisiejszego wiersza `fsrs_days`. Kolejność:

1. Słówka w nauce, których godzina już minęła.
2. Powtórki wymieszane równomiernie z nowymi słówkami.
   - Powtórki: od najdawniejszego terminu, a w obrębie jednego dnia w losowej kolejności.
   - Nowe: w kolejności zestawu. W kierunku Mixed najpierw pytania „Prompt → Answer”.
3. Słówka w nauce z terminem w ciągu najbliższych 20 minut, gdy nie ma nic innego. To samo słówko nie pojawia się dwa razy z rzędu, jeśli w nauce jest jeszcze inne.

Jeśli do następnego kroku zostało więcej niż 20 minut, ekran „Time for a break” mówi, za ile słówko wróci, i sam je pokaże.

**Limity.** Każda odpowiedź zwiększa najwyżej jeden z liczników dnia:

| Odpowiedź na słówko | Licznik w `fsrs_days` |
| --- | --- |
| nowe | `new_studied` + 1 |
| w stanie `review` | `reviews_studied` + 1 |
| w nauce, z krokiem przeniesionym na inny dzień | `reviews_studied` + 1 i `interday_studied` + 1 |
| w nauce, tego samego dnia | żaden |

Ile zostało na dziś:

```
powtórki = maximumReviewsPerDay + extra_reviews - reviews_studied
           + extra_new - new_studied
nowe     = min(newCardsPerDay + extra_new - new_studied,
               powtórki - zaplanowane na dziś powtórki)
```

Nowe słówka zużywają też limit powtórek, tak jak domyślnie w Anki. Dzięki temu przy dużych zaległościach nowe słówka czekają, aż je nadrobisz. Jeśli powtórek jest więcej niż limit, pierwszeństwo mają najdawniejsze.

Limit jest wspólny dla obu kierunków i wszystkich gier w sesji.

**Liczniki New, Learning, Review** nad kartą pokazują, co zostało na dziś. Podkreślony jest rodzaj obecnego słówka. Learning obejmuje słówka dostępne teraz lub w ciągu 20 minut. Te same liczniki są przy sesji na dashboardzie (`/api/study-sessions/[id]/counts`).

**Rozszerzenie limitu.** Gdy dzisiejsza porcja się skończy, a w zestawie czekają jeszcze słówka, ekran „Done for today!” ma jeden przycisk, np. „Study 20 new items more today”. Dodaje on jeszcze jedną dzienną porcję:

```
extra_new     = extra_new + newCardsPerDay
extra_reviews = extra_reviews + maximumReviewsPerDay
```

Można go nacisnąć znowu po wykorzystaniu kolejnej porcji. Następnego dnia `day_starts_at` jest inne, więc powstaje nowy wiersz `fsrs_days` z zerami i obowiązuje zwykły limit. Przycisk pojawia się tylko wtedy, gdy naprawdę coś doda.

### 7. Co się dzieje po ocenie

Server action `rateCardAction` wywołuje `rateCard` z `src/lib/study/fsrs-session-store.ts`. Wszystko dzieje się w jednej transakcji, więc zapisuje się całość albo nic:

1. Blokada słówka i sesji. Druga odpowiedź w tej samej sesji czeka na swoją kolej.
2. Odczyt stanu z `fsrs_cards`. Jeśli `repetitions` jest inne niż w chwili pokazania karty (podwójne kliknięcie, druga karta przeglądarki), nic się nie zapisuje, a użytkownik dostaje następne słówko.
3. Obliczenie `t`, nowych S i D, stanu, kroku i terminu.
4. Zapis wiersza `fsrs_cards` (pierwsza odpowiedź go tworzy).
5. Dodanie wiersza `study_attempts` z oceną oraz stanem przed i po odpowiedzi.
6. Zwiększenie licznika w `fsrs_days`.

Czas odpowiedzi (`response_time_ms`) jest liczony od pokazania pytania i ograniczony do 60 sekund. Algorytm go nie używa.

### 8. Gry, kierunki, cofanie i anulowanie

**Gry.** Harmonogram jest wspólny dla wszystkich gier, a grę można zmieniać w dowolnej chwili. Różni się tylko sposób odpowiadania:

- Flashcards: odsłaniasz odpowiedź i oceniasz się czterema przyciskami.
- Multiple choice i Type the answer: serwer sprawdza odpowiedź, a potem wybierasz ocenę. Po dobrej odpowiedzi podpowiedziane jest Good, a po złej lub „Don't know” Again. Można wybrać inną, np. Hard, gdy odpowiedź była zgadnięta.

Nic się nie zapisuje, dopóki nie wybierzesz oceny. W statystykach za dobrą odpowiedź (`study_attempts.is_correct`) uznaje się każdą ocenę oprócz Again. Kolumna `game` mówi, w której grze padła.

Again wybieraj tylko wtedy, gdy nie pamiętasz. Hard oznacza „pamiętam, ale z trudem”. Używanie Hard zamiast Again zawyża stabilność i za bardzo wydłuża odstępy.

**Kierunki.** „Prompt → Answer” i „Answer → Prompt” to dwie osobne karty, jak karta odwrotna w Anki. Kolumna `question_side` zawiera stronę pokazaną jako pytanie (`front` lub `back`), a każda strona ma własny wiersz `fsrs_cards`. Mixed obejmuje obie.

**Cofanie.** „Undo” (Ctrl+Z lub ⌘Z) cofa ostatnią odpowiedź z dzisiejszego dnia; można je powtarzać. Poprzedni stan pochodzi z kolumn `previous_*` i `*_before` w `study_attempts`. Wiersz `fsrs_cards` wraca do niego (a dla słówka, które było nowe, znika), licznik w `fsrs_days` się zmniejsza, a wiersz `study_attempts` jest usuwany.

**Koniec sesji.** Sesja FSRS nie kończy się sama. Anulowanie usuwa cały jej postęp: wszystkie wiersze `fsrs_cards` i `fsrs_days`. Sama sesja (z `ended_at` i `cancelled_at`) oraz `study_attempts` zostają dla zakładek „History” i „Statistics”. Nowa sesja zaczyna od zera.

**Zmiany w zestawie.** Nowe słówko samo dołącza do sesji jako nowe. Edycja treści nie zmienia postępu, a usunięcie słówka usuwa jego postęp.

### 9. Przykład: jedno słówko krok po kroku

Sesja z ustawieniami domyślnymi, strefa `UTC`, początek dnia o 4:00. W nawiasie jest zakres, z którego rozrzut wybiera dzień; w przykładzie zawsze wypada środek.

| Kiedy | R | Ocena | Stan po | S | D | Odstęp | `due_at` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 10.01, 18:00 | – | Good | `learning`, krok 1 | 2.3065 | 2.118 | 10 min | 10.01, 18:10 |
| 10.01, 18:10 | 100% | Good | `review` | 2.3065 | 2.111 | 2 dni | 12.01, 4:00 |
| 12.01 | 91% | Good | `review` | 10.9713 | 2.104 | 11 dni (9–13) | 23.01, 4:00 |
| 23.01 | 90% | Hard | `review` | 32.2291 | 4.743 | 32 dni (29–36) | 24.02, 4:00 |
| 2.03, 6 dni po terminie | 89% | Again | `relearning`, krok 0 | 2.4506 | 8.257 | 10 min | 2.03, za 10 min |
| 2.03, 10 min później | 100% | Good | `review` | 2.4506 | 8.244 | 2 dni | 4.03, 4:00 |
| 4.03 | 91% | Good | `review` | 5.1519 | 8.231 | 5 dni (4–7) | 9.03, 4:00 |

Obliczenia dla 12.01, czyli S = 2.3065, D = 2.111, t = 2, ocena Good:

```
R      = (1 + 0.980 * 2 / 2.3065)^(-0.1542)                      = 0.9095
wzrost = exp(1.8722) * (11 - 2.111) * 2.3065^(-0.1666)
         * (exp((1 - 0.9095) * 0.796) - 1)                       = 3.757
S      = 2.3065 * (1 + 3.757)                                    = 10.97
D      = 2.111 dla Good zmienia się tylko przez w7               = 2.104
odstęp = S = 10.97, po zaokrągleniu                              = 11 dni
```

Stan w bazie po tej odpowiedzi:

- `fsrs_cards`: `state = review`, `learning_step = null`, `stability = 10.9713`, `difficulty = 2.104`, `scheduled_days = 11`, `due_at = 23.01 4:00`, `repetitions = 3`, `lapses = 0`.
- `study_attempts`, nowy wiersz: `rating = good`, `review_state_before = review`, `review_state_after = review`, `elapsed_days = 2`, `previous_scheduled_days = 2`, `scheduled_days = 11`, `previous_stability = 2.3065`, `stability = 10.9713`, `previous_difficulty = 2.111`, `difficulty = 2.104`.
- `fsrs_days` dla 12.01: `reviews_studied` większe o 1. Dwie odpowiedzi z 10.01 zwiększyły tylko `new_studied` o 1, bo druga była krokiem nauki tego samego dnia.

Po Again 2.03 trudność mocno wzrosła, a `lapses` zmieniło się na 1. Stabilność spadła z 32 do 2,45 dnia, ale nie do 0,212 jak po Again dla nowego słówka.

### 10. Wszystkie kolumny FSRS

**`fsrs_cards`** zapisują `rateCard` i `undoRating`:

| Kolumna | Zawartość | Kto czyta |
| --- | --- | --- |
| `study_session_id`, `flashcard_id`, `question_side` | Klucz | Wszystkie zapytania sesji |
| `state` | `learning`, `review` lub `relearning` | Algorytm, kolejka |
| `learning_step` | Numer kroku od 0, `null` w `review` | Algorytm |
| `stability`, `difficulty` | S i D | Algorytm |
| `due_at` | Termin | Kolejka, równoważenie dni |
| `last_reviewed_at` | Ostatnia odpowiedź | Algorytm (`t`), kolejka |
| `scheduled_days` | Ostatni odstęp w dniach | Algorytm (najmniejszy nowy odstęp) |
| `repetitions` | Liczba odpowiedzi | Ochrona przed podwójnym zapisem, losowość |
| `lapses` | Zapomnienia w stanie `review` | Trudne słówka |

**`fsrs_days`** zapisują `rateCard`, `undoRating` i `extendToday`, a czyta kolejka:

| Kolumna | Zawartość |
| --- | --- |
| `study_session_id`, `day_starts_at` | Klucz; `day_starts_at` to chwila rozpoczęcia dnia |
| `new_studied` | Nowe słówka poznane tego dnia |
| `reviews_studied` | Powtórki, razem z `interday_studied` |
| `interday_studied` | Kroki nauki przeniesione z innego dnia; potrzebne do równego mieszania |
| `extra_new`, `extra_reviews` | Rozszerzenie limitu na ten dzień |

**`study_attempts`** zapisuje `rateCard`, a czytają „Undo” i statystyki. W trybie normalnym wypełnione są tylko wspólne kolumny:

| Kolumna | Zawartość |
| --- | --- |
| `study_session_id`, `flashcard_id`, `game`, `is_correct`, `answered_at` | Wspólne z trybem normalnym |
| `rating` | `again`, `hard`, `good` lub `easy` |
| `question_side` | Strona pokazana jako pytanie |
| `review_state_before`, `review_state_after` | Stan przed i po, także `new` |
| `learning_step_before`, `learning_step_after` | Krok przed i po |
| `elapsed_days` | Dni od poprzedniej odpowiedzi (`t`) |
| `previous_scheduled_days`, `scheduled_days` | Odstęp w dniach przed i po |
| `scheduled_interval_seconds` | Krok w sekundach, `null` dla odstępu w dniach |
| `previous_reviewed_at` | Poprzednia odpowiedź |
| `previous_due_at`, `next_due_at` | Termin przed i po |
| `previous_stability`, `stability` | S przed i po |
| `previous_difficulty`, `difficulty` | D przed i po |
| `response_time_ms` | Czas odpowiedzi, najwyżej 60 000 |

Ta historia wystarczy, żeby w przyszłości dopasować 21 parametrów do konkretnej osoby. Na razie aplikacja tego nie robi.

**`study_sessions`**: `fsrs_settings`, `time_zone` i `day_rollover_hour` zapisuje utworzenie sesji, a czyta każda jej operacja. `study_preset_id` mówi, z jakiego presetu pochodziły wartości formularza.

### 11. Różnice względem Anki i źródła

- Inny generator liczb losowych: z tego samego zakresu może wypaść inny dzień.
- Równoważenie dni liczy słówka jednej sesji, a nie wszystkich talii z tym samym presetem.
- Anki liczy z mniejszą dokładnością (32 bity), więc ostatnia cyfra S i D może się różnić. Przy bardzo długich odstępach może to zmienić termin o dzień.
- Rozszerzenie limitu dodaje naraz porcję nowych i powtórek. W Anki wpisuje się dwie liczby w „Custom Study”.
- Po rozszerzeniu limitu nowe słówka i powtórki mogą być wymieszane w innej kolejności.
- Trudne słówka są tylko oznaczane, a nie zawieszane.
- Nie ma optymalizacji parametrów i zakopywania kart (w Anki domyślnie wyłączone) ani „Easy Days”.

Źródła:

- [The Algorithm](https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm): opis wzorów FSRS przez autorów
- [fsrs-rs](https://github.com/open-spaced-repetition/fsrs-rs): biblioteka używana przez Anki
- [Anki](https://github.com/ankitects/anki) i [Deck Options](https://docs.ankiweb.net/deck-options.html): kolejka, kroki i limity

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
