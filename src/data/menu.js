const asset = (name) => `./assets/${name}`

export const CATEGORIES = [
  { id: 'recommend', name: '推荐', icon: '✅' },
  { id: 'staple', name: '主食', icon: '🍚' },
  { id: 'meat', name: '肉类', icon: '🥩' },
  { id: 'vegetable', name: '蔬菜', icon: '🥬' },
  { id: 'soup', name: '汤品', icon: '🍲' },
  { id: 'snack', name: '早餐', icon: '🍳' },
  { id: 'drink', name: '饮品', icon: '🥤' }
]

export const PORTIONS = [
  { name: '小份', delta: -4 },
  { name: '中份', delta: 0 },
  { name: '大份', delta: 6 }
]

export const DISHES = [
  {
    id: 1,
    builtin: true,
    name: '番茄炒蛋',
    desc: '酸甜可口',
    sub: '酸甜可口，营养丰富',
    price: 18,
    image: asset('dish_tomato_egg.png'),
    hero: asset('dish_tomato_egg_hero.png'),
    intro: '新鲜番茄与鸡蛋搭配，口感鲜美，富含维生素。家常做法，少油少盐，适合全家人一起享用。',
    kidFriendly: true,
    categories: ['recommend', 'staple', 'vegetable']
  },
  {
    id: 2,
    builtin: true,
    name: '宫保鸡丁',
    desc: '美味下饭',
    sub: '香辣鲜嫩，经典下饭',
    price: 26,
    image: asset('dish_kungpao.png'),
    hero: asset('dish_kungpao.png'),
    intro: '鸡丁嫩滑，花生香脆，酸甜微辣，一口下去特别下饭。',
    kidFriendly: false,
    categories: ['recommend', 'meat']
  },
  {
    id: 3,
    builtin: true,
    name: '清蒸鱼',
    desc: '鲜嫩营养',
    sub: '鲜嫩营养，少油少盐',
    price: 28,
    image: asset('dish_fish.png'),
    hero: asset('dish_fish.png'),
    intro: '选用新鲜活鱼清蒸，肉质细嫩，保留原汁鲜味，孩子吃也放心。',
    kidFriendly: true,
    categories: ['recommend', 'meat']
  },
  {
    id: 4,
    builtin: true,
    name: '西兰花炒肉',
    desc: '清爽健康',
    sub: '清爽健康，营养均衡',
    price: 22,
    image: asset('dish_broccoli.png'),
    hero: asset('dish_broccoli.png'),
    intro: '西兰花脆嫩，瘦肉鲜香，清淡少油，营养均衡。',
    kidFriendly: true,
    categories: ['recommend', 'vegetable', 'meat']
  },
  {
    id: 5,
    builtin: true,
    name: '土豆炖牛肉',
    desc: '营养丰富',
    sub: '软糯入味，营养丰富',
    price: 32,
    image: asset('dish_beef.png'),
    hero: asset('dish_beef.png'),
    intro: '牛肉慢炖软烂，土豆绵密入味，汤汁拌饭特别香。',
    kidFriendly: true,
    categories: ['recommend', 'meat', 'soup']
  },
  {
    id: 101,
    builtin: true,
    name: '三明治',
    desc: '香脆饱腹',
    sub: '金黄吐司配煎蛋，家常早餐',
    price: 14,
    image: asset('breakfast_sandwich.jpg'),
    hero: asset('breakfast_sandwich.jpg'),
    intro: '吐司烤到微脆，抹上黄油配现煎荷包蛋，再来一杯温牛奶，简单又顶饱。',
    kidFriendly: true,
    categories: ['snack']
  },
  {
    id: 102,
    builtin: true,
    name: '包子',
    desc: '松软鲜香',
    sub: '手工包子，热气腾腾',
    price: 12,
    image: asset('breakfast_baozi.jpg'),
    hero: asset('breakfast_baozi.jpg'),
    intro: '面皮松软有嚼劲，肉馅鲜香多汁，上锅一蒸热气腾腾，孩子也爱吃。',
    kidFriendly: true,
    categories: ['snack']
  },
  {
    id: 103,
    builtin: true,
    name: '水饺',
    desc: '皮薄馅足',
    sub: '家常手工水饺，鲜香不腻',
    price: 18,
    image: asset('breakfast_dumpling.jpg'),
    hero: asset('breakfast_dumpling.jpg'),
    intro: '现包水饺皮薄馅足，搭配清淡蘸料，一口一个，早餐午餐都合适。',
    kidFriendly: true,
    categories: ['snack']
  },
  {
    id: 104,
    builtin: true,
    name: '瘦肉丸',
    desc: '嫩滑弹牙',
    sub: '手工瘦肉丸，汤清味鲜',
    price: 16,
    image: asset('breakfast_meatball.jpg'),
    hero: asset('breakfast_meatball.jpg'),
    intro: '新鲜瘦肉手工搅打，入口嫩滑弹牙，配一碗清汤，暖胃又营养。',
    kidFriendly: true,
    categories: ['snack']
  },
  {
    id: 105,
    builtin: true,
    name: '瘦肉粥',
    desc: '绵密暖胃',
    sub: '慢熬米粥，瘦肉鲜嫩',
    price: 14,
    image: asset('breakfast_pork_congee.jpg'),
    hero: asset('breakfast_pork_congee.jpg'),
    intro: '大米慢熬到绵密出胶，瘦肉丝嫩滑入味，早餐喝一碗特别舒服。',
    kidFriendly: true,
    categories: ['snack']
  },
  {
    id: 106,
    builtin: true,
    name: '稀饭',
    desc: '清淡养胃',
    sub: '白米稀饭，配小菜刚好',
    price: 12,
    image: asset('breakfast_rice_porridge.jpg'),
    hero: asset('breakfast_rice_porridge.jpg'),
    intro: '小火慢熬的白米稀饭，米香清甜、软糯好消化，配点小菜就很舒服。',
    kidFriendly: true,
    categories: ['snack']
  },
  {
    id: 107,
    builtin: true,
    name: '馄饨',
    desc: '鲜香滑嫩',
    sub: '薄皮鲜肉馄饨，汤头清鲜',
    price: 16,
    image: asset('breakfast_wonton.jpg'),
    hero: asset('breakfast_wonton.jpg'),
    intro: '薄皮包上鲜肉馅，下锅浮起即熟，汤清味鲜，撒点葱花更香。',
    kidFriendly: true,
    categories: ['snack']
  }
]

export const HOT_DISH_IDS = [1, 3, 4, 2]

export const ASSETS = {
  blossom: asset('blossom.png'),
  heroHome: asset('hero_home.png'),
  kidEating: asset('kid_eating.png'),
  house: asset('house.png'),
  pandaSuccess: asset('panda_success.png'),
  mountains: asset('mountains.png'),
  avatarKid: asset('avatar_kid.png')
}

export function portionPrice(basePrice, portionName) {
  const found = PORTIONS.find((p) => p.name === portionName)
  return Math.max(10, basePrice + (found ? found.delta : 0))
}
