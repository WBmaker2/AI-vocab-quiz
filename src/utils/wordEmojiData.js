// 초등 영어 단어 카드에 바로 쓸 수 있는 기본 이모지 사전.
// 키는 소문자 영문만 남긴 형태다. (예: "ice cream" -> icecream, "T-shirt" -> tshirt)
export const WORD_EMOJI = {
  // 과일
  fruit: "🍎", apple: "🍎", banana: "🍌", orange: "🍊", strawberry: "🍓", grape: "🍇",
  watermelon: "🍉", peach: "🍑", pear: "🍐", pineapple: "🍍", lemon: "🍋",
  cherry: "🍒", blueberry: "🫐", berry: "🫐", mango: "🥭", kiwi: "🥝",
  coconut: "🥥", avocado: "🥑", tomato: "🍅", melon: "🍈", olive: "🫒",

  // 채소·곡물
  vegetable: "🥦", potato: "🥔", sweetpotato: "🍠", carrot: "🥕", onion: "🧅", garlic: "🧄",
  cucumber: "🥒", pumpkin: "🎃", corn: "🌽", mushroom: "🍄", broccoli: "🥦",
  cabbage: "🥬", lettuce: "🥬", spinach: "🥬", pepper: "🌶️", bellpepper: "🫑",
  eggplant: "🍆", peas: "🫛", bean: "🫘", greenbean: "🫛", peanut: "🥜",
  chestnut: "🌰",

  // 고기·해산물·달걀
  meat: "🥩", beef: "🥩", pork: "🥓", chicken: "🐔", friedchicken: "🍗",
  fish: "🐟", salmon: "🐟", tuna: "🐟", shrimp: "🦐", crab: "🦀",
  lobster: "🦞", squid: "🦑", octopus: "🐙", egg: "🥚", friedegg: "🍳",
  bacon: "🥓", sausage: "🌭", steak: "🥩", ham: "🍖", turkey: "🦃",

  // 빵·간식·디저트
  bread: "🍞", toast: "🍞", baguette: "🥖", croissant: "🥐", pretzel: "🥨",
  bagel: "🥯", pancake: "🥞", waffle: "🧇", rice: "🍚", noodle: "🍜",
  noodles: "🍜", ramen: "🍜", pasta: "🍝", spaghetti: "🍝", pizza: "🍕",
  hamburger: "🍔", cheeseburger: "🍔", sandwich: "🥪", hotdog: "🌭",
  fries: "🍟", frenchfries: "🍟", cheese: "🧀", butter: "🧈", milk: "🥛",
  yogurt: "🥛", icecream: "🍦", cake: "🍰", birthdaycake: "🎂",
  cookie: "🍪", candy: "🍬", chocolate: "🍫", donut: "🍩", pie: "🥧",
  cupcake: "🧁", honey: "🍯", jam: "🫙", cereal: "🥣", soup: "🍲",
  salad: "🥗", sushi: "🍣", taco: "🌮", burrito: "🌯", dumpling: "🥟",
  curry: "🍛", popcorn: "🍿", snack: "🍿", picnic: "🧺", salt: "🧂",
  sugar: "🍬", food: "🍽️", meal: "🍽️", breakfast: "🍳", lunch: "🍱",
  dinner: "🍽️", dessert: "🍰", fastfood: "🍔", oatmeal: "🥣",
  tofu: "🍲", kimchi: "🥬", bibimbap: "🍚", bulgogi: "🥩",
  tteokbokki: "🌶️",

  // 음료·식기
  water: "💧", juice: "🧃", orangejuice: "🧃", applejuice: "🧃",
  tea: "🍵", greentea: "🍵", coffee: "☕", hotchocolate: "☕",
  soda: "🥤", cola: "🥤", lemonade: "🍋", smoothie: "🥤",
  milkshake: "🥤", fork: "🍴", spoon: "🥄", knife: "🔪", plate: "🍽️",
  bowl: "🥣", cup: "🥤", glass: "🥛", bottle: "🧴",

  // 동물
  dog: "🐶", puppy: "🐶", cat: "🐱", kitten: "🐱", rabbit: "🐰",
  hare: "🐇", mouse: "🐭", rat: "🐀", hamster: "🐹", squirrel: "🐿️",
  hedgehog: "🦔", beaver: "🦫", otter: "🦦", skunk: "🦨", raccoon: "🦝",
  badger: "🦡", bat: "🦇", cow: "🐄", pig: "🐷", sheep: "🐑",
  goat: "🐐", horse: "🐴", donkey: "🫏", camel: "🐫", llama: "🦙",
  elephant: "🐘", giraffe: "🦒", zebra: "🦓", hippo: "🦛",
  hippopotamus: "🦛", rhino: "🦏", rhinoceros: "🦏", kangaroo: "🦘",
  koala: "🐨", panda: "🐼", bear: "🐻", polarbear: "🐻‍❄️", tiger: "🐯",
  lion: "🦁", leopard: "🐆", cheetah: "🐆", monkey: "🐵", gorilla: "🦍",
  orangutan: "🦧", sloth: "🦥", deer: "🦌", moose: "🫎", fox: "🦊",
  wolf: "🐺", boar: "🐗", bison: "🦬", buffalo: "🐃", whale: "🐋",
  dolphin: "🐬", shark: "🦈", blowfish: "🐡", tropicalfish: "🐠",
  seal: "🦭", turtle: "🐢", tortoise: "🐢", crocodile: "🐊",
  alligator: "🐊", snake: "🐍", lizard: "🦎", dinosaur: "🦖",
  dragon: "🐉", unicorn: "🦄", frog: "🐸", toad: "🐸", bird: "🐦",
  hen: "🐔", rooster: "🐓", chick: "🐤", duck: "🦆", goose: "🪿",
  peacock: "🦚", parrot: "🦜", owl: "🦉", eagle: "🦅", penguin: "🐧",
  swan: "🦢", dove: "🕊️", seagull: "🐦", ant: "🐜", bee: "🐝",
  beetle: "🪲", butterfly: "🦋", caterpillar: "🐛", ladybug: "🐞",
  spider: "🕷️", spiderweb: "🕸️", snail: "🐌", worm: "🪱",
  mosquito: "🦟", fly: "🪰", cricket: "🦗", cockroach: "🪳",
  scorpion: "🦂", nest: "🪹", feather: "🪶", paw: "🐾", bone: "🦴",
  calf: "🐄", lamb: "🐑", piglet: "🐷", foal: "🐴", cub: "🐻",
  starfish: "⭐", jellyfish: "🪼", coral: "🪸", shell: "🐚",
  pearl: "🦪", oyster: "🦪", clam: "🦪",

  // 자연·날씨
  sun: "☀️", sunny: "☀️", moon: "🌙", star: "⭐", sky: "🌤️",
  cloud: "☁️", cloudy: "☁️", rain: "🌧️", rainy: "🌧️", snow: "❄️",
  snowy: "🌨️", wind: "🌬️", windy: "🌬️", storm: "⛈️", thunder: "⚡",
  lightning: "⚡", rainbow: "🌈", fog: "🌫️", weather: "🌤️",
  temperature: "🌡️", hot: "🔥", cold: "🥶", warm: "🌤️", cool: "😎",
  tree: "🌳", pinetree: "🌲", palmtree: "🌴", flower: "🌸", rose: "🌹",
  tulip: "🌷", sunflower: "🌻", daisy: "🌼", cherryblossom: "🌸",
  grass: "🌿", leaf: "🍃", leaves: "🍂", plant: "🪴", seed: "🌱",
  sprout: "🌱", forest: "🌲", mountain: "⛰️", hill: "🏞️", river: "🏞️",
  lake: "🏞️", sea: "🌊", ocean: "🌊", beach: "🏖️", island: "🏝️",
  desert: "🏜️", cave: "🕳️", rock: "🪨", stone: "🪨", sand: "🏖️",
  soil: "🟫", earth: "🌍", world: "🌍", nature: "🌿", fire: "🔥",
  air: "🌬️", ice: "🧊", steam: "♨️", smoke: "💨", bubble: "🫧",
  light: "💡", dark: "🌑", shadow: "👤", bush: "🌳", vine: "🌿",
  branch: "🌿", trunk: "🌳", root: "🌱", acorn: "🌰", maple: "🍁",
  oak: "🌳", bamboo: "🎋", cactus: "🌵", fern: "🌿", moss: "🌿",
  tornado: "🌪️", hurricane: "🌀", typhoon: "🌀", flood: "🌊",
  drought: "🏜️", hail: "🧊", sleet: "🌨️", dew: "💧", frost: "❄️",
  heat: "🔥", chill: "🥶", sunrise: "🌅", sunset: "🌇", foggy: "🌫️",
  stormy: "⛈️", humid: "💦", freezing: "🥶", boiling: "♨️",
  space: "🌌", planet: "🪐", mars: "🔴", galaxy: "🌌",
  universe: "🌌", comet: "☄️", meteor: "☄️", asteroid: "☄️",
  satellite: "🛰️", telescope: "🔭", alien: "👽", ufo: "🛸",

  // 집·가구
  house: "🏠", home: "🏠", apartment: "🏢", building: "🏢",
  bedroom: "🛏️", bathroom: "🚽", kitchen: "🍳", livingroom: "🛋️",
  diningroom: "🍽️", garage: "🚗", yard: "🏡", table: "🪑",
  sofa: "🛋️", couch: "🛋️", bed: "🛏️", pillow: "🛏️", blanket: "🛏️",
  lamp: "💡", mirror: "🪞", window: "🪟", door: "🚪", key: "🔑",
  lock: "🔒", telephone: "☎️", refrigerator: "🧊", fridge: "🧊",
  stove: "🔥", sink: "🚰", faucet: "🚰", toilet: "🚽", bathtub: "🛁",
  shower: "🚿", towel: "🧻", soap: "🧼", toothbrush: "🪥",
  toothpaste: "🪥", shampoo: "🧴", broom: "🧹", vacuum: "🧹",
  trash: "🗑️", trashcan: "🗑️", candle: "🕯️", box: "📦", package: "📦",
  elevator: "🛗", stairs: "🪜", roof: "🏠", wall: "🧱",
  fireplace: "🔥", heater: "🔥", fan: "🪭", curtain: "🪟",
  shelf: "🗄️", drawer: "🗄️", closet: "🚪", washingmachine: "🧺",
  dryer: "🧺", dishwasher: "🍽️", microwave: "📡",

  // 옷·소지품
  shirt: "👕", tshirt: "👕", pants: "👖", jeans: "👖", shorts: "🩳",
  skirt: "👗", dress: "👗", coat: "🧥", jacket: "🧥", sweater: "🧥",
  hoodie: "🧥", socks: "🧦", shoes: "👟", sneakers: "👟", boots: "🥾",
  sandals: "🩴", slippers: "🩴", hat: "🧢", cap: "🧢", glasses: "👓",
  sunglasses: "🕶️", gloves: "🧤", scarf: "🧣", belt: "👖", watch: "⌚",
  ring: "💍", necklace: "📿", earrings: "💎", bag: "👜", purse: "👛",
  wallet: "👛", backpack: "🎒", schoolbag: "🎒", umbrella: "☂️",
  raincoat: "🧥", swimsuit: "🩱", uniform: "👔", tie: "👔", button: "🔘",
  pajamas: "🩳", suit: "🤵", vest: "🦺", apron: "🥼", mask: "😷",
  helmet: "⛑️", earmuffs: "🎧", flipflops: "🩴",

  // 몸
  head: "👤", face: "😊", hair: "💇", eye: "👁️", eyes: "👀",
  ear: "👂", nose: "👃", mouth: "👄", tooth: "🦷", teeth: "🦷",
  tongue: "👅", neck: "🧣", shoulder: "🤷", arm: "💪", hand: "✋",
  finger: "👆", thumb: "👍", leg: "🦵", foot: "🦶", toe: "🦶",
  knee: "🦵", back: "🔙", heart: "❤️", brain: "🧠", blood: "🩸",
  muscle: "💪", body: "🧍", lip: "👄", lips: "👄", wrist: "⌚",
  ankle: "🦶", elbow: "💪", nail: "💅", fingernail: "💅",

  // 가족·사람
  family: "👨‍👩‍👧‍👦", father: "👨", dad: "👨", mother: "👩", mom: "👩",
  parents: "👨‍👩‍👧", brother: "👦", sister: "👧", grandfather: "👴",
  grandpa: "👴", grandmother: "👵", grandma: "👵", uncle: "👨",
  aunt: "👩", cousin: "🧑", baby: "👶", boy: "👦", girl: "👧",
  son: "👦", daughter: "👧", husband: "🤵", wife: "👰",
  grandson: "👦", granddaughter: "👧", nephew: "👦", niece: "👧",
  twin: "👯", relative: "👨‍👩‍👧",
  man: "👨", woman: "👩", friend: "🧑‍🤝‍🧑", bestfriend: "🧑‍🤝‍🧑",
  classmate: "🧑‍🤝‍🧑", neighbor: "🏘️", people: "👥", person: "🧑",
  i: "🙋", you: "👉", he: "👦", she: "👧", we: "👥", they: "👥",
  it: "📦", me: "🙋", my: "👤", your: "👉", his: "👦", her: "👧",
  our: "👥", their: "👥",

  // 직업
  teacher: "🧑‍🏫", student: "🧑‍🎓", doctor: "🧑‍⚕️", nurse: "🧑‍⚕️",
  dentist: "🦷", vet: "🐾", farmer: "🧑‍🌾", cook: "🍳", chef: "🧑‍🍳",
  police: "👮", policeofficer: "👮", firefighter: "🧑‍🚒",
  pilot: "🧑‍✈️", driver: "🚗", singer: "🎤", actor: "🎭",
  artist: "👨‍🎨", writer: "✍️", scientist: "🔬", engineer: "⚙️",
  programmer: "💻", lawyer: "⚖️", soldier: "🪖", astronaut: "🧑‍🚀",
  dancer: "💃", musician: "🎸", photographer: "📷", reporter: "📰",
  baker: "🧑‍🍳", waiter: "🧑‍🍳", mailcarrier: "📬", busdriver: "🚌",
  taxidriver: "🚕", zookeeper: "🦁", gardener: "🌱", clown: "🤡",
  king: "🤴", queen: "👸", prince: "🤴", princess: "👸", hero: "🦸",
  pirate: "🏴‍☠️", fairy: "🧚", hairdresser: "💇",
  carpenter: "🔨", plumber: "🔧", mechanic: "🔧", coach: "🏋️",
  referee: "🟨", lifeguard: "🏊", tourguide: "🗺️",
  businessman: "💼", businesswoman: "💼", officeworker: "💼",
  volunteer: "🤝", president: "🏛️", mayor: "🏛️", judge: "⚖️",
  knight: "🛡️", wizard: "🧙", ghost: "👻", monster: "👹",
  mermaid: "🧜", superhero: "🦸", santa: "🎅", snowman: "⛄",
  angel: "👼",

  // 감정·인사
  smile: "😊", laugh: "😂", cry: "😢", happy: "😊", sad: "😢",
  angry: "😠", scared: "😨", surprised: "😲", sleepy: "😴",
  tired: "😫", hungry: "🍽️", thirsty: "🥤", sick: "🤒", fine: "👌",
  okay: "👌", excited: "🤩", bored: "🥱", worried: "😟", proud: "😌",
  shy: "😳", silly: "🤪", funny: "😂", love: "❤️", like: "👍",
  hate: "👎", kiss: "😘", hug: "🤗", wave: "👋", hello: "👋",
  nervous: "😰", confused: "😕", disappointed: "😞",
  embarrassed: "😳", jealous: "😒", lonely: "😔", calm: "😌",
  relaxed: "😌", confident: "😎", curious: "🤔", grateful: "🙏",
  hopeful: "🌟", upset: "😠", comfortable: "😌",
  uncomfortable: "😣", frown: "☹️",
  hi: "👋", goodbye: "👋", bye: "👋", please: "🙏", sorry: "😔",
  thanks: "🙏", thankyou: "🙏", welcome: "🤗",
  congratulations: "🎉", goodluck: "🍀", cheer: "🎉", hooray: "🎉",

  // 학교·교실
  school: "🏫", classroom: "🏫", library: "📚", gym: "🏋️",
  playground: "🛝", cafeteria: "🍽️", office: "🏢", class: "🏫",
  lesson: "📚", homework: "📝", test: "📝", exam: "📝", quiz: "❓",
  grade: "💯", math: "🔢", mathematics: "🔢", science: "🔬",
  english: "🔤", korean: "🇰🇷", music: "🎵", art: "🎨",
  history: "📜", geography: "🌍", pe: "🏃",
  physicaleducation: "🏃", computer: "💻", coding: "💻",
  book: "📖", notebook: "📓", storybook: "📖", comicbook: "📚",
  magazine: "📰", newspaper: "📰", letter: "✉️", mail: "📬",
  postcard: "📮", stamp: "📮", envelope: "✉️", paper: "📄",
  picture: "🖼️", photo: "📷", camera: "📷", video: "🎥", movie: "🎬",
  song: "🎶", dance: "💃", piano: "🎹", guitar: "🎸", violin: "🎻",
  drum: "🥁", flute: "🪈", trumpet: "🎺", saxophone: "🎷",
  cello: "🎻", ukulele: "🎸", recorder: "🪈", xylophone: "🎼",
  band: "🎸", orchestra: "🎻", concert: "🎤", stage: "🎭",
  audience: "👥",
  microphone: "🎤", headphones: "🎧", radio: "📻", television: "📺",
  laptop: "💻", tablet: "📱", smartphone: "📱", phone: "📱",
  keyboard: "⌨️", monitor: "🖥️", printer: "🖨️", internet: "🌐",
  website: "🌐", email: "📧", message: "💬", password: "🔑",
  battery: "🔋", charger: "🔌", plug: "🔌", lightbulb: "💡",
  electricity: "⚡", pencil: "✏️", pen: "🖊️", eraser: "🧽",
  ruler: "📏", crayon: "🖍️", marker: "🖊️", scissors: "✂️",
  glue: "🧴", folder: "📁", file: "📁", calendar: "📅", map: "🗺️",
  globe: "🌍", flag: "🚩", lunchbox: "🍱", waterbottle: "🧴",
  desk: "🪑", chair: "🪑", blackboard: "📋", whiteboard: "📋",
  board: "📋", clock: "⏰", alarmclock: "⏰", pencilcase: "✏️",
  bookcase: "📚", bookshelf: "📚", chalk: "🖍️", microscope: "🔬",
  experiment: "🧪", laboratory: "🧪", beaker: "🧪", testtube: "🧪",
  magnifyingglass: "🔍",

  // 장소
  hospital: "🏥", pharmacy: "💊", bank: "🏦", postoffice: "🏤",
  policestation: "🚓", firestation: "🚒", market: "🛒",
  supermarket: "🛒", store: "🏪", shop: "🏪", restaurant: "🍽️",
  cafe: "☕", bakery: "🥐", museum: "🏛️", zoo: "🦁",
  aquarium: "🐠", amusementpark: "🎢", movietheater: "🎬",
  cinema: "🎬", airport: "✈️", station: "🚉", busstop: "🚏",
  hotel: "🏨", church: "⛪", temple: "🛕", castle: "🏰",
  bridge: "🌉", street: "🛣️", road: "🛣️", city: "🏙️", town: "🏘️",
  country: "🌍", village: "🏡", park: "🏞️", farm: "🚜", field: "🌾",
  garden: "🌷", bookstore: "📚", gasstation: "⛽", gas: "💨",
  stadium: "🏟️", theater: "🎭", swimmingpool: "🏊", waterpark: "🎢",

  // 교통
  car: "🚗", taxi: "🚕", bus: "🚌", schoolbus: "🚌", truck: "🚚",
  van: "🚐", bike: "🚲", bicycle: "🚲", motorcycle: "🏍️", train: "🚆",
  subway: "🚇", plane: "✈️", airplane: "✈️", helicopter: "🚁",
  ship: "🚢", boat: "⛵", sailboat: "⛵", ferry: "⛴️", rocket: "🚀",
  spaceship: "🚀", ambulance: "🚑", firetruck: "🚒", policecar: "🚓",
  tractor: "🚜", wagon: "🛻", scooter: "🛴", sled: "🛷",
  sleigh: "🛷", yacht: "🛥️", canoe: "🛶", kayak: "🛶",
  surfboard: "🏄", skateboard: "🛹", hotairballoon: "🎈",
  cablecar: "🚡", tram: "🚊", iceskates: "⛸️",
  rollerskates: "🛼",

  // 놀이·운동
  toy: "🧸", doll: "🪆", robot: "🤖", kite: "🪁", balloon: "🎈",
  ball: "⚽", puzzle: "🧩", game: "🎮", videogame: "🎮",
  boardgame: "🎲", blocks: "🧱", lego: "🧱", teddybear: "🧸",
  soccer: "⚽", football: "⚽", baseball: "⚾", basketball: "🏀",
  volleyball: "🏐", tennis: "🎾", badminton: "🏸", tabletennis: "🏓",
  pingpong: "🏓", swimming: "🏊", running: "🏃", jumping: "🤸",
  skating: "⛸️", skiing: "🎿", cycling: "🚴", hiking: "🥾",
  fishing: "🎣", camping: "🏕️", bowling: "🎳", boxing: "🥊",
  taekwondo: "🥋", judo: "🥋", golf: "⛳", rugby: "🏉", hockey: "🏑",
  archery: "🏹", gymnastics: "🤸", yoga: "🧘", exercise: "🏋️",
  workout: "🏋️", skate: "⛸️", ski: "🎿", cycle: "🚴", hike: "🥾",
  camp: "🏕️", surfing: "🏄", snowboarding: "🏂", wrestling: "🤼",
  fencing: "🤺", weightlifting: "🏋️", diving: "🤿", rowing: "🚣",
  sailing: "⛵", horseriding: "🏇", icehockey: "🏒",
  figureskating: "⛸️", yoyo: "🪀", marble: "🔮", chess: "♟️",
  cards: "🃏", jumprope: "🪢", hideandseek: "🙈",

  // 숫자·도형·색
  zero: "0️⃣", one: "1️⃣", two: "2️⃣", three: "3️⃣", four: "4️⃣",
  five: "5️⃣", six: "6️⃣", seven: "7️⃣", eight: "8️⃣", nine: "9️⃣",
  ten: "🔟", eleven: "🔢", twelve: "🔢", hundred: "💯", first: "🥇",
  second: "🥈", third: "🥉", fourth: "4️⃣", fifth: "5️⃣", number: "🔢",
  count: "🔢", color: "🎨", colour: "🎨", red: "🔴", yellow: "🟡",
  green: "🟢", blue: "🔵", purple: "🟣", pink: "🩷", brown: "🟤",
  black: "⚫", white: "⚪", gray: "🩶", grey: "🩶", gold: "🥇",
  silver: "🥈", circle: "⭕", square: "🔲", triangle: "🔺",
  rectangle: "🟦", diamond: "🔷", line: "➖", point: "📍", shape: "🔷",

  // 시간·날짜·계절
  time: "⏳", hour: "🕐", minute: "⏱️", hourglass: "⏳", day: "📅",
  week: "📅", month: "📅", year: "📅", today: "📅", tomorrow: "📅",
  yesterday: "📅", morning: "🌅", afternoon: "🌞", evening: "🌆",
  night: "🌙", noon: "🕛", midnight: "🕛", weekend: "🎉",
  holiday: "🎉", vacation: "🏖️", birthday: "🎂", christmas: "🎄",
  halloween: "🎃", newyear: "🎆", spring: "🌸", summer: "☀️",
  fall: "🍂", autumn: "🍂", winter: "❄️", season: "🌦️",
  monday: "📅", tuesday: "📅", wednesday: "📅", thursday: "📅",
  friday: "📅", saturday: "📅", sunday: "📅",

  // 위치·방향·기본 표현
  left: "⬅️", right: "➡️", up: "⬆️", down: "⬇️", here: "📍",
  there: "📍", near: "📍", far: "🔭", inside: "📥", outside: "🌳",
  above: "⬆️", below: "⬇️", between: "↔️", behind: "🔙",
  front: "🔜", next: "⏭️", nextto: "↔️", infrontof: "🔜",
  with: "🤝", without: "🚫", and: "➕", or: "🔀", but: "↔️",
  because: "💡", very: "❗", too: "❗", also: "➕", only: "☝️",
  all: "💯", some: "🔢", many: "🔢", few: "🔢", every: "📅",
  always: "♾️", never: "🚫", often: "🔁", sometimes: "🔁",
  again: "🔁", soon: "⏳", now: "⏰", later: "⏳", before: "⏪",
  after: "⏩", last: "🏁", same: "🟰", different: "🔀", new: "🆕",
  old: "👴",

  // 형용사
  big: "🐘", small: "🐜", long: "📏", short: "📐", tall: "📏",
  huge: "🐘", tiny: "🐜", large: "🐘",
  fast: "🚀", quick: "🚀", slow: "🐢", hard: "💪", soft: "🧸", clean: "🧼",
  dirty: "🪣", full: "🈵", empty: "🫙", open: "🔓", closed: "🔒",
  close: "🔒", good: "👍", bad: "👎", nice: "😊", kind: "🤗",
  pretty: "🌸", cute: "🥰", great: "👍",
  wonderful: "🌟", amazing: "🤩", young: "👶", strong: "💪",
  weak: "🍃", fat: "🐷", thin: "🦴", rich: "💰", poor: "🥺",
  easy: "😌", difficult: "😣", busy: "🏃", free: "🆓", early: "🌅",
  late: "🌙", wet: "💦", dry: "🏜️", loud: "📢", quiet: "🤫",
  safe: "🛡️", dangerous: "⚠️", healthy: "🥗", delicious: "😋",
  yummy: "😋", tasty: "😋", sweet: "🍬", sour: "🍋", salty: "🧂",
  spicy: "🌶️", bitter: "☕", beautiful: "🌺", important: "❗",
  special: "✨", ready: "✅", finished: "🏁", brave: "🦁",
  careful: "⚠️", favorite: "⭐", better: "👍", best: "🏆",
  worst: "👎", more: "➕", most: "💯", little: "🤏", much: "🔢",
  high: "⬆️", low: "⬇️", deep: "🌊", wide: "↔️", simple: "👌",
  gentle: "🤗", clever: "🧠", handsome: "🤵", lovely: "🥰",
  friendly: "🤗", polite: "🙏", rude: "😠", honest: "😇",
  smart: "🧠", heavy: "🏋️", thick: "🧱", narrow: "↔️",
  round: "⭕", flat: "➖", sharp: "🔪", fresh: "🥬", ripe: "🍎",
  frozen: "🧊", melted: "💧", broken: "💔", fixed: "🔧",

  // 동작·상태
  eat: "🍽️", drink: "🥤", run: "🏃", walk: "🚶", swim: "🏊",
  jump: "🤸", sleep: "😴", wake: "⏰", wakeup: "⏰", getup: "⏰",
  read: "📖", write: "✍️", draw: "✏️", paint: "🎨", sing: "🎤",
  play: "🎮", study: "📚", learn: "📚", teach: "🧑‍🏫", bake: "🧁",
  listen: "👂", hear: "👂", speak: "🗣️", talk: "💬", say: "💬",
  tell: "💬", ask: "❓", answer: "✅", look: "👀", see: "👀",
  ride: "🚲", drive: "🚗", sit: "🪑", stand: "🧍", wash: "🧼",
  brush: "🪥", help: "🤝", think: "🤔", know: "💡", buy: "🛒",
  sell: "🏷️", give: "🎁", take: "✋", make: "🛠️", build: "🧱",
  catch: "🤲", throw: "🤾", kick: "🦵", hit: "🥊", climb: "🧗",
  go: "🚶", come: "🚶", meet: "🤝", wait: "⏳", work: "💼",
  rest: "😴", travel: "🧳", visit: "📍", call: "📞", use: "🛠️",
  wear: "👕", cut: "✂️", share: "🤝", grow: "🌱", feed: "🍽️",
  finish: "🏁", start: "🚦", stop: "🛑", try: "💪", win: "🏆",
  lose: "😞", lost: "😞", choose: "🤔", follow: "👣", turn: "🔄",
  move: "🚶", push: "👉", pull: "👈", carry: "🎒", hold: "🤲",
  put: "📥", find: "🔍", being: "🧍", care: "🤗", hop: "🐰",
  skip: "🦘", crawl: "🐛", clap: "👏", stomp: "🦶",
  touch: "👆", feel: "🤲", smell: "👃", taste: "👅",
  breathe: "🌬️", shout: "📢", whisper: "🤫", bow: "🙇",
  wish: "🌠", remember: "🧠", forget: "🤯", understand: "💡",
  explain: "💬", agree: "👍", disagree: "👎", borrow: "🤲",
  lend: "🤝", bring: "🎁", send: "📤", receive: "📥",
  unlock: "🔓", pick: "🤲", pickup: "🤲", putdown: "📥",

  // 교실 영어 표현
  howareyou: "🙋", imfine: "👌", iamfine: "👌", nicetomeetyou: "🤝",
  seeyou: "👋", seeyoulater: "👋", goodmorning: "🌅",
  goodafternoon: "🌞", goodevening: "🌆", goodnight: "🌙",
  excuseme: "🙋", imsorry: "😔", whatsthis: "❓", whatsthat: "❓",
  whattimeisit: "⏰", howmuch: "💰", howmany: "🔢",
  whereareyou: "📍", letsgo: "🚶", comein: "🚪", sitdown: "🪑",
  standup: "🧍", lookatme: "👀", listentome: "👂",
  raiseyourhand: "🙋", washyourhands: "🧼", brushteeth: "🪥",
  brushyourteeth: "🪥", gotoschool: "🏫", gohome: "🏠",
  havefun: "🎉", goodjob: "👍", welldone: "👏",
  happybirthday: "🎂", merrychristmas: "🎄", happynewyear: "🎆",

  // 추상 개념
  name: "🏷️", word: "💬", sentence: "📝", question: "❓",
  story: "📖", news: "📰", information: "ℹ️", idea: "💡",
  dream: "💭", secret: "🤫", truth: "✅", lie: "🤥",
  problem: "❓", solution: "💡", mistake: "❌", rule: "📏",
  promise: "🤝", choice: "🤔", chance: "🍀", luck: "🍀",
  life: "🌱", peace: "🕊️", fun: "🎉", joy: "😊", hope: "🌟",
  fear: "😨", courage: "🦁", power: "💪", energy: "⚡",
  speed: "🚀", sound: "🔊", voice: "🗣️",

  // 기타 생활 단어
  money: "💰", coin: "🪙", bill: "💵", dollar: "💵", price: "🏷️",
  cheap: "🏷️", expensive: "💸", shopping: "🛍️", gift: "🎁",
  present: "🎁", card: "💳", ticket: "🎫", passport: "🛂",
  luggage: "🧳", suitcase: "🧳", recycle: "♻️", sign: "🪧",
  trophy: "🏆", medal: "🏅", crown: "👑", jewelry: "💎",
  candlelight: "🕯️", party: "🎉", together: "🤝",

  // 교과서 보완 단어 (2026-12-17)
  // 과일·음식·식기
  beefsteak: "🥩", pot: "🍲",
  // 집·생활용품
  album: "📷", block: "🧱", floor: "🏢", hairdryer: "💇", hairpin: "🎀",
  clothes: "👕", glove: "🧤", shoe: "👟", pocket: "👖",
  // 건강·몸
  curly: "🦱", fever: "🤒", headache: "🤕", toothache: "🦷",
  runnynose: "🤧", medicine: "💊",
  // 사람·직업·학교
  everyone: "👥", job: "💼", pianist: "🎹", subject: "📚",
  plan: "📝", show: "🎭", sport: "⚽", slide: "🛝", rope: "🪢",
  // 장소·교통
  place: "📍", drone: "🚁", festival: "🎉",
  // 숫자·횟수
  sixth: "6️⃣", twenty: "🔢", thirty: "🔢", forty: "🔢", fifty: "🔢",
  thousand: "🔢", once: "1️⃣", twice: "2️⃣",
  // 시간·날짜
  oclock: "🕐", during: "⏳",
  january: "📅", february: "📅", march: "📅", april: "📅",
  may: "📅", june: "📅", july: "📅", august: "📅",
  september: "📅", october: "📅", november: "📅", december: "📅",
  // 나라
  korea: "🇰🇷", australia: "🇦🇺", brazil: "🇧🇷", canada: "🇨🇦",
  france: "🇫🇷", kenya: "🇰🇪", vietnam: "🇻🇳",
  // 위치·기본 표현·기능어
  on: "⬆️", in: "📥", under: "⬇️",
  this: "👇", that: "👆", what: "❓", where: "📍", why: "🤔",
  from: "🌍", than: "🆚", can: "💪", will: "🔮",
  am: "🟰", is: "🟰", are: "🟰", be: "🟰", mine: "🙋",
  // 형용사·동작·상태
  straight: "📏", traditional: "🏮", live: "🏠", save: "🛟",
  want: "🙏", thank: "🙏", miss: "💭", congratulation: "🎉",
  cost: "💰", sale: "🏷️", size: "📏",
  // 불규칙 과거형
  ate: "🍽️", bought: "🛒", broke: "💔", built: "🧱", drew: "✏️",
  made: "🛠️", met: "🤝", rode: "🚲", saw: "👀", swam: "🏊",
  took: "✋", went: "🚶", wrote: "✍️",
  came: "🚶", did: "✅", drank: "🥤", drove: "🚗", flew: "🕊️",
  found: "🔍", gave: "🎁", got: "📥", ran: "🏃", sang: "🎤",
  sat: "🪑", slept: "😴", spoke: "🗣️", stood: "🧍", was: "🟰",
  were: "🟰", won: "🏆", wore: "👕", said: "💬", told: "💬",
  thought: "🤔", knew: "💡", grew: "🌱", threw: "🤾", caught: "🤲",
  taught: "🧑‍🏫", held: "🤲", sent: "📤", paid: "💵", sold: "🏷️",
  fell: "🤕", felt: "🤲", chose: "🤔", woke: "⏰", began: "🚦",

  // 어구 보완
  notbad: "👌", watchtv: "📺", flyadrone: "🚁", sithere: "🪑",
  takeabath: "🛁", takeapicture: "📷", drawapicture: "🎨",
  cleanthepark: "🧹", gostraight: "⬆️",
  baseballpark: "🏟️", looklike: "👀", soccerplayer: "⚽",
  seeasoccergame: "⚽", uselessplastic: "♻️", spacestation: "🛰️",
  sleepingbag: "🛌",
};

// 같은 영어 단어라도 한국어 뜻에 따라 그림이 달라져야 하는 경우.
// 위에서부터 먼저 맞는 규칙을 사용하며, 맞는 규칙이 없으면 WORD_EMOJI 기본값을 쓴다.
// contains: 뜻에 포함되면 맞음 / exclude: 뜻에 포함되면 이 규칙을 건너뜀 / pattern: 정규식
export const WORD_EMOJI_MEANING_RULES = {
  bat: [
    { contains: ["야구", "방망이", "배트"], emoji: "🏏" },
  ],
  fly: [
    { contains: ["드론"], emoji: "🚁" },
    { contains: ["날다", "날아", "날려", "날리", "비행"], emoji: "🕊️" },
  ],
  watch: [
    { contains: ["보다", "보고", "보기", "시청", "지켜보"], emoji: "👀" },
  ],
  orange: [
    { contains: ["주황"], emoji: "🟠" },
  ],
  cold: [
    { contains: ["감기"], emoji: "🤧" },
  ],
  hot: [
    { contains: ["매운", "매워", "맵게", "맵다"], emoji: "🌶️" },
  ],
  cook: [
    { contains: ["요리사"], emoji: "🧑‍🍳" },
  ],
  letter: [
    { contains: ["글자", "문자", "알파벳"], emoji: "🔤" },
  ],
  last: [
    { contains: ["지난"], emoji: "⏪" },
  ],
  take: [
    { contains: ["사다", "구매"], emoji: "🛒" },
  ],
  took: [
    { contains: ["찍", "사진"], emoji: "📷" },
  ],
  old: [
    { contains: ["나이가 ~", "나이가~", "~살"], emoji: "🎂" },
  ],
  light: [
    { contains: ["가벼"], emoji: "🪶" },
  ],
  close: [
    { contains: ["가까"], emoji: "📍" },
  ],
  park: [
    { contains: ["주차"], emoji: "🅿️" },
  ],
  ring: [
    { contains: ["울리", "벨"], emoji: "🔔" },
  ],
  bow: [
    { contains: ["활"], emoji: "🏹" },
    { contains: ["나비넥타이", "리본"], emoji: "🎀" },
  ],
  wave: [
    { contains: ["파도"], emoji: "🌊" },
  ],
  tie: [
    { contains: ["묶", "매다"], emoji: "🪢" },
  ],
  suit: [
    { contains: ["어울리"], emoji: "👌" },
  ],
  fan: [
    { contains: ["팬", "애호가", "좋아하는 사람"], emoji: "🤩" },
  ],
  toast: [
    { contains: ["건배"], emoji: "🥂" },
  ],
  mouse: [
    { contains: ["마우스"], emoji: "🖱️" },
  ],
  ruler: [
    { contains: ["통치", "지배", "왕"], emoji: "👑" },
  ],
  cricket: [
    { contains: ["크리켓"], emoji: "🏏" },
  ],
  pepper: [
    { contains: ["후추"], emoji: "🧂" },
  ],
  hard: [
    { contains: ["어렵"], emoji: "😣" },
  ],
  kind: [
    { contains: ["종류"], emoji: "🗂️" },
  ],
  right: [
    { contains: ["맞", "옳"], exclude: ["오른쪽"], emoji: "✅" },
  ],
  left: [
    { contains: ["떠나", "출발"], emoji: "🚶" },
  ],
  second: [
    { pattern: /(?:^|[^가-힣])초(?:$|[^가-힣])/, emoji: "⏱️" },
  ],
  spring: [
    { contains: ["용수철", "스프링"], emoji: "🌀" },
  ],
  fall: [
    { contains: ["넘어지"], emoji: "🤕" },
  ],
  march: [
    { contains: ["행진"], emoji: "🚶" },
  ],
  may: [
    { contains: ["할지도", "해도", "아마"], emoji: "🤔" },
  ],
  present: [
    { contains: ["참석"], emoji: "🙋" },
    { contains: ["현재"], emoji: "⏰" },
  ],
  grade: [
    { contains: ["학년"], emoji: "🎓" },
  ],
};
