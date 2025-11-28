# Pronađi Najbliže Lokacije - GIS Aplikacija

**AJweb Geographical Information System**

Aplikacija za pronalaženje najbližih lokacija (restorani, bolnice, apoteke, benzinske pumpe, kazina) sa prikazom rute do odabrane destinacije.

---

## Tim

- Andrej Janović
- Stevan Perović
- Luka Vuković

---

## Opis Projekta

Ovo je web aplikacija bazirana na GIS-u (Geographical Information System) koja omogućava korisnicima da:

1. **Pronađu svoju trenutnu lokaciju** koristeći browser geolokaciju
2. **Pretražuju različite kategorije mesta** u okolini:
   - Otvorene restorane, kafiće, barove i brzu hranu
   - Bolnice
   - Apoteke
   - Benzinske pumpe
   - Kazina
3. **Vide rezultate na interaktivnoj mapi** sa markerima
4. **Dobiju navigaciju do odabrane lokacije** preko Google Maps-a
5. **Prilagode radius pretrage** (1-50 km)

---

## Tehnologije

### Frontend
- **HTML5** - struktura aplikacije
- **CSS3** - stilizacija i responsive dizajn
- **JavaScript (ES6+)** - logika aplikacije

### Biblioteke i API-ji
- **Leaflet.js** (v1.9.4) - interaktivne mape
- **Leaflet Routing Machine** (v3.2.12) - prikaz ruta
- **OpenStreetMap** - besplatni tile server za mape
- **Overpass API** - preuzimanje podataka iz OpenStreetMap baze
- **Geolocation API** - detekcija korisničke lokacije
- **Google Maps** - navigacija do destinacije

---

## Kako Radi Aplikacija

### 1. Inicijalizacija Mape
Prilikom učitavanja stranice, Leaflet inicijalizuje mapu centriranu na Kotor (42.4247, 18.7712) sa zoom nivoom 13.

### 2. Pronalaženje Lokacije
Korisnik klikne na **"Pronađi Moju Lokaciju"** dugme:
- Aplikacija traži dozvolu za pristup lokaciji
- Browser Geolocation API vraća koordinate (latitude, longitude)
- Mapa se centrira na korisničku poziciju
- Prikazuje se marker sa pulsujućim efektom na korisničkoj lokaciji
- Aktiviraju se dugmad za pretragu kategorija

### 3. Pretraga po Kategorijama
Kada korisnik klikne na jednu od kategorija:
- Šalje se Overpass API query sa parametrima:
  - Radius pretrage (podrazumevano 2km)
  - Koordinate korisnika
  - Tip lokacije (amenity tag)
- API vraća sve lokacije u radijusu
- **Za restorane/kafiće**: Filtriraju se samo trenutno otvorena mesta
- Rezultati se sortiraju po udaljenosti

### 4. Prikaz Rezultata
- Svaka lokacija dobija marker na mapi sa brojem
- Lista rezultata se prikazuje sa detaljima:
  - Naziv lokacije
  - Udaljenost u kilometrima
  - Radno vreme (ako je dostupno)
  - Telefon, website, tip kuhinje...
- Klikom na marker ili dugme **"Prikaži rutu"**:
  - Otvara se Google Maps u novom tabu sa navigacijom
  - Na mapi se prikazuje ruta sa procenjenom udaljenošću i vremenom

### 5. Kalkulacija Udaljenosti
Aplikacija koristi **Haversine formulu** za računanje udaljenosti između dve tačke na Zemlji:
```javascript
R = 6371 km (poluprečnik Zemlje)
dLat = razlika latituda
dLon = razlika longituda
a = sin²(dLat/2) + cos(lat1) * cos(lat2) * sin²(dLon/2)
c = 2 * atan2(√a, √(1-a))
distance = R * c
```

### 6. Provera Radnog Vremena
Za restorane i kafiće, aplikacija parsira `opening_hours` tag:
- Podržava formate kao: `Mo-Fr 08:00-20:00`, `24/7`, itd.
- Proverava da li je trenutni dan i vreme unutar radnog vremena
- Filtrira samo otvorene lokale

---

## Instalacija i Pokretanje

### Preduslovi
- **Web browser** (Chrome, Firefox, Safari, Edge)
- **Internet konekcija** (za učitavanje mapa i podataka)
- **HTTPS ili localhost** (za Geolocation API)

### Koraci za Pokretanje

#### 1. Preuzimanje Projekta
```bash
git clone <repository-url>
cd ProjekatGIS
```

#### 2. Pokretanje Aplikacije

**Opcija A: Direktno otvaranje HTML fajla**
```bash
# Jednostavno otvori index.html u browseru
open index.html  # macOS
start index.html # Windows
xdg-open index.html # Linux
```

**Opcija B: Lokalni Server (Preporučeno)**

**Korišćenje Node.js (http-server):**
```bash
npx http-server -p 8000
```

**Korišćenje Live Server (VS Code/PhpStorm ekstenzija):**
- Instaliraj "Live Server" ekstenziju
- Desni klik na `index.html`
- Klikni na "Open with Live Server"

#### 3. Otvaranje u Browseru
```
http://localhost:8000
```

---

## Korišćenje Aplikacije

### Korak po Korak

1. **Otvori aplikaciju** u browseru
2. **Dozvoli pristup lokaciji** kada browser zatraži
3. **Klikni na "Pronađi Moju Lokaciju"**
4. **Pričekaj** da se mapa centrira na tvoju poziciju
5. **(Opciono) Podesi radius pretrage** (podrazumevano 2km)
6. **Klikni na jednu od kategorija**:
   - Otvoreni Lokali
   - Bolnice
   - Apoteke
   - Benzinske Pumpe
   - Kazina
7. **Pregledaj rezultate** na mapi i u listi
8. **Klikni "Prikaži rutu"** za navigaciju do željene lokacije

---

## Struktura Projekta

```
ProjekatGIS/
│
├── index.html          # Glavna HTML stranica
├── app.js              # JavaScript logika aplikacije
├── style.css           # CSS stilovi
├── logo.jpeg           # AJweb logo
└── README.md           # Dokumentacija (ovaj fajl)
```

---

## Funkcionalnosti

### Implementirane
- Detekcija korisničke lokacije
- Pretraga 5 različitih kategorija lokacija
- Prikaz rezultata na interaktivnoj mapi
- Sortiranje po udaljenosti
- Filtriranje otvorenih lokala prema radnom vremenu
- Prilagodljiv radius pretrage (1-50 km)
- Detaljne informacije o svakoj lokaciji
- Navigacija preko Google Maps
- Prikaz rute na Leaflet mapi sa alternativama
- Responsive dizajn
- Lista rezultata sa detaljima

### Overpass API Queries
Aplikacija koristi različite tagove za svaku kategoriju:

**Restorani/Lokali:**
- `amenity=restaurant`
- `amenity=cafe`
- `amenity=bar`
- `amenity=fast_food`
- `amenity=pub`

**Bolnice:**
- `amenity=hospital`
- `healthcare=hospital`

**Apoteke:**
- `amenity=pharmacy`

**Benzinske Pumpe:**
- `amenity=fuel`

**Kazina:**
- `amenity=casino`
- `leisure=adult_gaming_centre`
- `amenity=gambling`

---

## Troubleshooting

### Problem: Aplikacija ne može da pronađe lokaciju
**Rešenje:**
- Proveri da li je lokacija uključena u podešavanjima browsera
- Aplikacija mora biti pokrenuta preko HTTPS ili localhost
- Dozvoli pristup lokaciji kada browser zatraži

### Problem: Nema rezultata pretrage
**Rešenje:**
- Povećaj radius pretrage
- Proveri internet konekciju
- Overpass API može biti privremeno nedostupan - pokušaj ponovo

### Problem: Ruta se ne prikazuje
**Rešenje:**
- Prvo moraš pronaći svoju lokaciju
- Proveri da li je lokacija još uvek aktivna
- Leaflet Routing Machine može da zahteva vreme za računanje rute

### Problem: Browser blokira popup za Google Maps
**Rešenje:**
- Dozvoli popup-e za ovu stranicu u podešavanjima browsera

---

## API Limitacije

### Overpass API
- Rate limit: ~1-2 zahteva po sekundi
- Timeout: 25 sekundi po query-u
- Može biti sporiji tokom velikog opterećenja

### Geolocation API
- Zahteva HTTPS ili localhost
- Korisnik mora da dozvoli pristup
- Može biti neprecizno u zatvorenim prostorijama

---

## Buduća Unapređenja

- Dodavanje filtera (npr. "samo 4+ zvezde", "pet-friendly")
- Čuvanje omiljenih lokacija
- Offline režim sa keširanim mapama
- Podrška za više jezika
- Dodavanje korisničkih recenzija
- Dark mode tema
- Export rezultata u PDF/CSV

---

## Licenca

© 2025 AJweb. Sva prava zadržana.

---

## Kontakt

Za pitanja ili probleme, kontaktirajte tim:
- Andrej Janović
- Stevan Perović
- Luka Vuković

---

## Zahvalnice

- **OpenStreetMap** - za besplatne podatke o mapama
- **Leaflet.js** - za odličnu biblioteku za mape
- **Overpass API** - za moćan query engine
- **Google Maps** - za navigaciju