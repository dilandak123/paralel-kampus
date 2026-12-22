# Paralel Kampüs — Işık 2097

Işık Üniversitesi Şile kampüsünden esinlenen kurgusal 3B bilim kurgu keşif oyunu. Resmî kurum ürünü veya gerçek kampüsün ölçülü modeli değildir.

## Çalıştırma
- ZIP dosyasını çıkarın, klasörü VS Code'da açın.
- Kurulum gerekmez. index.html dosyasını tarayıcıda açın. İsterseniz VS Code Live Server ile çalıştırın.
- GitHub Pages için klasörün içeriğini deponun köküne koyun ve Settings > Pages bölümünden main dalını yayınlayın.

## Kontroller
WASD veya yön tuşları: yürü. Q/E veya fare ile sürükle: kamerayı döndür. F: yakındaki girişle etkileşim. Haritaya veya görev satırına tıklayarak otomatik rota oluştur. Mobilde ekran düğmeleri çalışır.

Önce merkez meydandaki geçidi etkinleştirin. 2097'de kütüphane, laboratuvar ve spor merkezi görevlerini tamamladıktan sonra geçide dönün.

## Yapı
- index.html: oyun
- arsiv.html: özgün konsept görselleri
- proje.html: kaynaklar ve proje açıklaması
- style.css: tüm sayfaların ortak responsive tasarımı
- render.js: özel Canvas 3B perspektif çizim motoru, geometri ve çarpışma
- game.js: hareket, BFS yol bulma, görevler, puan, süre, yerel rekor
- resimler/: beş özgün AI konsept görseli

## Kaynaklar / üretim
- https://www.isikun.edu.tr/kampus/sile-kampusu/kampus-plani
- https://www.isikun.edu.tr/international/photos-videos
- https://web.meozkan.com/hafta/12

Kütüphane, laboratuvar, spor alanı ve yerleşke mimarisi referans alınmıştır; gerçek kampüs fotoğrafları proje içine kopyalanmamıştır.

Kod ve görseller OpenAI/ChatGPT yardımıyla üretilmiştir; Antigravity IDE'de üretilmemiştir. Kampüs modeli ve senaryo kurgusaldır.
