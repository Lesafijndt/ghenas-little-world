export const ru = {
  title: "Маленький мир Гены",
  subtitle: "Маленький мир для птицы с большим характером.",
  names: {
    Ghena: "Гена",
    Irina: "Ирина",
    Huigi: "Huigi",
    Silvestru: "Silvestru",
    Ksiusha: "Ksiusha",
    Niunea: "Niunea",
    Kesha: "Kesha",
    Riki: "Рики",
    "Visiting cat": "Серый гость",
  },
  weather: {
    Clear: "Ясно",
    Cloudy: "Облачно",
    Rain: "Дождь",
    Wind: "Ветер",
    Mist: "Туман",
  },
  targets: {
    body: "Оперение",
    face: "Голова",
    cheek: "Щёки",
    wing: "Крылья",
    crest: "Хохолок",
    grass: "Трава",
    flowers: "Цветы",
    cat: "Шёрстка Huigi",
    dog: "Шёрстка Рики",
    outfit: "Одежда Ирины",
    skin: "Кожа Ирины",
  },
  tags: {
    trees: "Деревья",
    flowers: "Цветы",
    fence: "Ограда",
    cottage: "Домик",
    animals: "Животные",
  },
  events: {
    feeding: "Кормление",
    visitor: "Гость",
    butterflies: "Бабочки",
    rain: "Дождик",
    car: "Машина",
    hush: "Ночная тишина",
  },
};
export const nameRu = (name: string) =>
  (ru.names as Record<string, string>)[name] || name;
export const weatherRu = (name: string) =>
  (ru.weather as Record<string, string>)[name] || name;
export const messages: Record<string, string> = {
  "No saved garden yet.": "Сохранённого дня пока нет.",
  "Back on little wings. You can move or land whenever you like.":
    "Снова на крылышках. Можно лететь дальше или приземлиться.",
  "A gentle hello to Irina.": "Тихое приветствие Ирине.",
  "Irina offers a gentle hello.": "Ирина ласково здоровается.",
  " answers with a curious, friendly look.":
    " смотрит с любопытством и дружелюбием.",
  "A lovely little snack.": "Прекрасный маленький перекус.",
  "A cool sip of water.": "Глоток прохладной воды.",
  "A quiet hello. The garden says hello back.":
    "Тихое приветствие. Сад отвечает тебе.",
  "A little hello to the garden.": "Маленький привет всему саду.",
  "The garden needs WebGL": "Для сада нужен WebGL",
  "Try a browser with hardware acceleration enabled, then reload.":
    "Включите аппаратное ускорение в браузере и обновите страницу.",
  "Try again": "Попробовать снова",
  "Local reference storage is unavailable in this browser.":
    "Этот браузер не разрешает локальное хранение образцов. Проверьте настройки сайта.",
  "Private by design. Photos stay on this device. Only downscaled, re-encoded thumbnails and sampled colors are stored in IndexedDB. Originals and metadata are discarded; EXIF/GPS is never inspected.":
    "Фотографии остаются только на этом устройстве. В IndexedDB сохраняются уменьшенные копии без исходных метаданных и выбранные цвета. Оригиналы не хранятся; EXIF и GPS не считываются.",
  "＋ Choose images": "＋ Выбрать фотографии",
  "Import Takeout folder": "Открыть папку Takeout",
  "Local references cleared.": "Локальные образцы удалены.",
  "Clear all": "Удалить всё",
  "JPEG, PNG, WebP, and HEIC when your browser supports it. No cloud connector, ZIP import, or semantic AI analysis. Folder imports skip JSON sidecars. Up to 60 images per selection.":
    "Подходят JPEG, PNG, WebP и HEIC, если браузер его поддерживает. Подключения к облаку, распаковки ZIP и анализа изображений ИИ нет. JSON-файлы пропускаются. За один раз можно выбрать до 60 фотографий.",
  "Apply sampled color to": "Применить цвет к",
  "Making private thumbnails…": "Создаём локальные миниатюры…",
  "Inspiration tags": "Подсказка для вдохновения",
  "Choose a manual tag": "Выберите подсказку вручную",
  Remove: "Удалить",
  "Your own bird sounds": "Свои записи птицы",
  "Import a local recording first, and turn sound on.":
    "Сначала выберите локальную запись и включите звук.",
  "Play local recording": "Послушать запись",
  "Session recording forgotten.": "Запись текущего сеанса удалена из памяти.",
  "Forget recording": "Забыть запись",
  "Optional recording preview, session only. Nothing is uploaded or retained. Bundled natural cockatiel calls remain available.":
    "Своя запись доступна только в этом сеансе. Она никуда не отправляется и не сохраняется. Встроенные естественные голоса кореллы остаются доступны.",
  "I own this recording or have permission to use it.":
    "Эта запись моя, или у меня есть разрешение на её использование.",
  "Choose local bird recording": "Выбрать запись птицы",
  "Could not decode this audio. Use a browser-supported recording under 30 seconds.":
    "Не удалось прочитать звук. Выберите запись до 30 секунд в формате, который поддерживает браузер.",
  "Move relative to your camera": "Движение относительно камеры",
  "Run on the ground": "Бег по земле",
  "Take off / hold to climb": "Взлететь / удерживать для подъёма",
  "Q": "Q",
  "Descend / land softly": "Снизиться / мягко приземлиться",
  "Little ground hop": "Подпрыгнуть на земле",
  "Eat, drink, greet; near Irina: scratches, kiss or hand perch":
    "Поесть, попить, поздороваться; рядом с Ириной — ласка и рука",
  "Chirp / big happy call": "Чирикнуть / громко позвать",
  "Drag / wheel": "Перетаскивание / колесо",
  "Orbit / zoom the camera": "Повернуть / приблизить камеру",
  "Follow → close → overhead → free":
    "Слежение → крупно → сверху → свободная камера",
  "Photo mode / pause": "Фоторежим / пауза",
  "Welcome home, little one. Hold Space to take flight.": "С возвращением!",
  "Your garden is saved on this device.":
    "Ваш день в саду сохранён на этом устройстве.",
  "Storage is unavailable. Export a save file instead.":
    "Хранилище недоступно. Скачайте файл сохранения.",
  "Photograph saved.": "Снимок сохранён.",
  "Interactive 3D countryside garden":
    "Интерактивный трёхмерный деревенский сад",
  "Ghena peeking from a cardboard box": "Гена выглядывает из картонной коробки",
  "little wings": "Маленький мир Гены",
  "A GARDEN OF YOUR OWN": "СВОЙ МАЛЕНЬКИЙ САД",
  "· Day in the garden": "· День в саду",
  "Open discovery journal": "Открыть дневник открытий",
  Journal: "Дневник",
  "Enter photo mode": "Включить фоторежим",
  "Photo mode": "Фоторежим",
  Photo: "Фото",
  "Pause game": "Пауза",
  "YOU ARE HERE": "ВЫ СЕЙЧАС ЗДЕСЬ",
  "The open garden": "Сад под открытым небом",
  "On little wings": "На крылышках",
  "A lovely place to perch": "Уютное место для отдыха",
  "Ghena’s little ordinary day.": "Обыкновенный маленький день Гены.",
  wander: "гулять",
  fly: "лететь",
  chirp: "чирикнуть",
  "All controls ↗": "Все клавиши ↗",
  "Spend a moment with Irina": "Побыть с Ириной",
  "Say hello to ": "Поздороваться: ",
  "Enjoy some seeds": "Поклевать семечки",
  "Have a little drink": "Попить водички",
  "Say hello to the cats": "Поздороваться с котами",
  "Explore this little place": "Исследовать это местечко",
  "Say hello to the garden": "Поздороваться с садом",
  "Open bird actions": "Открыть действия Гены",
  Lift: "Вверх",
  Down: "Вниз",
  Greet: "Привет",
  Chirp: "Чирик",
  "Gentle head scratches": "Ласково чешем хохолок",
  "A little kiss on the head": "Маленький поцелуй в макушку",
  "Perched on Irina’s hand": "На ладони у Ирины",
  "Move or press Escape to leave":
    "Двигайтесь или нажмите Escape, чтобы закончить",
  "Finish this moment": "Закончить",
  "A LITTLE MOMENT": "МАЛЕНЬКОЕ МГНОВЕНИЕ",
  "Through your eyes": "Твоими глазами",
  "Drag to compose · scroll to zoom · the garden is still":
    "Перетаскивание — ракурс · колесо — масштаб · сад замер",
  "↓ Save photograph": "↓ Сохранить снимок",
  "Leave photo mode": "Выйти из фоторежима",
  "LITTLE WINGS": "МАЛЕНЬКИЙ МИР ГЕНЫ",
  "Close dialog": "Закрыть окно",
  "A SMALL BIRD. A WHOLE WORLD.": "МАЛЕНЬКАЯ ПТИЦА. ЦЕЛЫЙ МИР.",
  Ghena: "Гена",
  Little: "Маленький",
  Wings: "мир Гены",
  "Follow the sunlight. Befriend the garden.":
    "Маленький мир для птицы с большим характером.",
  "Find the extraordinary in a little ordinary day.":
    "Найди чудесное в обыкновенном дне.",
  "Start exploring": "Начать прогулку",
  "Continue your day": "Продолжить день",
  "How to play": "Как играть",
  Settings: "Настройки",
  "MADE FOR SLOW AFTERNOONS": "ДЛЯ НЕТОРОПЛИВЫХ ДНЕЙ",
  "A little rest. Your garden will be here.":
    "Немного отдыха. Сад никуда не денется.",
  "Resume exploring →": "Продолжить прогулку →",
  "Save your day": "Сохранить день",
  "Saved day restored.": "Сохранённый день восстановлен.",
  "Load saved day": "Загрузить день",
  "Your little flock": "Твоя маленькая компания",
  "Local inspirations": "Локальные образцы",
  "Garden settings": "Настройки сада",
  "Discovery journal": "Дневник открытий",
  "Export save ↓": "Скачать сохранение ↓",
  "Import save ↑": "Открыть сохранение ↑",
  "Choose a save file smaller than 1 MB.":
    "Выберите файл сохранения меньше 1 МБ.",
  "Imported your saved garden.": "Сохранённый сад загружен из файла.",
  "There is no score, no hurry, and nowhere you have to be.":
    "Здесь нет очков, спешки и обязательных дел.",
  "Land gently on the feeding table, bench, walnut branch, or front fence to perch. Free camera uses WASD, Space and Q independently of your bird; drag to look. On touch screens, use the movement pad and Lift / Down buttons. Open ♡ for preening, stretching, and other little rituals.":
    "Мягко садись на столик с кормом, скамейку, ветку или ограду. В свободной камере WASD, Space и Q двигают только камеру; перетаскивание меняет взгляд. На телефоне есть стрелки и кнопки подъёма и снижения. В меню ♡ можно почистить пёрышки, потянуть крылья и отдохнуть.",
  "Let’s explore →": "Пойдём гулять →",
  "A small, gentle moment with Irina.": "Немного ласки от Ирины.",
  "Ghena can flutter onto her offered hand, then return to this spot. Move or press Escape to leave at any time.":
    "Гена подлетит на протянутую ладонь, а затем вернётся сюда. Можно двигаться или нажать Escape, чтобы закончить в любой момент.",
  "Ask for head scratches": "Почесать хохолок",
  "A little kiss": "Поцелуй",
  "Perch on hand": "Посидеть на руке",
  "Come within a step of Irina and land first.":
    "Подойдите ближе к Ирине и сначала приземлитесь.",
  "Nearby only. Irina offers a steady palm; Ghena approaches on his own wings.":
    "Только рядом с Ириной. Она протягивает ладонь, а Гена сам подлетает к ней.",
  "Small rituals, for a very small bird.":
    "Маленькие привычки маленькой птицы.",
  "Preen feathers": "Почистить пёрышки",
  Scratch: "Почесаться",
  Sleep: "Поспать",
  "Stretch wings": "Потянуть крылья",
  "Happy dance": "Радостный танец",
  "Look around": "Осмотреться",
  "Little chirp": "Тихо чирикнуть",
  "Big call": "Громко позвать",
  Hop: "Подпрыгнуть",
  "Twelve small wonders. Let curiosity be your compass.":
    "Двенадцать маленьких чудес. Пусть любопытство ведёт тебя.",
  "of 12 moments found": "из 12 открытий найдено",
  "An undiscovered corner": "Неизведанный уголок",
  "A little wandering will lead you here.":
    "Немного прогулки — и ты найдёшь это место.",
  "Garden happenings": "События в саду",
  "Preview a quiet story beat. These can also arrive during your day.":
    "Посмотреть маленькое событие. Они случаются и сами во время прогулки.",
  "Ghena, Huigi, Ksiusha, Niunea, Silvestru, Kesha, Riki, and Irina. Familiar faces in a fictional little garden.":
    "Гена, Huigi, Ksiusha, Niunea, Silvestru, Kesha, Рики и Ирина. Знакомая компания в вымышленном маленьком саду.",
  "Crest feathers": "Размер хохолка",
  "Tail length": "Длина хвоста",
  "Changes appear in the garden immediately and are included in your save.":
    "Изменения сразу видны в саду и входят в сохранение.",
  "Back to the garden →": "Вернуться в сад →",
  "Garden weather": "Погода в саду",
  "Time of day": "Время суток",
  "Graphics quality": "Качество графики",
  "Low — lighter garden": "Низкое — легче для устройства",
  Medium: "Среднее",
  "High — soft shadows": "Высокое — мягкие тени",
  "Reduce decorative motion": "Уменьшить декоративные движения",
  "A friendly gardener": "Показывать Ирину",
  "Garden sounds": "Звуки сада",
  "Mute all sounds": "Выключить все звуки",
  Music: "Музыка",
  Ambience: "Окружение",
  Animals: "Животные",
  Effects: "Эффекты",
  "Real cockatiel calls by Joseph SARDIN / BigSoundBank (CC0). These are species recordings, not Ghena’s own recorded voice. Music and wind remain original procedural sounds. Audio begins only when you start exploring.":
    "Настоящие голоса кореллы: Joseph SARDIN / BigSoundBank, CC0. Это записи птиц этого вида, а не самого Гены. Музыка и ветер созданы программно. Звук включается после начала прогулки.",
  "YOUR AFTERNOON AWAITS": "ТВОЙ ДЕНЬ УЖЕ ЖДЁТ",
  "A familiar garden.": "Знакомый сад.",
  "A different point of view.": "Совсем другой взгляд.",
  "A moment with Irina": "Немного ласки",
  "Welcome to Little Wings": "Добро пожаловать в Маленький мир Гены",
  "A moment to rest": "Время отдохнуть",
  "The little journal": "Маленький дневник",
  "Make yourself at home": "Устраивайся поудобнее",
  "A gentle beginning": "Первые шаги",
  "Little bird rituals": "Птичьи привычки",
  "Bird · ivory feathers": "Гена · светлое оперение",
  "Bird · yellow face": "Гена · жёлтая голова",
  "Bird · orange cheeks": "Гена · оранжевые щёчки",
  "Bird · wing feathers": "Гена · крылья",
  "Bird · crest & tail": "Гена · хохолок и хвост",
  "Garden · meadow": "Сад · трава",
  "Garden · flowers": "Сад · цветы",
  "Huigi · ginger coat": "Huigi · рыжая шёрстка",
  "Riki · golden coat": "Рики · золотистая шёрстка",
  "Irina · clothes": "Ирина · одежда",
  "Irina · skin": "Ирина · кожа",
  "A few fresh seeds have appeared at the breakfast table.":
    "На столике появились свежие семечки.",
  "The gardener stops to say a gentle hello.":
    "Ирина остановилась, чтобы ласково поздороваться.",
  "Butterflies are gathering in the chamomile.":
    "Над ромашками собираются бабочки.",
  "A soft shower is passing through the garden.":
    "Над садом проходит тихий дождик.",
  "A quiet visitor has parked beyond the old gate.":
    "За воротами тихо припарковалась машина гостя.",
  "The garden settles into a peaceful nighttime hush.":
    "Сад засыпает в спокойной ночной тишине.",
  "Choose images smaller than 35 MB.": "Выберите фотографии меньше 35 МБ.",
  "The little porch": "Маленькое крыльцо",
  "A warm doorstep and a whole day ahead.":
    "Тёплый порог, а впереди — целый день.",
  "Breakfast table": "Столик с завтраком",
  "A few sunflower seeds, left just for small visitors.":
    "Немного семечек подсолнечника для маленьких гостей.",
  "The blue bowl": "Голубая поилка",
  "Clouds fit inside a bowl of water.":
    "Даже облака помещаются в мисочке с водой.",
  "Walnut lookout": "Дозор на дереве",
  "Every leaf has its own patch of sunlight.":
    "У каждого листочка есть свой кусочек солнца.",
  "The quiet bench": "Тихая скамейка",
  "A good place to sit without doing anything.":
    "Хорошее место, чтобы просто посидеть.",
  "Hen corner": "Куриный уголок",
  "The hens have strong opinions about breakfast.":
    "У курочек своё мнение о правильном завтраке.",
  "The whispering corn": "Шепчущая кукуруза",
  "Green sails rustle in the breeze.": "Зелёные паруса шелестят на ветру.",
  "Chamomile meadow": "Ромашковая полянка",
  "Tiny white suns in a sea of green.":
    "Маленькие белые солнышки в зелёном море.",
  "The old gate": "Старые ворота",
  "Beyond the gate, fields go on forever.":
    "За воротами поля тянутся до горизонта.",
  "A secret afternoon": "Тайный уголок",
  "A sheltered pocket of garden, just yours.":
    "Укрытый уголок сада, только для тебя.",
  "Music in the air": "Музыка на ветру",
  "A breeze plays the smallest song.": "Ветер играет самую маленькую песню.",
  "The sunbeam club": "Клуб солнечных зайчиков",
  "Membership requires a very good nap.":
    "Для вступления нужно как следует вздремнуть.",
  "The hens found a little breakfast.": "Курочки нашли немного завтрака.",
  "A butterfly is visiting the flowers.": "Бабочка прилетела к цветам.",
  "Huigi is investigating the path.": "Huigi исследует дорожку.",
  "A sunbeam has a new sleepy owner.":
    "У солнечного пятнышка появился сонный хозяин.",
  "This is not a Little Wings save.":
    "Это не сохранение игры «Маленький мир Гены».",
  "This save is damaged or from another version.":
    "Сохранение повреждено или создано в другой версии. Выберите другой файл.",
  "Choose a recording under30seconds.":
    "Выберите запись длительностью до 30 секунд.",
  "Call unavailable": "Запись кореллы недоступна. Перезагрузите страницу.",
};
export const t = (key: string) => messages[key] || key;
export function safeError(error: unknown) {
  const text = error instanceof Error ? error.message : "";
  return Object.values(messages).includes(text) ||
    text.includes(": браузер не смог прочитать изображение.")
    ? text
    : "Не удалось выполнить действие. Попробуйте ещё раз или выберите другой файл.";
}
