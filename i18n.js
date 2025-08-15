// i18n 语言配置
const i18n = {
    zh: {
        // 页面标题
        title: '饥荒联机版种田模拟器',
        
        // 导航栏
        nav: {
            toggleTheme: '切换主题',
            toggleLang: '切换到英文 (Switch to English)',
            about: '关于'
        },
        
        // 模式选择
        mode: {
            title: '选择计算模式',
            smart: {
                title: '智能计算',
                desc: '选择目标作物，自动生成最佳配比方案'
            },
            custom: {
                title: '自定义计算器',
                desc: '自由选择作物组合，实时计算肥料平衡'
            }
        },
        
        // 季节
        season: {
            title: '选择季节',
            spring: '春季',
            summer: '夏季',
            autumn: '秋季',
            winter: '冬季',
            all: '全部'
        },
        
        // 智能模式
        smart: {
            cropSelection: '选择目标作物（点击选中）',
            searchPlaceholder: '搜索作物...',
            cardView: '卡片视图',
            tableView: '表格视图',
            selected: '已选中',
            recommendedScheme: '推荐配比方案',
            noScheme: '没有找到合适的配比方案',
            tryOtherStrategy: '请尝试切换策略或比例',
            substitute: '平替作物'
        },
        
        // 自定义模式
        custom: {
            cropSelection: '选择作物（最多3个）',
            searchPlaceholder: '搜索作物...',
            nutrientBalance: '肥料平衡计算',
            selectedCrops: '选中作物：',
            pleaseSelect: '请从左侧选择作物',
            maxThree: '最多可选择3个作物',
            balanceAnalysis: '肥料平衡分析',
            perfectBalance: '完美平衡',
            slightDeviation: '略有偏差',
            severeImbalance: '严重失衡',
            balanceScore: '平衡度'
        },
        
        // 策略
        strategy: {
            noFertilizer: '无需补肥',
            singleFertilizer: '补充单肥',
            filterFertilizer: '筛选肥料：',
            all: '全部',
            growth: '催长剂',
            compost: '堆肥',
            manure: '粪肥'
        },
        
        // 营养值
        nutrient: {
            growth: '催长剂',
            compost: '堆肥',
            manure: '粪肥',
            growthShort: '催',
            compostShort: '堆',
            manureShort: '粪',
            // 英文模式下的字母缩写
            growthLetter: 'G',
            compostLetter: 'C',
            manureLetter: 'M'
        },
        
        // 表格头部
        table: {
            crop: '作物',
            substitute: '平替作物',
            growth: '催长剂',
            compost: '堆肥',
            manure: '粪肥',
            season: '季节'
        },
        
        // 种植预览
        planting: {
            title: '种植布局预览',
            scheme: '配比方案：',
            layout10: '10坑布局',
            layout3x3: '3x3 布局',
            recommended: '推荐方案',
            more: '更多方案',
            refresh: '换一批',
            noLayout: '该配比方案暂无可用的种植布局',
            tryOther: '请尝试其他配比比例',
            viewLayout: '查看种植布局'
        },
        
        // 关于弹窗
        about: {
            title: '关于本工具',
            description: '饥荒联机版种田模拟器，帮助您计算最佳的作物配比方案，实现肥料的完美循环利用。',
            version: '版本：',
            versionNum: '2.0 现代版',
            techStack: '技术栈：',
            features: '特性：',
            featureList: [
                '响应式设计',
                '玻璃态效果',
                '动态粒子背景',
                '平滑动画过渡',
                '实时计算引擎',
                '暗色主题支持',
                '中英双语支持'
            ],
            close: '关闭'
        },
        
        // 通用
        common: {
            balance: '平衡度',
            close: '关闭'
        }
    },
    
    en: {
        // Page title
        title: "Don't Starve Together Farm Simulator",
        
        // Navigation
        nav: {
            toggleTheme: 'Toggle Theme',
            toggleLang: '切换到中文 (Switch to Chinese)',
            about: 'About'
        },
        
        // Mode selection
        mode: {
            title: 'Select Calculation Mode',
            smart: {
                title: 'Smart Calculation',
                desc: 'Select target crop for auto-generated optimal ratio'
            },
            custom: {
                title: 'Custom Calculator',
                desc: 'Freely select crops for real-time nutrient balance'
            }
        },
        
        // Season
        season: {
            title: 'Select Season',
            spring: 'Spring',
            summer: 'Summer',
            autumn: 'Autumn',
            winter: 'Winter',
            all: 'All'
        },
        
        // Smart mode
        smart: {
            cropSelection: 'Select Target Crop (Click to Select)',
            searchPlaceholder: 'Search crops...',
            cardView: 'Card View',
            tableView: 'Table View',
            selected: 'Selected',
            recommendedScheme: 'Recommended Ratios',
            noScheme: 'No suitable ratio found',
            tryOtherStrategy: 'Try switching strategy or ratio',
            substitute: 'Substitute'
        },
        
        // Custom mode
        custom: {
            cropSelection: 'Select Crops (Max 3)',
            searchPlaceholder: 'Search crops...',
            nutrientBalance: 'Nutrient Balance',
            selectedCrops: 'Selected Crops:',
            pleaseSelect: 'Please select crops from left',
            maxThree: 'Maximum 3 crops',
            balanceAnalysis: 'Balance Analysis',
            perfectBalance: 'Perfect Balance',
            slightDeviation: 'Slight Deviation',
            severeImbalance: 'Severe Imbalance',
            balanceScore: 'Balance Score'
        },
        
        // Strategy
        strategy: {
            noFertilizer: 'No Fertilizer',
            singleFertilizer: 'Single Fertilizer',
            filterFertilizer: 'Filter:',
            all: 'All',
            growth: 'Growth Formula',
            compost: 'Compost',
            manure: 'Manure'
        },
        
        // Nutrients
        nutrient: {
            growth: 'Growth Formula',
            compost: 'Compost',
            manure: 'Manure',
            growthShort: 'Growth',
            compostShort: 'Comp',
            manureShort: 'Man',
            // Letter abbreviations for English
            growthLetter: 'G',
            compostLetter: 'C',
            manureLetter: 'M'
        },
        
        // Table headers
        table: {
            crop: 'Crop',
            substitute: 'Substitutes',
            growth: 'Growth',
            compost: 'Compost',
            manure: 'Manure',
            season: 'Season'
        },
        
        // Planting preview
        planting: {
            title: 'Planting Layout Preview',
            scheme: 'Ratio Scheme:',
            layout10: '10-Spot Layout',
            layout3x3: '3x3 Layout',
            recommended: 'Recommended',
            more: 'More Options',
            refresh: 'Refresh',
            noLayout: 'No layout available for this ratio',
            tryOther: 'Try other ratios',
            viewLayout: 'View Layout'
        },
        
        // About dialog
        about: {
            title: 'About This Tool',
            description: "Don't Starve Together Farm Simulator helps you calculate optimal crop ratios for perfect nutrient cycling.",
            version: 'Version:',
            versionNum: '2.0 Modern',
            techStack: 'Tech Stack:',
            features: 'Features:',
            featureList: [
                'Responsive Design',
                'Glassmorphism Effects',
                'Dynamic Particle Background',
                'Smooth Transitions',
                'Real-time Calculation',
                'Dark Theme Support',
                'Bilingual Support'
            ],
            close: 'Close'
        },
        
        // Common
        common: {
            balance: 'Balance',
            close: 'Close'
        }
    }
};

// 作物名称翻译映射
const cropNames = {
    zh: {
        'asparagus': '芦笋',
        'garlic': '大蒜',
        'pumpkin': '南瓜',
        'corn': '玉米',
        'onion': '洋葱',
        'potato': '土豆',
        'dragonfruit': '火龙果',
        'pomegranate': '石榴',
        'eggplant': '茄子',
        'tomato': '番茄',
        'watermelon': '西瓜',
        'pepper': '辣椒',
        'durian': '榴莲',
        'carrot': '胡萝卜',
        'toma_root': '土豆',
        'giant_vegetables': '巨大蔬菜'
    },
    en: {
        'asparagus': 'Asparagus',
        'garlic': 'Garlic',
        'pumpkin': 'Pumpkin',
        'corn': 'Corn',
        'onion': 'Onion',
        'potato': 'Potato',
        'dragonfruit': 'Dragonfruit',
        'pomegranate': 'Pomegranate',
        'eggplant': 'Eggplant',
        'tomato': 'Tomato',
        'watermelon': 'Watermelon',
        'pepper': 'Pepper',
        'durian': 'Durian',
        'carrot': 'Carrot',
        'toma_root': 'Toma Root',
        'giant_vegetables': 'Giant Vegetables'
    }
}; 