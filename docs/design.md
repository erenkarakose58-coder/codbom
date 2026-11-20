# codbom — v1 Tasarım ve Uygulama Planı

## Context
pewpewtype.com'u inceledik (kelime taşıyan gemileri yazarak vurma oyunu). Kullanıcı aynı oyun mantığında ama **sıfırdan kod öğrenme aracı** olan kendi ürününü istiyor: **codbom**. Uzay gemisi düşen **kod satırlarını** yazarak vurur. Vurulan satır sağ alttaki **editöre** yazılır, sağında **çıktısı** görünür. Bölümler HTML / CSS / JavaScript diye ayrılır, editör de bölüme göre çalışır. Hedef, oynanabilir bir ilk sürüm çıkarıp üstüne özellik eklemek. Proje sıfırdan başladı (Node 24 / npm 11).

## Kullanıcının verdiği kararlar
- Ad: **codbom**. Sadece web. Gelir modeli, hesap ve skor tablosu v1'de yok ("sonraki işler").
- Oyun mantığı pewpewtype'takiyle aynı: düşen hedefler yazılarak vurulur. Görseller bizim olacak; uzay gemisi özgün çizilecek, onların çizimine benzetilmeyecek.
- Satır sırası: **boşluk doldurma**. Editörde programın iskeleti baştan görünür. Satırlar karışık sırayla düşer, vurulan satır editörde kendi yerine oturur.
- Hedef kitle: **genç/yetişkin yeni başlayan**, yani klavyede `< > { } "` işaretlerini aramak zorunda kalan biri.
  - Varsayılan tempo **Yavaş**. Ayarlarda Yavaş/Normal/Hızlı seçeneği var ve seçim localStorage'da tutulur.
  - Açıklamalar sade, samimi ve "sen" diliyle yazılır. Çocuksu değil, teknik jargon da yok.

## Hedefler (v1)
1. Çekirdek döngü: kod satırı taşıyan hedefler düşer, yazdıkça gemi ateş eder, hedef patlar, satır editördeki yerine oturur.
2. Sağ altta editör + çıktı paneli: söz dizimi renklendirmesi, HTML/CSS için canlı önizleme, JS için konsol çıktısı.
3. 3 bölüm × 5 seviye = 15 küçük program. Bölümler ve seviyeler sırayla açılır.
4. Seviye sonu ekranında WPM, doğruluk, 3 yıldız ve programın satır satır kısa Türkçe açıklaması.
5. İlerleme localStorage'da tutulur. Arayüz Türkçe.

## Kapsam dışı (v1)
Hesap/sunucu, skor tablosu, gelir modeli, SEO sayfaları, hangar/geliştirme ekonomisi, müzik, mobil/dokunmatik, oyuncunun editöre serbest kod yazması.

## Kaçınılacaklar (çalışsa bile başarısızlık sayılır)
- pewpewtype'ın adını, gemi çizimini, uçak ve geliştirme isimlerini veya renk paletini kopyalamak.
- Yeni başlayanı bunaltan hız. Satırlar okunup yazılabilecek kadar yavaş düşmeli.
- Çıktının bozuk veya hatalı görünmesi. Boşluk doldurmada kod her zaman doğru çıkar.

## Yaklaşım (benim kararım, kullanıcı "nasıl"ı bana bıraktı)
- **Seçilen:** Vite + TypeScript, framework yok. Oyun için Canvas 2D, menüler/HUD/editör/çıktı için DOM.
  - Gerekçe: proje sürekli büyüyecek; modüler TS dosyaları buna uygun. Derleme hızlı, statik çıktı her yere kurulabilir.
- **Elenen:** pewpewtype gibi tek HTML dosyası. Hızlı başlar ama üstüne özellik eklemek zorlaşır.
- **Elenen:** React + Phaser. Bu boyut için ağır, gereksiz bağımlılık getirir.

## Oyun tasarımı
**Ekran düzeni:**
```
┌───────────────────────────────────────────────────────────┐
│ ❚ HUD (sol ray: puan, WPM, doğruluk, gövde)    ⏸ Esc      │
│        [bug→ <h1>Merhaba</h1>]                            │
│                  [bug→ <p>Selam</p>]                      │
│   hedefler sadece sol ~%60'lık alana düşer                │
│                              ┌─EDİTÖR (html)─┬─ÇIKTI─────┐│
│                              │1 <h1>Merh..   │ Merhaba   ││
│            ▲ gemi            │2 ░░░░░░░░     │           ││
│ ═════════ zemin ═════════    │3 <p>Selam</p> │ Selam     ││
│                              └───────────────┴───────────┘│
│ 💡 ipucu şeridi: "<p> bir paragraf etiketidir"            │
└───────────────────────────────────────────────────────────┘
```
- **Görsel kimlik:** koyu mor/indigo uzay, paralaks yıldızlar ve hafif nebula. Vurgular neon yeşil (terminal hissi), macenta ve sarı. Font JetBrains Mono (kod) + bir başlık fontu.
- **Hedefler:** kod satırı taşıyan "bug" (böcek) dronlar. Kod temasına uyuyor ve özgün.
- **Gemi:** canvas yollarıyla çizilen özgün bir gemi.

**Satır modeli:**
- Her seviye bir program, her satır bir kayıt: `{ code, falls: boolean, explain }`.
- `falls:false` satırlar editörde baştan yazılı gelir (iskelet, ör. `<ul>`). `falls:true` satırlar boştur ve düşer.
- Oyuncu satırı baştaki girinti olmadan, birebir yazar. Büyük/küçük harf duyarlı, boşluklar dahil.
- Editörde satır girintisiyle görünür.

**Hedefleme (önek daraltma):**
- Hiçbir şeye kilitli değilken yazılan karakterler bir önek tamponunda toplanır. Aday hedefler, metni bu önekle başlayanlardır.
- Önek birden çok hedefe uyuyorsa hepsinde vurgulanır ve atış yere en yakın adaya gider. Tek aday kalınca kilitlenilir.
- Hiçbir adaya uymayan tuş hata sayılır ve tampon değişmez.
- Backspace son karakteri geri alır, tampon boşalırsa kilit bırakılır.
- `KeyboardEvent.key` kullanılır (Türkçe Q klavyede AltGr ile `<>{}[]` çalışsın diye). Tab, boşluk, `'` ve `/` tuşlarında preventDefault uygulanır (Firefox hızlı arama).

**Akış:**
- Ekranda en fazla 3 hedef bulunur.
- Düşüş süresi satır uzunluğuna göre ölçeklenir (uzun satır daha yavaş). Sonraki seviyeler biraz hızlanır.
- Tempo çarpanı Yavaş/Normal/Hızlı'dır. Yavaş tempoda, dakikada ~10 kelime yazan biri ekrandaki 3 hedefi rahatça bitirebilmeli.
- Doğru her harf bir lazer atışı. Satır tamamlanınca patlama olur, metin editördeki yerine uçar, satır parlar ve ipucu şeridinde açıklaması görünür.
- Yere değen hedef gövdeden 1 götürür (gövde 5) ve kısa süre sonra yeniden düşer. Gövde 0 olursa seviye başarısız, tekrar dene.
- Tüm boşluklar dolunca program son kez çalışır ve seviye sonu ekranı açılır.
- **Yıldızlar:** ★ bitir, ★ ≥%90 doğruluk, ★ gövde hiç hasar almadan.

**Editör ve çıktı (bölüme göre):**
- **HTML:** düşen satırlar HTML'i doldurur. Çıktı sandbox'lı iframe (srcdoc), her satır dolduğunda canlı güncellenir.
- **CSS:** editörde iki sekme var. HTML sekmesi hazır ve kilitli, CSS sekmesi boşluklu. Çıktı canlıdır, stil her satırda değişir.
- **JavaScript:** düşen satırlar JS'i doldurur. Çıktı paneli konsol görünümüdür. iframe içine enjekte edilen shim `console.log` ve hataları postMessage ile gönderir. Kod program tamamlanınca çalışır (yarım JS hata verir).
- iframe ayarı: `sandbox="allow-scripts"` (same-origin yok).
- Söz dizimi renklendirmesi için highlight.js core + xml/css/javascript dilleri kullanılır.

**Ekranlar:**
- Ana menü
- Ayarlar: tempo (Yavaş/Normal/Hızlı), ses
- Bölüm seçimi (HTML / CSS / JS kartları, kilit durumu ve yıldız toplamı)
- Seviye seçimi (yıldızlı grid)
- Oyun
- Duraklat (Esc)
- Seviye sonu: istatistikler, satır açıklamaları, Tekrar ve Sonraki düğmeleri

**İlerlemenin açılması:**
- Seviye n bitince n+1 açılır. Bölümün son seviyesi bitince sonraki bölüm açılır.
- Geliştirme için `?unlock=all` hepsini açar.

**Ses:** WebAudio ile üretilen basit efektler (lazer, patlama, hasar, seviye bitişi). Ses dosyası yok. Oyun sırasında harfler kod yazmak için kullanıldığından kısayol yok; sesi HUD'daki tıklanabilir ikon açıp kapatır. M kısayolu yalnızca menülerde ve duraklatma ekranında çalışır. Oyun sırasındaki tek kısayol Esc (duraklat).

**Canlı önizleme (benim kararım):** Seviye sürerken HTML/CSS önizlemesi yarım görünebilir (ör. `<div>` düştü ama `</div>` henüz düşmedi). Tarayıcı açık kalan etiketleri kendisi kapattığı için bu bozuk görünmez, programın adım adım kurulduğunu gösterir ve kabul edilir. "Kod her zaman doğru çıkar" kuralı bitmiş program içindir. İçerik testi, tamamlanan programın tam olduğunu doğrular.

**pewpewtype'tan farklılık (kontrol edildi):** Onların ana renkleri `#02050E` lacivert-siyah zemin üstünde mavi `#1595FB` ve turkuaz `#5EE9D6`, düşmanları uzay gemisi. Bizim ana kimliğimiz mor-indigo zemin (~`#0D0620`), neon yeşil ve macenta; düşmanlarımız kod taşıyan böcekler. Mavi/turkuaz ana vurgu olarak kullanılmaz.

## İçerik (v1, 15 program, kodlar ASCII)
- **HTML:** başlık+paragraf → liste → link+resim alt metni → buton+div → basit kart.
- **CSS:** renk → font-size/metin hizalama → arka plan+padding → border+radius → flex ile yan yana.
- **JS:** console.log → değişken → if/else → for döngüsü → fonksiyon.
- Her program 3–7 satır, bunlardan 2–5'i düşer. Her satırın tek cümlelik Türkçe `explain` metni olur.

## Dosya yapısı
```
codbom/
  index.html, package.json, tsconfig.json, vite.config.ts
  src/
    main.ts                 — açılış, ekran yönlendirme
    styles.css
    storage.ts              — localStorage ilerleme (try/catch'li)
    content/types.ts        — Section, Level, Line tipleri
    content/html.ts, css.ts, js.ts
    game/loop.ts            — rAF döngüsü, state update/render
    game/typing.ts          — önek tamponu, aday/kilit mantığı (saf)
    game/targets.ts         — spawn, düşüş, yeniden düşme
    game/scoring.ts         — WPM, doğruluk, yıldız (saf)
    game/ship.ts, effects.ts, background.ts
    game/audio.ts
    editor/editor.ts        — slot render, doldurma animasyonu, renklendirme
    editor/runner.ts        — bölüme göre srcdoc üretimi, iframe, konsol köprüsü
    ui/screens.ts, hud.ts
  src/**/*.test.ts          — Vitest
  docs/design.md            — bu tasarımın kopyası
```

## Uygulama sırası
1. Vite+TS (vanilla-ts şablonu), Vitest ve highlight.js kurulumu. `npm run dev`, `test`, `build` script'leri.
2. `content/types.ts` + 15 seviye. İçerik doğrulama testi: her seviyede en az 1 düşen satır var, kodlar ASCII, düşen satırlar tek satır, boş satır yok.
3. TDD ile saf mantık:
   - `typing.ts`: önek daraltma, çoklu aday, Backspace, hatalı tuş.
   - `scoring.ts`: WPM = doğru karakter/5/dk, doğruluk, yıldızlar.
   - `runner.ts` srcdoc üreticileri: doldurulmuş/boş satır birleştirme, CSS için HTML+style, JS için shim.
4. Canvas oyun: arka plan, gemi, böcek hedefler, lazer, patlama parçacıkları, oyun döngüsü, HUD.
5. Editör+çıktı paneli: slotlar, renklendirme, doldurma animasyonu, iframe çalıştırma, konsol görünümü, ipucu şeridi.
6. Ekranlar, ilerleme, storage, duraklatma, seviye sonu.
7. Ses efektleri ve son cilalama (ekran boyutuna uyum, `prefers-reduced-motion`).

## Doğrulama
- `npm test`: tüm saf mantık ve içerik testleri geçer.
- `npm run build`: tip hatasız derlenir.
- `npm run dev` + Chrome ile uçtan uca:
  - HTML 1. seviye oynanır. Önek daraltma `<` ile başlayan iki satırda doğru çalışır, vurulan satır doğru slota oturur, önizleme canlı güncellenir.
  - Bir hedef bilerek yere düşürülür: gövde azalır ve hedef tekrar düşer.
  - Seviye biter: yıldızlar ve açıklamalar görünür.
  - CSS seviyesinde stil her satırda değişir.
  - JS seviyesinde tamamlanınca konsol çıktısı görünür.
  - Sayfa yenilenince ilerleme korunur. `?unlock=all` çalışır.
  - Konsolda hata yok.
- Oynanış GIF'i kaydedilip kullanıcıya gösterilir.

## Builder'a bırakılanlar
Kesin hız sayıları, parçacık/animasyon detayları, başlık fontu seçimi, seviye metinlerinin birebir içeriği (yukarıdaki konu sırası korunarak).
