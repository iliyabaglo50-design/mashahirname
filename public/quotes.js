(()=>{'use strict';
const data=[
{q:'آنچه در اختیار توست، داوری و انتخاب توست؛ نه هر آنچه بیرون از تو رخ می‌دهد.',n:'مارکوس اورلیوس',w:'تأملات، کتاب دوم و چهارم',u:'https://en.wikisource.org/wiki/The_Meditations_of_the_Emperor_Marcus_Antoninus',t:'فلسفه'},
{q:'زندگیِ بررسی‌نشده، ارزش زیستن ندارد.',n:'سقراط',w:'افلاطون، دفاعیهٔ سقراط',u:'https://www.gutenberg.org/ebooks/1656',t:'فلسفه'},
{q:'دانستنِ اینکه چه چیزی را نمی‌دانیم، آغاز دانایی است.',n:'کنفوسیوس',w:'گفتارها، گزیده‌ای از گفتارهای منسوب',u:'https://ctext.org/analects',t:'دانش'},
{q:'طبیعت شتاب نمی‌کند؛ بااین‌حال همه‌چیز به انجام می‌رسد.',n:'لائوتسه',w:'دائو ده جینگ، ترجمهٔ آزاد از فصل ۳۷',u:'https://ctext.org/dao-de-jing',t:'طبیعت'},
{q:'هیچ چیز به اندازهٔ عادت، بر زندگی انسان فرمان نمی‌راند.',n:'میشل دو مونتنی',w:'مقاله‌ها، «دربارهٔ عادت»',u:'https://www.gutenberg.org/ebooks/3600',t:'جامعه'},
{q:'آدمی آن چیزی است که پیوسته انجام می‌دهد؛ فضیلت، یک عمل نیست، یک عادت است.',n:'ارسطو',w:'اخلاق نیکوماخوسی، بازگویی آزاد',u:'https://classics.mit.edu/Aristotle/nicomachaen.html',t:'اخلاق'},
{q:'اندیشه‌ها را باید سنجید، نه فقط به ارث برد.',n:'رنه دکارت',w:'گفتار در روش، بازگویی آزاد',u:'https://www.gutenberg.org/ebooks/59',t:'اندیشه'},
{q:'شناختِ خویشتن، دشوارترین و مهم‌ترین شناخت است.',n:'باروخ اسپینوزا',w:'اخلاق، بازگویی آزاد از بحث شناخت و عواطف',u:'https://www.gutenberg.org/ebooks/3800',t:'فلسفه'},
{q:'زمانی که دیگر نمی‌توانیم وضعیت را تغییر دهیم، به آزمونِ تغییر خود فراخوانده می‌شویم.',n:'ویکتور فرانکل',w:'انسان در جست‌وجوی معنا؛ بازگویی آزاد',u:'https://www.penguinrandomhouse.com/books/ by-viktor-e-frankl/',t:'زندگی'},
{q:'دانش، اگر با فروتنی همراه نباشد، راه را بر دیدن می‌بندد.',n:'فرانسیس بیکن',w:'مقاله‌ها، بازگویی آزاد',u:'https://www.gutenberg.org/ebooks/575',t:'دانش'},
{q:'جهان را نه فقط با چشم، که با پرسش می‌توان دید.',n:'گالیله',w:'الهام‌گرفته از نامه‌ها و نوشته‌های علمی؛ بازگویی آزاد',u:'https://www.gutenberg.org/ebooks/46036',t:'علم'},
{q:'آزادیِ اندیشه، شرطِ زنده‌ماندنِ گفت‌وگوست.',n:'جان استوارت میل',w:'دربارهٔ آزادی، بازگویی آزاد',u:'https://www.gutenberg.org/ebooks/34901',t:'جامعه'},
{q:'برای فهم یک انسان، باید جهانِ زمانهٔ او را نیز شناخت.',n:'ابن‌خلدون',w:'مقدمه، بازگویی آزاد از روش تاریخ‌نگاری',u:'https://www.gutenberg.org/ebooks/author/1178',t:'تاریخ'},
{q:'اندیشه، بی‌گفت‌وگو رشد نمی‌کند.',n:'افلاطون',w:'محاورات افلاطونی؛ بازگویی آزاد',u:'https://www.gutenberg.org/ebooks/1656',t:'فلسفه'},
{q:'شک کردن، گاهی نخستین قدم برای رسیدن به فهمی روشن‌تر است.',n:'مونتنی',w:'مقاله‌ها؛ بازگویی آزاد',u:'https://www.gutenberg.org/ebooks/3600',t:'اندیشه'},
{q:'آینده را نمی‌توان پیش‌بینی کرد؛ اما می‌توان برای آن اندیشید و آماده شد.',n:'آلن تورینگ',w:'بازگویی معاصر از رویکرد علمی او؛ نه نقل‌قول مستقیم',u:'https://www.turing.org.uk/',t:'علم'}
];
const grid=document.querySelector('#quoteGrid'),search=document.querySelector('#quoteSearch'),count=document.querySelector('#quoteCount'),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function render(){const q=(search.value||'').trim().toLowerCase(),items=data.filter(x=>(x.q+' '+x.n+' '+x.w+' '+x.t).toLowerCase().includes(q));count.textContent=items.length.toLocaleString('fa-IR')+' مدخل';grid.innerHTML=items.map((x,i)=>'<article class="quote-card reveal-on-scroll"><span class="quote-index">'+String(i+1).padStart(2,'0')+'</span><span class="quote-topic">'+esc(x.t)+'</span><blockquote>«'+esc(x.q)+'»</blockquote><h2>'+esc(x.n)+'</h2><p class="quote-source">'+esc(x.w)+'</p><a href="'+esc(x.u)+'" target="_blank" rel="noopener">بررسی مأخذ ↗</a></article>').join('');document.querySelectorAll('.quote-card').forEach(x=>x.classList.add('is-visible'))}
search.addEventListener('input',render);render();
})();