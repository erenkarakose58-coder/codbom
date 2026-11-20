import type { Section } from './types';

export const htmlSection: Section = {
  id: 'html',
  title: 'HTML',
  tagline: 'Sayfanın iskeleti: başlıklar, yazılar, listeler, resimler.',
  lang: 'xml',
  file: 'index.html',
  levels: [
    {
      id: 'html-1',
      title: 'İlk sayfan',
      intro: 'Bir başlık ve iki paragraf. Her etiket açılır ve kapanır.',
      lines: [
        { code: '<h1>Merhaba Uzay</h1>', falls: true, explain: '<h1> sayfanın en büyük başlığıdır. Açılış <h1>, kapanış </h1> olur.' },
        { code: '<p>Benim ilk sayfam.</p>', falls: true, explain: '<p> bir paragraftır; düz yazılar bunun içine girer.' },
        { code: '<p>Kod yazmak kolay.</p>', falls: true, explain: 'İkinci bir <p>, alt satırda yeni bir paragraf açar.' },
      ],
    },
    {
      id: 'html-2',
      title: 'Liste yap',
      intro: 'Maddeli bir liste. <ul> listeyi açar, her <li> bir madde.',
      lines: [
        { code: '<h2>Gezegenler</h2>', falls: true, explain: '<h2> ikinci büyüklükte bir başlıktır.' },
        { code: '<ul>', falls: false, explain: '<ul> madde işaretli bir liste başlatır.' },
        { code: '<li>Mars</li>', indent: 1, falls: true, explain: '<li> listenin bir maddesidir.' },
        { code: '<li>Venus</li>', indent: 1, falls: true, explain: 'Her yeni <li> listeye bir madde daha ekler.' },
        { code: '<li>Jupiter</li>', indent: 1, falls: true, explain: 'Maddeler <ul> ile </ul> arasında durur.' },
        { code: '</ul>', falls: false, explain: '</ul> listeyi kapatır.' },
      ],
    },
    {
      id: 'html-3',
      title: 'Resim ve bağlantı',
      intro: 'Sayfaya bir resim ve tıklanabilir bir bağlantı ekle.',
      lines: [
        { code: '<h2>Uzay haberleri</h2>', falls: false, explain: 'Bölümün başlığı.' },
        { code: '<img src="img/gezegen.svg" alt="Gezegen">', falls: true, explain: '<img> resim ekler: src dosyanın yolu, alt resmi anlatan yazıdır. Kapanış etiketi yoktur.' },
        { code: '<p>Yeni bir gezegen bulundu.</p>', falls: true, explain: 'Resmin altına bir paragraf.' },
        { code: '<a href="https://nasa.gov">Haberi oku</a>', falls: true, explain: '<a> bir bağlantıdır; href tıklayınca gidilecek adrestir.' },
      ],
    },
    {
      id: 'html-4',
      title: 'Kutu ve buton',
      intro: '<div> bir kutudur; içine başka etiketler koyarsın.',
      lines: [
        { code: '<div>', falls: false, explain: '<div> içine başka etiketler koyduğun bir kutudur.' },
        { code: '<h2>Kontrol paneli</h2>', indent: 1, falls: true, explain: 'Kutunun içindeki başlık. İçeride olduğu için bir adım girintili yazılır.' },
        { code: '<p>Motorlar aktif.</p>', indent: 1, falls: true, explain: 'Kutunun içinde bir paragraf.' },
        { code: '<button>Roketi yolla</button>', indent: 1, falls: true, explain: '<button> tıklanabilir bir butondur.' },
        { code: '</div>', falls: false, explain: '</div> kutuyu kapatır; içindekiler burada biter.' },
      ],
    },
    {
      id: 'html-5',
      title: 'Profil kartı',
      intro: 'Öğrendiklerini birleştir: resim, başlık, yazı, bağlantı ve buton.',
      lines: [
        { code: '<div>', falls: false, explain: 'Kartın kutusu.' },
        { code: '<img src="img/astronot.svg" alt="Astronot">', indent: 1, falls: true, explain: 'Kartın resmi. alt yazısı, resim yüklenemezse görünür.' },
        { code: '<h3>Kaptan Ada</h3>', indent: 1, falls: true, explain: '<h3> daha küçük bir başlıktır.' },
        { code: '<p>Mars ekibinin lideri.</p>', indent: 1, falls: true, explain: 'Kısa bir tanıtım paragrafı.' },
        { code: '<a href="#">Profil</a>', indent: 1, falls: true, explain: 'href="#" henüz bir yere gitmeyen boş bir bağlantıdır.' },
        { code: '<button>Takip et</button>', indent: 1, falls: true, explain: 'Kartın butonu.' },
        { code: '</div>', falls: false, explain: 'Kartı kapatır.' },
      ],
    },
  ],
};
