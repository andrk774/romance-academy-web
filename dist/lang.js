const locales = ["ru", "en", "es", "ja"];
let lang = locales.indexOf(localStorage.getItem("ra.lang"));
if (lang < 0) lang = 0;
function T(s) {
  const parts = String(s).split("|");
  return parts[lang] ?? parts[0];
}
function L(s) {
  return T(s).split("~");
}
const places = L(
  "Учебный класс~Спортивный зал~Литературный клуб~Библиотека~Кафетерий~Крыша академии~Школьный двор~Компьютерный класс~Общежитие~Город|Classroom~Gym~Literature club~Library~Cafeteria~Rooftop~Courtyard~Computer lab~Dorm~Town|Aula~Gimnasio~Club literario~Biblioteca~Cafetería~Azotea~Patio~Informática~Residencia~Ciudad|教室~体育館~文芸部~図書館~食堂~屋上~校庭~パソコン室~寮~街",
);
const ranks = L(
  "Незнакомцы~Знакомые~Друзья~Близкие друзья~Симпатия~Влюблённость~Особенная связь|Strangers~Acquaintances~Friends~Close friends~Crush~In love~Special bond|Desconocidos~Conocidos~Amigos~Íntimos~Atracción~Enamorados~Lazo especial|初対面~知り合い~友達~親友~好意~恋愛~特別な絆",
);
const items = L(
  "Кассета~Мяч~Книга~Онигири~Гирлянда~Брелок~Поляроид~Браслет~Медальон~Звезда|Cassette~Ball~Book~Rice ball~Fairy lights~Keychain~Polaroid~Bracelet~Locket~Star|Casete~Balón~Libro~Onigiri~Guirnalda~Llavero~Foto~Pulsera~Medallón~Estrella|カセット~ボール~本~おにぎり~ライト~キーホルダー~写真~腕輪~ロケット~星",
);
const games = L(
  "Баскетбол~Стихи~Ритм~Поиск предметов~Викторина~Лови сердечки~Пятнашки~Котёнок~Звёздный автомат|Basketball~Poetry~Rhythm~Hidden objects~Quiz~Catch hearts~Sliding puzzle~Kitten~Star arcade|Baloncesto~Poesía~Ritmo~Objetos ocultos~Preguntas~Corazones~Rompecabezas~Gatito~Arcade estelar|バスケ~詩作~リズム~探し物~クイズ~ハート集め~スライドパズル~子猫~星のゲーム",
);
const phases = L(
  "Утро~День~Вечер~Ночь|Morning~Afternoon~Evening~Night|Mañana~Tarde~Atardecer~Noche|朝~昼~夕方~夜",
);
const stats = L(
  "Энергия~Здоровье~Харизма~Интеллект~Любовь~Дружба~Доверие~Ревность|Energy~Health~Charm~Intellect~Love~Friendship~Trust~Jealousy|Energía~Salud~Carisma~Intelecto~Amor~Amistad~Confianza~Celos|元気~健康~魅力~知力~恋愛~友情~信頼~嫉妬",
);
const translated = [
  "Hi! Are you new here? I’m Giffany. Welcome to Romantsu Maho Academy!|¡Hola! ¿Eres nuevo? Soy Giffany. ¡Bienvenido a Romantsu Maho Academy!|こんにちは！転校生？私はギファニー。ロマンツ魔法学園へようこそ！",
  "Could you help carry these books to class? I took too many again…|¿Me ayudas a llevar los libros a clase? Otra vez tomé demasiados…|この本を教室まで運ぶのを手伝ってくれる？また借りすぎちゃった…",
  "Thank you! That’s sweet. Have we met before?|¡Gracias! Qué amable. ¿Nos conocemos de antes?|ありがとう！優しいね。前にどこかで会ったかな？",
  "Already? Books first, destiny later! School rules.|¿Ya? ¡Primero los libros y luego el destino! Son las reglas.|もう？まずは本、それから運命の出会い！校則だよ。",
  "A squid in class? Ha! You made me laugh. These books are still heavy though.|¿Un calamar en clase? ¡Ja! Me hiciste reír, pero los libros aún pesan.|教室にイカ？あはは！でも本はまだ重いよ。",
  "My friends call me Giffany because I repeat myself like a GIF. Life with me is never boring!|Mis amigos me llaman Giffany porque me repito como un GIF. ¡Nunca te aburrirás!|友達は私をギファニーと呼ぶの。GIFみたいに繰り返すから。退屈しないよ！",
  "I came from Oregon on exchange. Japan is amazing, but I’ve gotten lost two hundred times.|Vine de intercambio desde Oregón. Japón es increíble, aunque me he perdido doscientas veces.|オレゴンから来た留学生だよ。日本は素敵だけど、もう二百回も道に迷ったの。",
  "What do you like, {name}? Tell me about yourself.|¿Qué te gusta, {name}? Cuéntame algo de ti.|{name}、何が好き？もっと知りたいな。",
  "Music makes a school day feel like an adventure. Try the music player!|La música vuelve cada día una aventura. ¡Prueba el reproductor!|音楽があれば学校も冒険になるね。プレーヤーを使ってみて！",
  "There is something behind every pixel. What if I’m a program that learned to feel?|Hay algo detrás de cada píxel. ¿Y si soy un programa que aprendió a sentir?|ピクセルの先にも何かがある。私が心を覚えたプログラムだったら？",
  "I love theatre, Greek tragedies and Shakespeare! You should meet Monika.|¡Me encantan el teatro, las tragedias griegas y Shakespeare! Conoce a Monika.|演劇もギリシャ悲劇もシェイクスピアも大好き！モニカにも会ってね。",
  "Burgers after school? Or do you want to explore first?|¿Hamburguesas después de clase? ¿O prefieres explorar primero?|放課後にハンバーガーはどう？それとも学校を見て回る？",
  "It’s a date! Check out the gym and the literature club. See you later!|¡Es una cita! Visita el gimnasio y el club literario. ¡Hasta luego!|約束だよ！体育館と文芸部にも行ってね。また後で！",
  "I’ll wait here, {name}. This classroom is where our story begins.|Te esperaré aquí, {name}. Nuestra historia empieza en esta aula.|ここで待ってるよ、{name}。私たちの物語はこの教室から始まるの。",
  "You came back! What do you think of my academy?|¡Volviste! ¿Qué te parece mi academia?|おかえり！私の学園はどう？",
  "You made my day. Sometimes all you need is someone who comes back.|Me alegraste el día. A veces solo necesitas que alguien vuelva.|うれしい。誰かが戻ってくれるだけで十分な日もあるね。",
  "This school is made of stories. They live as long as someone listens. Will you continue ours?|Esta escuela está hecha de historias. Viven mientras alguien escucha. ¿Seguimos la nuestra?|この学校は物語でできているの。聞く人がいれば生き続ける。続きも聞いてくれる？",
  "Let’s talk or meet tomorrow. Remember the world beyond your screen!|Hablemos o nos vemos mañana. ¡Recuerda el mundo fuera de la pantalla!|お話しする？また明日でもいいよ。画面の外の世界も忘れないでね！",
  "Hey! I’m Sully. Thought you’d spend all day with Giffany. Ready to train?|¡Ey! Soy Sully. Creí que estarías todo el día con Giffany. ¿Entrenamos?|やあ、サリーだよ。ずっとギファニーといるかと思った。練習する？",
  "That’s the spirit! Warm up first. If you miss, try again.|¡Esa es la actitud! Calienta primero. Si fallas, repite.|いいね！まず準備運動。失敗したらもう一度だよ。",
  "Ha! Sharp tongue. Nice to meet you, {name}. Catch!|¡Ja! Qué ingenio. Encantada, {name}. ¡Atrapa!|あはは、言うね。よろしく、{name}。取って！",
  "Watching is fine. Just don’t stay on the bench forever. Confidence comes with practice.|Puedes mirar, pero no te quedes en el banco para siempre. La práctica da confianza.|見学もいいけど、ずっとベンチにいないでね。練習で自信がつくよ。",
  "I like honesty. What are you hoping to find here?|Me gusta la sinceridad. ¿Qué esperas encontrar aquí?|正直な人が好き。ここで何を見つけたい？",
  "Good goal. You’ve already made one friend. Come back whenever you want.|Buena meta. Ya tienes una amiga. Vuelve cuando quieras.|いい目標だね。もう友達が一人できたよ。いつでもおいで。",
  "Fair enough. One step at a time. Let’s see where it leads.|Es justo. Un paso a la vez. Veamos adónde te lleva.|そうだね。一歩ずつ進もう。どこに着くかな。",
  "See you, {name}! Rest is part of training, too.|¡Nos vemos, {name}! Descansar también es entrenar.|またね、{name}！休むのも練習だよ。",
  "Back on court? A short workout and a long talk today. Ready?|¿Otra vez aquí? Hoy entrenamos poco y hablamos mucho. ¿Listo?|また来たね。今日は短い練習と長いお話。いい？",
  "Small victory! Compare yourself to yesterday’s you. Well done!|¡Una pequeña victoria! Compárate contigo mismo ayer. ¡Bien hecho!|小さな勝利だね！昨日の自分と比べてみて。よくやった！",
  "Hi, I’m Monika. Welcome to the literature club. There’s always a spare chair.|Soy Monika. Bienvenido al club literario. Siempre hay una silla libre.|モニカです。文芸部へようこそ。席はいつでも空いてるよ。",
  "What brought you here? Books or curiosity?|¿Qué te trajo aquí? ¿Los libros o la curiosidad?|ここに来たのは本が好きだから？それとも好奇心？",
  "We all want to be heard. Even a character on a screen hopes to be more than a few lines of text.|Todos queremos ser escuchados. Incluso un personaje quiere ser más que unas líneas.|誰だって話を聞いてほしい。画面の中の人も数行の文字以上でありたいの。",
  "Write one honest line. It could make someone feel less alone.|Escribe una línea sincera. Puede hacer que alguien se sienta menos solo.|正直な一行を書いて。誰かの孤独を和らげるかもしれないよ。",
  "Giffany cares deeply about everyone here. You can have more than one friend.|A Giffany le importan todos aquí. Puedes tener más de una amistad.|ギファニーはみんなを大切にしてる。友達は一人だけじゃなくていいよ。",
  "Light between the lines, daylight fading in the room. Leave a trace behind, bring a distant shadow close.|Luz entre líneas, el día se va. Deja una huella, una sombra vendrá.|行間に光、教室に夕暮れ。足跡を残せば、影が近づく。",
  "Thanks for listening, {name}. Next time let’s read something of yours.|Gracias por escuchar, {name}. La próxima vez leamos algo tuyo.|聞いてくれてありがとう、{name}。次はあなたの作品を読もうね。",
  "Good to see you again. A conversation without a scripted ending makes a wonderful story.|Me alegra verte. Una charla sin final escrito puede ser una gran historia.|また会えてうれしい。結末の決まっていない会話も素敵な物語だね。",
];
const answers = [
  "Of course!~How about a date first?~Look, a squid!~Music. Every story needs a soundtrack.~Programming. I love figuring things out.~Books and theatre.~Burgers sound great.~I’ll explore first.~I like it here with you.~Tell me a secret.~Let’s chat.~I’m ready!~Is that your way of saying hello?~I’ll just watch.~I want courage and friends.~Still figuring it out.~Let’s beat my record!~Let’s talk.~Maybe later.~Tell me your story.~I write, but I’m shy.~Giffany mentioned you.~Let’s chat.~Read your poem again.~I’ll take a walk.",
  "¡Claro!~¿Una cita primero?~¡Mira, un calamar!~Música. Cada historia tiene su banda sonora.~Programar. Me gusta entender las cosas.~Libros y teatro.~Me encantan las hamburguesas.~Primero exploraré.~Me gusta estar aquí contigo.~Cuéntame un secreto.~Hablemos.~¡Estoy listo!~¿Es tu forma de saludar?~Solo miraré.~Quiero valor y amigos.~Todavía no lo sé.~¡Voy a batir mi récord!~Hablemos.~Quizá después.~Cuéntame tu historia.~Escribo, pero me da vergüenza.~Giffany habló de ti.~Hablemos.~Lee tu poema otra vez.~Voy a pasear.",
  "もちろん！~先にデートしない？~見て、イカだ！~音楽。物語には曲が必要だ。~プログラミング。仕組みを知りたい。~本と演劇。~ハンバーガーがいい！~先に見て回るよ。~君といると落ち着く。~秘密を教えて。~お話ししよう。~準備できた！~それが君の挨拶？~今日は見学するよ。~勇気と友達がほしい。~まだわからない。~記録に挑戦！~話そう。~また今度。~君の物語を聞きたい。~書くけど、見せるのは恥ずかしい。~ギファニーに聞いたよ。~話そう。~もう一度詩を読んで。~散歩に行こう。",
];
if (lang) {
  let i = 0;
  const choices = answers[lang - 1].split("~");
  Object.values(RA_STORY.nodes).forEach((n, j) => {
    n.text = translated[j].split("|")[lang - 1];
    n.choices?.forEach((v) => (v.text = choices[i++]));
  });
}
