// 饥荒联机版作物数据配置
const CROPS_DATA = {
    // 胡萝卜 - Carrot
    carrot: {
        name: '胡萝卜',
        emoji: '🥕',
        icon: 'dst_images/carrot.png',
        nutrients: { growth: -4, compost: +2, manure: +2 },
        seasons: { spring: true, summer: false, autumn: true, winter: true }
    },
    // 玉米 - Corn  
    corn: {
        name: '玉米',
        emoji: '🌽',
        icon: 'dst_images/corn.png',
        nutrients: { growth: +2, compost: -4, manure: +2 },
        seasons: { spring: true, summer: true, autumn: true, winter: false }
    },
    // 土豆 - Potato
    potato: {
        name: '土豆',
        emoji: '🥔',
        icon: 'dst_images/potato.png',
        nutrients: { growth: +2, compost: +2, manure: -4 },
        seasons: { spring: true, summer: false, autumn: true, winter: true }
    },
    // 番茄 - Toma Root (在DST中叫Toma Root)
    tomato: {
        name: '番茄',
        emoji: '🍅',
        icon: 'dst_images/tomato.png',
        nutrients: { growth: -2, compost: -2, manure: +4 },
        seasons: { spring: true, summer: true, autumn: true, winter: false }
    },
    // 芦笋 - Asparagus
    asparagus: {
        name: '芦笋',
        emoji: '🥦',
        icon: 'dst_images/asparagus.png',
        nutrients: { growth: +2, compost: -4, manure: +2 },
        seasons: { spring: true, summer: false, autumn: false, winter: true }
    },
    // 茄子 - Eggplant
    eggplant: {
        name: '茄子',
        emoji: '🍆',
        icon: 'dst_images/eggplant.png',
        nutrients: { growth: +2, compost: +2, manure: -4 },
        seasons: { spring: true, summer: false, autumn: true, winter: false }
    },
    // 南瓜 - Pumpkin
    pumpkin: {
        name: '南瓜',
        emoji: '🎃',
        icon: 'dst_images/pumpkin.png',
        nutrients: { growth: -4, compost: +2, manure: +2 },
        seasons: { spring: false, summer: false, autumn: true, winter: true }
    },
    // 西瓜 - Watermelon
    watermelon: {
        name: '西瓜',
        emoji: '🍉',
        icon: 'dst_images/watermelon.png',
        nutrients: { growth: +4, compost: -2, manure: -2 },
        seasons: { spring: true, summer: true, autumn: false, winter: false }
    },
    // 火龙果 - Dragon Fruit
    dragonfruit: {
        name: '火龙果',
        emoji: '🐉',
        icon: 'dst_images/dragonfruit.png',
        nutrients: { growth: +4, compost: +4, manure: -8 },
        seasons: { spring: true, summer: true, autumn: false, winter: false }
    },
    // 榴莲 - Durian
    durian: {
        name: '榴莲',
        emoji: '🌰',
        icon: 'dst_images/durian.png',
        nutrients: { growth: +4, compost: -8, manure: +4 },
        seasons: { spring: true, summer: false, autumn: false, winter: false }
    },
    // 大蒜 - Garlic
    garlic: {
        name: '大蒜',
        emoji: '🧄',
        icon: 'dst_images/garlic.png',
        nutrients: { growth: +4, compost: -8, manure: +4 },
        seasons: { spring: true, summer: true, autumn: true, winter: true }
    },
    // 洋葱 - Onion
    onion: {
        name: '洋葱',
        emoji: '🧅',
        icon: 'dst_images/onion.png',
        nutrients: { growth: -8, compost: +4, manure: +4 },
        seasons: { spring: true, summer: true, autumn: true, winter: false }
    },
    // 辣椒 - Pepper
    pepper: {
        name: '辣椒',
        emoji: '🌶️',
        icon: 'dst_images/pepper.png',
        nutrients: { growth: +4, compost: +4, manure: -8 },
        seasons: { spring: false, summer: true, autumn: true, winter: false }
    },
    // 石榴 - Pomegranate
    pomegranate: {
        name: '石榴',
        emoji: '🍎',
        icon: 'dst_images/pomegranate.png',
        nutrients: { growth: -8, compost: +4, manure: +4 },
        seasons: { spring: true, summer: true, autumn: false, winter: false }
    }
};

// 季节名称映射
const SEASON_NAMES = {
    spring: '春季',
    summer: '夏季',
    autumn: '秋季',
    winter: '冬季',
    all: '全年'
}; 