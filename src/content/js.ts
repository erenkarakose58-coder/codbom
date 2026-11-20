import type { Section } from './types';

export const jsSection: Section = {
  id: 'js',
  title: 'JavaScript',
  tagline: 'Sayfanın beyni: değişkenler, kararlar, döngüler, fonksiyonlar.',
  lang: 'javascript',
  file: 'script.js',
  levels: [
    {
      id: 'js-1',
      title: 'Konsola yaz',
      intro: 'console.log parantez içindekini konsola yazar.',
      lines: [
        { code: 'console.log("Merhaba Uzay");', falls: true, explain: 'console.log parantez içindekini konsola yazar. Yazılar tırnak içinde olur.' },
        { code: 'console.log("Motorlar aktif");', falls: true, explain: 'Her console.log konsolda yeni bir satır açar.' },
        { code: 'console.log(3 + 4);', falls: true, explain: 'Tırnaksız sayılarla hesap yapabilirsin: 3 + 4 sonucu 7 yazılır.' },
      ],
    },
    {
      id: 'js-2',
      title: 'Değişkenler',
      intro: 'Değişken, içine bir değer koyduğun isimli bir kutudur.',
      lines: [
        { code: 'let kaptan = "Ada";', falls: true, explain: 'let yeni bir değişken açar: kaptan adlı kutuya "Ada" yazısı konur.' },
        { code: 'let mesafe = 225;', falls: true, explain: 'Değişkene sayı da koyabilirsin; sayılar tırnaksız yazılır.' },
        { code: 'console.log(kaptan);', falls: true, explain: 'Değişkenin adını yazınca içindeki değer kullanılır.' },
        { code: 'console.log(mesafe * 2);', falls: true, explain: 'Değişkenle hesap da yapabilirsin: * çarpma demektir.' },
      ],
    },
    {
      id: 'js-3',
      title: 'Karar ver',
      intro: 'if bir koşula bakar; doğruysa bir şey, yanlışsa başka bir şey yapar.',
      lines: [
        { code: 'let enerji = 30;', falls: true, explain: 'Roketin enerjisini 30 olarak saklar.' },
        { code: 'if (enerji > 50) {', falls: true, explain: 'if parantezdeki koşul doğruysa süslü parantezin içini çalıştırır.' },
        { code: 'console.log("Motor tamam");', indent: 1, falls: false, explain: 'Koşul doğru olsaydı bu satır çalışırdı.' },
        { code: '} else {', falls: false, explain: 'else: koşul yanlışsa bu kısım çalışır.' },
        { code: 'console.log("Enerji az");', indent: 1, falls: true, explain: '30, 50\'den büyük olmadığı için bu satır çalışır.' },
        { code: '}', falls: false, explain: 'if bloğunu kapatır.' },
      ],
    },
    {
      id: 'js-4',
      title: 'Döngü',
      intro: 'for bir işi istediğin kadar tekrar eder.',
      lines: [
        { code: 'for (let i = 1; i <= 3; i++) {', falls: true, explain: 'for tekrar eder: i 1\'den başlar, 3 olana kadar her turda 1 artar.' },
        { code: 'console.log("Lazer " + i);', indent: 1, falls: true, explain: '+ yazıyı ve sayıyı birleştirir: Lazer 1, Lazer 2, Lazer 3.' },
        { code: '}', falls: false, explain: 'Döngünün gövdesini kapatır.' },
        { code: 'console.log("Hedef temiz");', falls: true, explain: 'Döngü bittikten sonra bir kez çalışır.' },
      ],
    },
    {
      id: 'js-5',
      title: 'Fonksiyon',
      intro: 'Fonksiyon, adı olan ve tekrar tekrar çağırabildiğin bir kod bloğudur.',
      lines: [
        { code: 'function selamla(isim) {', falls: true, explain: 'function bir kod bloğu tanımlar; isim ona dışarıdan verilen bilgidir.' },
        { code: 'return "Merhaba " + isim;', indent: 1, falls: true, explain: 'return fonksiyonun sonucunu geri verir.' },
        { code: '}', falls: false, explain: 'Fonksiyonu kapatır.' },
        { code: 'console.log(selamla("Ada"));', falls: true, explain: 'Fonksiyonu "Ada" ile çağırır ve sonucu yazar.' },
        { code: 'console.log(selamla("Kaptan"));', falls: true, explain: 'Aynı fonksiyon, farklı bilgiyle, farklı sonuç.' },
      ],
    },
  ],
};
