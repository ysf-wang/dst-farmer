const { createApp } = Vue;

createApp({
    data() {
        return {
            currentMode: 'smart',
            currentSeason: 'spring',
            currentStrategy: 'no-fertilizer',
            currentRatio: '1:1',
            targetCrop: null,
            searchQuery: '',
            showInfo: false,
            isDarkMode: false, // 暗色主题状态
            currentLang: 'zh', // 当前语言
            customSelectedCrops: [],
            viewMode: 'card', // 'card' or 'table'
            customViewMode: 'card', // 'card' or 'table' for custom mode
            fertilizerFilter: 'all', // 'all', 'growth', 'compost', 'manure'
                    plantingPreview: {
                show: false,
                combo: null,
                layouts: [],
                byType: { '3x3': [], '10': [] },
                sample: { '3x3': [], '10': [] },
                recommended: { '3x3': [], '10': [] }, // 新增推荐方案
                recentSignatures: { '3x3': [], '10': [] } // 最近50个签名黑名单
            },
        seasons: [
                { id: 'spring', icon: '🌸', activeClass: 'bg-gradient-to-r from-pink-400 to-red-400 text-white' },
                { id: 'summer', icon: '☀️', activeClass: 'bg-gradient-to-r from-yellow-400 to-orange-400 text-white' },
                { id: 'autumn', icon: '🍂', activeClass: 'bg-gradient-to-r from-orange-400 to-red-500 text-white' },
                { id: 'winter', icon: '❄️', activeClass: 'bg-gradient-to-r from-blue-400 to-cyan-400 text-white' },
                { id: 'all', icon: '🌍', activeClass: 'bg-gradient-to-r from-green-400 to-blue-500 text-white' }
            ],
            
            strategies: [
                { id: 'no-fertilizer', icon: '♻️' },
                { id: 'single-fertilizer', icon: '➕' }
            ],
            
            ratios: ['1:1', '1:2', '1:1:1', '1:1:2', '1:2:2'],
            
            cropsData: CROPS_DATA
        };
    },
    
    computed: {
        // i18n 翻译函数
        t() {
            return i18n[this.currentLang];
        },
        
        filteredCrops() {
            return Object.entries(this.cropsData)
                .filter(([id, crop]) => {
                    // 季节筛选
                    if (this.currentSeason !== 'all' && !crop.seasons[this.currentSeason]) {
                        return false;
                    }
                    // 搜索筛选 - 支持中英文搜索
                    if (this.searchQuery) {
                        const localizedName = cropNames[this.currentLang][id] || crop.name;
                        const zhName = cropNames.zh[id] || crop.name;
                        const enName = cropNames.en[id] || crop.name;
                        const query = this.searchQuery.toLowerCase();
                        if (!localizedName.toLowerCase().includes(query) && 
                            !zhName.toLowerCase().includes(query) && 
                            !enName.toLowerCase().includes(query)) {
                            return false;
                        }
                    }
                    return true;
                })
                .map(([id, crop]) => ({ 
                    id, 
                    ...crop,
                    name: cropNames[this.currentLang][id] || crop.name  // 使用本地化名称
                }));
        },
        
        combinations() {
            if (!this.targetCrop && this.currentMode === 'smart') {
                // 没有选中目标作物时，显示当前季节所有作物的配比
                return this.generateAllCropsCombinations();
            }
            
            if (!this.targetCrop) return [];
            
            const availableCrops = this.filteredCrops.filter(c => c.id !== this.targetCrop.id);
            let combos = [];
            
            if (this.currentStrategy === 'no-fertilizer') {
                combos = this.generateBalancedCombinations(this.targetCrop, availableCrops);
            } else {
                combos = this.generateSingleFertilizerCombinations(this.targetCrop, availableCrops);
            }
            
            return combos.sort((a, b) => a.balance - b.balance);
        },
        
        customNutrientSum() {
            let total = { growth: 0, compost: 0, manure: 0 };
            
            this.customSelectedCrops.forEach(crop => {
                const count = crop.count || 1; // 兼容旧数据
                total.growth += crop.nutrients.growth * count;
                total.compost += crop.nutrients.compost * count;
                total.manure += crop.nutrients.manure * count;
            });
            
            return total;
        },
        
        customNutrientDetails() {
            const details = {
                growth: { consume: 0, produce: 0 },
                compost: { consume: 0, produce: 0 },
                manure: { consume: 0, produce: 0 }
            };
            
            this.customSelectedCrops.forEach(crop => {
                const count = crop.count || 1;
                
                // 催长剂
                if (crop.nutrients.growth < 0) {
                    details.growth.consume += Math.abs(crop.nutrients.growth) * count;
                } else {
                    details.growth.produce += crop.nutrients.growth * count;
                }
                
                // 堆肥
                if (crop.nutrients.compost < 0) {
                    details.compost.consume += Math.abs(crop.nutrients.compost) * count;
                } else {
                    details.compost.produce += crop.nutrients.compost * count;
                }
                
                // 粪肥
                if (crop.nutrients.manure < 0) {
                    details.manure.consume += Math.abs(crop.nutrients.manure) * count;
                } else {
                    details.manure.produce += crop.nutrients.manure * count;
                }
            });
            
            return details;
        },
        
        customBalance() {
            return this.evaluateBalance(this.customNutrientSum);
        }
    },
    
    methods: {
        selectTargetCrop(crop) {
            this.targetCrop = this.targetCrop?.id === crop.id ? null : crop;
        },
        
        toggleCustomCrop(crop) {
            // 计算当前已选择的作物总数
            const totalCount = this.customSelectedCrops.reduce((sum, item) => sum + item.count, 0);
            
            // 查找是否已经选择了这个作物
            const existingCrop = this.customSelectedCrops.find(c => c.id === crop.id);
            
            if (existingCrop) {
                // 如果已经选择，增加数量（最多3个）
                if (existingCrop.count < 3 && totalCount < 3) {
                    existingCrop.count++;
                } else if (existingCrop.count >= 1) {
                    // 如果达到上限，重置为0并移除
                    const index = this.customSelectedCrops.findIndex(c => c.id === crop.id);
                    this.customSelectedCrops.splice(index, 1);
                }
            } else if (totalCount < 3) {
                // 如果没有选择且总数未满，添加新作物
                this.customSelectedCrops.push({ ...crop, count: 1 });
            }
        },
        
        removeCustomCrop(cropId) {
            // 右侧展示区的X按钮，每次只移除一个
            const crop = this.customSelectedCrops.find(c => c.id === cropId);
            if (crop) {
                if (crop.count > 1) {
                    crop.count--;
                } else {
                    const index = this.customSelectedCrops.findIndex(c => c.id === cropId);
                    this.customSelectedCrops.splice(index, 1);
                }
            }
        },
        
        decreaseCustomCrop(cropId) {
            const crop = this.customSelectedCrops.find(c => c.id === cropId);
            if (crop) {
                if (crop.count > 1) {
                    crop.count--;
                } else {
                    this.removeCustomCrop(cropId);
                }
            }
        },
        
        getCropById(id) {
            const crop = this.cropsData[id];
            if (crop) {
                // 返回带有本地化名称的作物对象
                return {
                    ...crop,
                    name: cropNames[this.currentLang][id] || crop.name
                };
            }
            return {};
        },
        
        // 获取营养值的消耗和产出详情
        getNutrientDetails(combo) {
            const details = {
                growth: { consume: 0, produce: 0 },
                compost: { consume: 0, produce: 0 },
                manure: { consume: 0, produce: 0 }
            };
            
            // 遍历组合中的每个作物
            combo.crops.forEach((cropId, index) => {
                const crop = this.cropsData[cropId];
                const ratio = combo.ratio ? combo.ratio[index] : 1;
                
                // 催长剂
                if (crop.nutrients.growth < 0) {
                    details.growth.consume += Math.abs(crop.nutrients.growth) * ratio;
                } else {
                    details.growth.produce += crop.nutrients.growth * ratio;
                }
                
                // 堆肥
                if (crop.nutrients.compost < 0) {
                    details.compost.consume += Math.abs(crop.nutrients.compost) * ratio;
                } else {
                    details.compost.produce += crop.nutrients.compost * ratio;
                }
                
                // 粪肥
                if (crop.nutrients.manure < 0) {
                    details.manure.consume += Math.abs(crop.nutrients.manure) * ratio;
                } else {
                    details.manure.produce += crop.nutrients.manure * ratio;
                }
            });
            
            return details;
        },
        
        calculateNutrientBalance(crops, ratios) {
            let total = { growth: 0, compost: 0, manure: 0 };
            
            crops.forEach((crop, index) => {
                const ratio = ratios[index];
                const cropData = typeof crop === 'string' ? this.cropsData[crop] : crop;
                total.growth += cropData.nutrients.growth * ratio;
                total.compost += cropData.nutrients.compost * ratio;
                total.manure += cropData.nutrients.manure * ratio;
            });
            
            return total;
        },
        
        evaluateBalance(nutrients) {
            return Math.sqrt(
                Math.pow(nutrients.growth, 2) + 
                Math.pow(nutrients.compost, 2) + 
                Math.pow(nutrients.manure, 2)
            );
        },
        
        generateAllCropsCombinations() {
            const combinations = [];
            const availableCrops = this.filteredCrops;
            
            // 没有目标作物时，只生成无需施肥的配比
            const strategy = this.targetCrop ? this.currentStrategy : 'no-fertilizer';
            
            // 生成所有可能的作物组合（不重复）
            const processedPairs = new Set();
            
            // 根据配比类型生成
            if (this.currentRatio === '1:1') {
                // 两种作物的组合
                for (let i = 0; i < availableCrops.length; i++) {
                    for (let j = i + 1; j < availableCrops.length; j++) {
                        const pair = [availableCrops[i].id, availableCrops[j].id].sort().join(',');
                        if (!processedPairs.has(pair)) {
                            processedPairs.add(pair);
                            const nutrients = this.calculateNutrientBalance([availableCrops[i], availableCrops[j]], [1, 1]);
                            const balance = this.evaluateBalance(nutrients);
                            
                            if (balance <= 3) { // 只保留平衡度较好的
                                combinations.push({
                                    crops: [availableCrops[i].id, availableCrops[j].id],
                                    ratio: [1, 1],
                                    nutrients,
                                    balance,
                                    name: `${availableCrops[i].name} + ${availableCrops[j].name} (1:1)`
                                });
                            }
                        }
                    }
                }
            } else if (this.currentRatio === '1:2') {
                // 1:2和2:1的组合
                for (let i = 0; i < availableCrops.length; i++) {
                    for (let j = 0; j < availableCrops.length; j++) {
                        if (i !== j) {
                            const nutrients = this.calculateNutrientBalance([availableCrops[i], availableCrops[j]], [1, 2]);
                            const balance = this.evaluateBalance(nutrients);
                            
                            if (balance <= 3) {
                                combinations.push({
                                    crops: [availableCrops[i].id, availableCrops[j].id],
                                    ratio: [1, 2],
                                    nutrients,
                                    balance,
                                    name: `${availableCrops[i].name} + ${availableCrops[j].name}×2 (1:2)`
                                });
                            }
                        }
                    }
                }
            } else if (this.currentRatio === '1:1:1') {
                // 三种作物的组合
                const processedTriplets = new Set();
                for (let i = 0; i < availableCrops.length; i++) {
                    for (let j = i + 1; j < availableCrops.length; j++) {
                        for (let k = j + 1; k < availableCrops.length; k++) {
                            const triplet = [availableCrops[i].id, availableCrops[j].id, availableCrops[k].id].sort().join(',');
                            if (!processedTriplets.has(triplet)) {
                                processedTriplets.add(triplet);
                                const nutrients = this.calculateNutrientBalance(
                                    [availableCrops[i], availableCrops[j], availableCrops[k]], 
                                    [1, 1, 1]
                                );
                                const balance = this.evaluateBalance(nutrients);
                                
                                if (balance <= 3) {
                                    combinations.push({
                                        crops: [availableCrops[i].id, availableCrops[j].id, availableCrops[k].id],
                                        ratio: [1, 1, 1],
                                        nutrients,
                                        balance,
                                        name: `${availableCrops[i].name} + ${availableCrops[j].name} + ${availableCrops[k].name} (1:1:1)`
                                    });
                                }
                            }
                        }
                    }
                }
            } else if (this.currentRatio === '1:1:2') {
                // 1:1:2的各种排列
                for (let i = 0; i < availableCrops.length; i++) {
                    for (let j = 0; j < availableCrops.length; j++) {
                        for (let k = 0; k < availableCrops.length; k++) {
                            if (i !== j && i !== k && j !== k) {
                                // i作物1个，j作物1个，k作物2个
                                const nutrients = this.calculateNutrientBalance(
                                    [availableCrops[i], availableCrops[j], availableCrops[k]], 
                                    [1, 1, 2]
                                );
                                const balance = this.evaluateBalance(nutrients);
                                
                                if (balance <= 3) {
                                    combinations.push({
                                        crops: [availableCrops[i].id, availableCrops[j].id, availableCrops[k].id],
                                        ratio: [1, 1, 2],
                                        nutrients,
                                        balance,
                                        name: `${availableCrops[i].name} + ${availableCrops[j].name} + ${availableCrops[k].name}×2 (1:1:2)`
                                    });
                                }
                            }
                        }
                    }
                }
            } else if (this.currentRatio === '1:2:2') {
                // 1:2:2的各种排列
                for (let i = 0; i < availableCrops.length; i++) {
                    for (let j = 0; j < availableCrops.length; j++) {
                        for (let k = j + 1; k < availableCrops.length; k++) {
                            if (i !== j && i !== k) {
                                // i作物1个，j和k作物各2个
                                const nutrients = this.calculateNutrientBalance(
                                    [availableCrops[i], availableCrops[j], availableCrops[k]], 
                                    [1, 2, 2]
                                );
                                const balance = this.evaluateBalance(nutrients);
                                
                                if (balance <= 3) {
                                    combinations.push({
                                        crops: [availableCrops[i].id, availableCrops[j].id, availableCrops[k].id],
                                        ratio: [1, 2, 2],
                                        nutrients,
                                        balance,
                                        name: `${availableCrops[i].name} + ${availableCrops[j].name}×2 + ${availableCrops[k].name}×2 (1:2:2)`
                                    });
                                }
                            }
                        }
                    }
                }
            }
            
            // 筛选并排序，返回前20个最佳配比
            const filtered = strategy === 'single-fertilizer' ? 
                combinations.filter(combo => {
                    const negativeCount = [combo.nutrients.growth, combo.nutrients.compost, combo.nutrients.manure]
                        .filter(n => n < 0).length;
                    return negativeCount <= 1;
                }) : combinations;
            
            return filtered.sort((a, b) => a.balance - b.balance).slice(0, 20);
        },
        
        removeDuplicateCombinations(combinations) {
            const seen = new Set();
            return combinations.filter(combo => {
                const key = combo.crops.sort().join(',');
                if (seen.has(key)) {
                    return false;
                }
                seen.add(key);
                return true;
            });
        },
        
        generateBalancedCombinations(target, availableCrops) {
            const combinations = [];
            const maxDeviation = this.currentStrategy === 'no-fertilizer' ? 3 : 10;
            
            if (this.currentRatio === '1:1') {
                for (const crop of availableCrops) {
                    const nutrients = this.calculateNutrientBalance([target, crop], [1, 1]);
                    const balance = this.evaluateBalance(nutrients);
                    
                    if (balance <= maxDeviation) {
                        combinations.push({
                            crops: [target.id, crop.id],
                            ratio: [1, 1],
                            nutrients,
                            balance,
                            name: `${target.name} + ${crop.name} (1:1)`
                        });
                    }
                }
            } else if (this.currentRatio === '1:2') {
                for (const crop of availableCrops) {
                    // 1:2 比例
                    let nutrients = this.calculateNutrientBalance([target, crop], [1, 2]);
                    let balance = this.evaluateBalance(nutrients);
                    
                    if (balance <= maxDeviation) {
                        combinations.push({
                            crops: [target.id, crop.id],
                            ratio: [1, 2],
                            nutrients,
                            balance,
                            name: `${target.name} + ${crop.name}×2 (1:2)`
                        });
                    }
                    
                    // 2:1 比例
                    nutrients = this.calculateNutrientBalance([target, crop], [2, 1]);
                    balance = this.evaluateBalance(nutrients);
                    
                    if (balance <= maxDeviation) {
                        combinations.push({
                            crops: [target.id, crop.id],
                            ratio: [2, 1],
                            nutrients,
                            balance,
                            name: `${target.name}×2 + ${crop.name} (2:1)`
                        });
                    }
                }
            } else if (this.currentRatio === '1:1:1') {
                for (let i = 0; i < availableCrops.length - 1; i++) {
                    for (let j = i + 1; j < availableCrops.length; j++) {
                        const nutrients = this.calculateNutrientBalance(
                            [target, availableCrops[i], availableCrops[j]], 
                            [1, 1, 1]
                        );
                        const balance = this.evaluateBalance(nutrients);
                        
                        if (balance <= maxDeviation) {
                            combinations.push({
                                crops: [target.id, availableCrops[i].id, availableCrops[j].id],
                                ratio: [1, 1, 1],
                                nutrients,
                                balance,
                                name: `${target.name} + ${availableCrops[i].name} + ${availableCrops[j].name} (1:1:1)`
                            });
                        }
                    }
                }
            } else if (this.currentRatio === '1:1:2') {
                for (let i = 0; i < availableCrops.length - 1; i++) {
                    for (let j = i + 1; j < availableCrops.length; j++) {
                        // 1:1:2 排列
                        const permutations = [
                            [[target, availableCrops[i], availableCrops[j]], [1, 1, 2]],
                            [[target, availableCrops[i], availableCrops[j]], [1, 2, 1]],
                            [[target, availableCrops[i], availableCrops[j]], [2, 1, 1]]
                        ];
                        
                        for (const [crops, ratios] of permutations) {
                            const nutrients = this.calculateNutrientBalance(crops, ratios);
                            const balance = this.evaluateBalance(nutrients);
                            
                            if (balance > maxDeviation) continue;
                            
                            const ratioStr = ratios.map((r, idx) => 
                                r === 1 ? crops[idx].name : `${crops[idx].name}×2`
                            ).join(' + ');
                            
                            combinations.push({
                                crops: crops.map(c => c.id),
                                ratio: ratios,
                                nutrients,
                                balance,
                                name: `${ratioStr} (${ratios.join(':')})`
                            });
                        }
                    }
                }
            } else if (this.currentRatio === '1:2:2') {
                for (let i = 0; i < availableCrops.length - 1; i++) {
                    for (let j = i + 1; j < availableCrops.length; j++) {
                        // 1:2:2 排列
                        const permutations = [
                            [[target, availableCrops[i], availableCrops[j]], [1, 2, 2]],
                            [[target, availableCrops[i], availableCrops[j]], [2, 1, 2]],
                            [[target, availableCrops[i], availableCrops[j]], [2, 2, 1]]
                        ];
                        
                        for (const [crops, ratios] of permutations) {
                            const nutrients = this.calculateNutrientBalance(crops, ratios);
                            const balance = this.evaluateBalance(nutrients);
                            
                            if (balance > maxDeviation) continue;
                            
                            const ratioStr = ratios.map((r, idx) => 
                                r === 1 ? crops[idx].name : `${crops[idx].name}×2`
                            ).join(' + ');
                            
                            combinations.push({
                                crops: crops.map(c => c.id),
                                ratio: ratios,
                                nutrients,
                                balance,
                                name: `${ratioStr} (${ratios.join(':')})`
                            });
                        }
                    }
                }
            }
            
            return combinations;
        },
        
        generateSingleFertilizerCombinations(target, availableCrops) {
            const combinations = this.generateBalancedCombinations(target, availableCrops);
            
            // 筛选只需要补充一种肥料的组合
            return combinations.filter(combo => {
                const { growth, compost, manure } = combo.nutrients;
                const negativeCount = [growth, compost, manure].filter(n => n < 0).length;
                
                // 基础筛选：最多需要一种肥料
                if (negativeCount > 1) return false;
                
                // 根据肥料类型筛选
                if (this.fertilizerFilter === 'all') {
                    return true;
                } else if (this.fertilizerFilter === 'growth') {
                    return growth < 0; // 需要补充催长剂
                } else if (this.fertilizerFilter === 'compost') {
                    return compost < 0; // 需要补充堆肥
                } else if (this.fertilizerFilter === 'manure') {
                    return manure < 0; // 需要补充粪肥
                }
                
                return true;
            });
        },
        
        // 检查是否只需要单种肥料
        checkSingleFertilizerNeed(nutrients, threshold) {
            const { growth, compost, manure } = nutrients;
            let negativeCount = 0;
            let needsSupply = null;
            
            if (growth < -threshold) {
                negativeCount++;
                needsSupply = '催长剂';
            }
            if (compost < -threshold) {
                negativeCount++;
                needsSupply = '堆肥';
            }
            if (manure < -threshold) {
                negativeCount++;
                needsSupply = '粪肥';
            }
            
            return negativeCount === 1 ? needsSupply : null;
        },
        
        // 获取平替作物
        getSubstituteCrops(cropId) {
            const targetCrop = this.cropsData[cropId];
            if (!targetCrop) return [];
            
            const substitutes = {};
            
            Object.entries(this.cropsData).forEach(([id, crop]) => {
                if (id === cropId) return;
                
                // 检查营养值是否相同
                if (crop.nutrients.growth === targetCrop.nutrients.growth &&
                    crop.nutrients.compost === targetCrop.nutrients.compost &&
                    crop.nutrients.manure === targetCrop.nutrients.manure) {
                    
                    // 检查共同季节
                    Object.keys(targetCrop.seasons).forEach(season => {
                        if (targetCrop.seasons[season] && crop.seasons[season]) {
                            if (!substitutes[season]) {
                                substitutes[season] = [];
                            }
                            substitutes[season].push({
                                id,
                                name: cropNames[this.currentLang][id] || crop.name,  // 使用本地化名称
                                emoji: crop.emoji,
                                icon: crop.icon
                            });
                        }
                    });
                }
            });
            
            return substitutes;
        },
        
        toggleTheme() {
            // 切换暗色主题
            this.isDarkMode = !this.isDarkMode;
            document.body.classList.toggle('dark');
            
            // 保存到本地存储
            localStorage.setItem('darkMode', this.isDarkMode ? 'true' : 'false');
            
            // 添加切换动画效果
            const icon = document.querySelector('button[title="切换主题"] i');
            if (icon) {
                icon.style.transform = this.isDarkMode ? 'rotate(180deg)' : 'rotate(0deg)';
            }
            
            // 清理现有的粒子效果
            const particlesContainer = document.getElementById('particles');
            if (particlesContainer) {
                // 清理除了基础粒子外的所有元素
                const meteorElements = particlesContainer.querySelectorAll('.meteor');
                const cloudElements = particlesContainer.querySelectorAll('.cloud');
                meteorElements.forEach(el => el.remove());
                cloudElements.forEach(el => el.remove());
            }
        },
        
        toggleLang() {
            // 切换语言
            this.currentLang = this.currentLang === 'zh' ? 'en' : 'zh';
            
            // 保存到本地存储
            localStorage.setItem('language', this.currentLang);
            
            // 更新页面标题
            document.title = this.t.title;
        },
        
        getCropName(cropId) {
            // 获取作物的本地化名称
            return cropNames[this.currentLang][cropId] || this.cropsData[cropId]?.name || cropId;
        },
        
        getCropDisplayName(crop) {
            // 获取作物对象的显示名称
            if (typeof crop === 'string') {
                return this.getCropName(crop);
            }
            return cropNames[this.currentLang][crop.id] || crop.name;
        },
        
        showPlantingPreview(combo) {
            this.plantingPreview.combo = combo;
            
            // 解析配比
            const ratioMatch = combo.name.match(/(\d+):(\d+)(?::(\d+))?/);
            const ratios = ratioMatch ? [
                parseInt(ratioMatch[1]),
                parseInt(ratioMatch[2]),
                ratioMatch[3] ? parseInt(ratioMatch[3]) : 0
            ].filter(r => r > 0) : [];
            
            // 生成并分类型保存
            const byType = this.generatePlantingLayoutsByType(combo);

            // 为所有布局计算像素坐标（render）
            const attachRender = (layouts) => {
                layouts.forEach(l => {
                    l.plots.forEach(p => {
                        if (!p.render) p.render = this.computePixelCoords(p.coords);
                    });
                });
            };
            Object.values(byType).forEach(arr => attachRender(arr));
            
            this.plantingPreview.byType = byType;
            
            // 生成推荐方案（优先使用模板，其次选择最美观的布局）- 3x3优先
            const templates3x3 = this.isRatioSuitableForLayout(ratios, '3x3') 
                ? this.getRecommendedTemplates(combo.crops, ratios, '3x3') 
                : [];
            const templates10 = this.isRatioSuitableForLayout(ratios, '10') 
                ? this.getRecommendedTemplates(combo.crops, ratios, '10') 
                : [];
            
            // 给推荐模板也计算render
            attachRender(templates3x3);
            attachRender(templates10);
            
            this.plantingPreview.recommended['3x3'] = templates3x3.length > 0 ? 
                templates3x3.slice(0, 2) : 
                this.selectRecommendedLayouts(byType['3x3'], 2);
                
            this.plantingPreview.recommended['10'] = templates10.length > 0 ? 
                templates10.slice(0, 2) : 
                this.selectRecommendedLayouts(byType['10'], 2);
            
            // 确保选出的推荐布局也有render
            attachRender(this.plantingPreview.recommended['3x3']);
            attachRender(this.plantingPreview.recommended['10']);
            
            // 取各类型4条样本（更多方案）- 3x3优先
            this.plantingPreview.sample['3x3'] = this.sampleLayoutsByType('3x3', 4);
            this.plantingPreview.sample['10'] = this.sampleLayoutsByType('10', 4);
            
            // 给样本也计算render
            attachRender(this.plantingPreview.sample['3x3']);
            attachRender(this.plantingPreview.sample['10']);
            
            // 兼容旧字段 - 3x3优先
            this.plantingPreview.layouts = [
                ...this.plantingPreview.sample['3x3'],
                ...this.plantingPreview.sample['10']
            ];
            this.plantingPreview.show = true;
        },
        
        // 选择推荐的布局（最美观的）
        selectRecommendedLayouts(layouts, count = 2) {
            if (!layouts || layouts.length === 0) return [];
            
            // 评估布局美观度的函数
            const evaluateLayoutBeauty = (layout) => {
                let score = 0;
                
                layout.plots.forEach(plot => {
                    const spots = plot.spots;
                    
                    // 1. 计算作物聚集度（同类作物相邻越多越好）
                    let clusterScore = 0;
                    for (let i = 0; i < spots.length; i++) {
                        if (!spots[i]) continue;
                        
                        // 检查相邻位置的同类作物
                        const neighbors = this.getNeighborIndices(i, plot.type);
                        neighbors.forEach(j => {
                            if (spots[j] === spots[i]) clusterScore++;
                        });
                    }
                    score += clusterScore * 10;
                    
                    // 2. 对称性加分（检查左右对称）
                    let symmetryScore = 0;
                    if (plot.type === '3x3') {
                        // 3x3的对称性检查
                        if (spots[0] === spots[2]) symmetryScore += 5;
                        if (spots[3] === spots[5]) symmetryScore += 5;
                        if (spots[6] === spots[8]) symmetryScore += 5;
                    } else if (plot.type.includes('10-staggered')) {
                        // 10坑的对称性检查
                        if (spots[0] === spots[2]) symmetryScore += 5;
                        if (spots[5] === spots[7]) symmetryScore += 5;
                    }
                    score += symmetryScore;
                    
                    // 3. 中心优先（中心位置有作物加分）
                    if (plot.type === '3x3' && spots[4]) {
                        score += 8;
                    }
                    
                    // 4. 避免过于分散（空位太多扣分）
                    const emptyCount = spots.filter(s => !s).length;
                    score -= emptyCount * 2;
                });
                
                return score;
            };
            
            // 对所有布局评分并排序
            const scoredLayouts = layouts.map(layout => ({
                layout,
                score: evaluateLayoutBeauty(layout)
            }));
            
            scoredLayouts.sort((a, b) => b.score - a.score);
            
            // 返回前count个最美观的布局
            return scoredLayouts.slice(0, count).map(item => item.layout);
        },
        
        // 获取相邻位置的索引
        getNeighborIndices(index, plotType) {
            const neighbors = [];
            
            if (plotType === '3x3') {
                // 3x3网格的相邻关系
                const row = Math.floor(index / 3);
                const col = index % 3;
                
                // 上下左右
                if (row > 0) neighbors.push(index - 3);
                if (row < 2) neighbors.push(index + 3);
                if (col > 0) neighbors.push(index - 1);
                if (col < 2) neighbors.push(index + 1);
            } else if (plotType.includes('10-staggered')) {
                // 10坑的相邻关系（简化版本）
                const adjacency = {
                    0: [1, 3],
                    1: [0, 2, 3, 4],
                    2: [1, 4],
                    3: [0, 1, 5, 6],
                    4: [1, 2, 6, 7],
                    5: [3, 6, 8],
                    6: [3, 4, 5, 7, 8, 9],
                    7: [4, 6, 9],
                    8: [5, 6],
                    9: [6, 7]
                };
                
                if (adjacency[index]) {
                    neighbors.push(...adjacency[index]);
                }
            }
            
            return neighbors;
        },
        
        // 随机抽取当前类型的若干布局
        sampleLayoutsByType(type, count = 4) {
            const all = this.plantingPreview.byType[type] || [];
            if (all.length <= count) return all.slice();
            const picked = new Set();
            const res = [];
            while (res.length < count && picked.size < all.length) {
                const idx = Math.floor(Math.random() * all.length);
                if (!picked.has(idx)) {
                    picked.add(idx);
                    res.push(all[idx]);
                }
            }
            return res;
        },
        
        // UI 调用：换一批（重新生成新布局）
        randomizePreview(type) {
            if (!this.plantingPreview.combo) return;
            
            const combo = this.plantingPreview.combo;
            const crops = combo.crops;
            const ratioMatch = combo.name.match(/(\d+):(\d+)(?::(\d+))?/);
            if (!ratioMatch) return;
            
            const ratios = [
                parseInt(ratioMatch[1]),
                parseInt(ratioMatch[2]),
                ratioMatch[3] ? parseInt(ratioMatch[3]) : 0
            ].filter(r => r > 0);
            
            // 获取当前显示的布局签名，确保新布局完全不同
            const currentLayouts = this.plantingPreview.sample[type] || [];
            const currentSignatures = new Set(currentLayouts.map(layout => this.getLayoutSignature(layout)));
            
            // 获取最近50个签名黑名单，避免短期重复
            const recentSignatures = new Set(this.plantingPreview.recentSignatures[type] || []);
            const excludeSignatures = new Set([...currentSignatures, ...recentSignatures]);
            
            // 生成更多候选布局，确保有足够的选择
            const candidateLayouts = this.generateLayouts(crops, ratios, type, 20);
            
            // 筛选出与当前布局完全不同的新布局
            const newLayouts = [];
            const seen = new Set();
            
            for (const layout of candidateLayouts) {
                const signature = this.getLayoutSignature(layout);
                
                // 检查是否与当前布局和黑名单不同，且未被选择过
                if (!excludeSignatures.has(signature) && !seen.has(signature)) {
                    seen.add(signature);
                    newLayouts.push(layout);
                    
                    // 需要4个不同的布局
                    if (newLayouts.length >= 4) break;
                }
            }
            
            // 如果找不到足够的不同布局，尝试更多次生成
            let attempts = 0;
            while (newLayouts.length < 4 && attempts < 10) {
                attempts++;
                
                const moreLayouts = this.generateLayouts(crops, ratios, type, 10);
                for (const layout of moreLayouts) {
                    const signature = this.getLayoutSignature(layout);
                    
                    if (!excludeSignatures.has(signature) && !seen.has(signature)) {
                        seen.add(signature);
                        newLayouts.push(layout);
                        
                        if (newLayouts.length >= 4) break;
                    }
                }
            }
            
            // 如果还是不够4个，用简单算法强制生成差异
            if (newLayouts.length < 4) {
                const forcedLayouts = this.generateForcedDifferentLayouts(crops, ratios, type, 4 - newLayouts.length, excludeSignatures, seen);
                newLayouts.push(...forcedLayouts);
            }
            
            // 确保有4个布局
            const finalLayouts = newLayouts.slice(0, 4);
            
            // 为新布局计算像素坐标（render）
            finalLayouts.forEach(l => {
                l.plots.forEach(p => {
                    if (!p.render) p.render = this.computePixelCoords(p.coords);
                });
            });
            
            // 更新最近签名黑名单（保持最近50个）
            const newSignatures = finalLayouts.map(layout => this.getLayoutSignature(layout));
            const recentQueue = this.plantingPreview.recentSignatures[type];
            
            // 添加新签名到队列
            recentQueue.push(...newSignatures);
            
            // 保持队列长度为50
            if (recentQueue.length > 50) {
                this.plantingPreview.recentSignatures[type] = recentQueue.slice(-50);
            }
            
            // 更新显示
            this.plantingPreview.sample[type] = finalLayouts;
        },
        
        // 获取布局的唯一签名（用于比较布局是否相同）
        getLayoutSignature(layout) {
            const plotSignatures = layout.plots.map(plot => plot.spots.join(''));
            return plotSignatures.join('|');
        },
        
        // 强制生成与已有布局不同的新布局
        generateForcedDifferentLayouts(crops, ratios, plotType, needed, excludeSignatures, alreadySelected) {
            const layouts = [];
            const plotSize = plotType === '3x3' ? 9 : 10;
            
            // 计算每种作物在单地皮的数量
            const ratioSum = ratios.reduce((a, b) => a + b, 0);
            const k = Math.floor(plotSize / ratioSum);
            const counts = ratios.map(r => r * k);
            
            let attempts = 0;
            const maxAttempts = 100;
            
            while (layouts.length < needed && attempts < maxAttempts) {
                attempts++;
                
                // 使用更激进的随机策略
                const layout = this.generateExtremelyRandomLayout(crops, counts, plotType, attempts);
                const signature = this.getLayoutSignature(layout);
                
                if (!excludeSignatures.has(signature) && !alreadySelected.has(signature)) {
                    alreadySelected.add(signature);
                    layouts.push(layout);
                }
            }
            
            return layouts;
        },
        
        // 生成极度随机的布局（确保差异性）
        generateExtremelyRandomLayout(crops, counts, plotType) {
            const coordsA = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-left');
            const coordsB = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-right');
            const plotSize = plotType === '3x3' ? 9 : 10;
            
            // 使用完全随机的方法生成两个地块
            const spotsA = this.generateExtremelyRandomPlot(plotSize, crops, counts);
            const spotsB = this.generateExtremelyRandomPlot(plotSize, crops, counts);
            
            return {
                plots: [
                    { type: plotType === '3x3' ? '3x3' : '10-staggered-left', spots: spotsA, coords: coordsA },
                    { type: plotType === '3x3' ? '3x3' : '10-staggered-right', spots: spotsB, coords: coordsB }
                ]
            };
        },
        
        // 生成极度随机的单个地块
        generateExtremelyRandomPlot(plotSize, crops, counts) {
            const spots = Array(plotSize).fill(null);
            
            // 创建作物列表
            const cropList = [];
            for (let i = 0; i < crops.length; i++) {
                for (let j = 0; j < counts[i]; j++) {
                    cropList.push(crops[i]);
                }
            }
            
            // 填充空位
            const emptyCount = plotSize - cropList.length;
            for (let i = 0; i < emptyCount; i++) {
                cropList.push(null);
            }
            
            // 完全随机打乱
            for (let i = cropList.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [cropList[i], cropList[j]] = [cropList[j], cropList[i]];
            }
            
            // 再次随机打乱
            for (let i = cropList.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [cropList[i], cropList[j]] = [cropList[j], cropList[i]];
            }
            
            // 随机选择起始位置
            const startPos = Math.floor(Math.random() * plotSize);
            
            // 从随机位置开始填充
            for (let i = 0; i < cropList.length; i++) {
                const pos = (startPos + i) % plotSize;
                spots[pos] = cropList[i];
            }
            
            return spots;
        },
        
        // 检查配比是否适合指定布局类型
        isRatioSuitableForLayout(ratios, plotType) {
            const plotSize = plotType === '3x3' ? 9 : 10;
            const ratioSum = ratios.reduce((a, b) => a + b, 0);
            const k = Math.floor(plotSize / ratioSum);
            
            // 计算每种作物在单地皮的数量
            for (let i = 0; i < ratios.length; i++) {
                const count = ratios[i] * k;
                // 每种作物在两地皮总数必须≥4才能满足家族条件
                if (count * 2 < 4) {
                    return false;
                }
            }
            return true;
        },
        
        // 生成按类型分组的布局
        generatePlantingLayoutsByType(combo) {
            const crops = combo.crops;
            const ratioMatch = combo.name.match(/(\d+):(\d+)(?::(\d+))?/);
            if (!ratioMatch) return { '3x3': [], '10': [] };
            const ratios = [
                parseInt(ratioMatch[1]),
                parseInt(ratioMatch[2]),
                ratioMatch[3] ? parseInt(ratioMatch[3]) : 0
            ].filter(r => r > 0);
            
            // 检查各布局类型的适用性
            const layouts3 = this.isRatioSuitableForLayout(ratios, '3x3') 
                ? this.generateLayouts(crops, ratios, '3x3', 8) 
                : [];
            const layouts10 = this.isRatioSuitableForLayout(ratios, '10') 
                ? this.generateLayouts(crops, ratios, '10', 8) 
                : [];
            
            return { '3x3': layouts3, '10': layouts10 };
        },
        
        // 核心生成算法 - 使用改进的簇算法
        generateLayouts(crops, ratios, plotType, count = 4) {
            const layouts = [];
            const plotSize = plotType === '3x3' ? 9 : 10;
            const coordsA = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-left');
            const coordsB = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-right');
            
            // 计算每种作物在单地皮的数量
            const ratioSum = ratios.reduce((a, b) => a + b, 0);
            const k = Math.floor(plotSize / ratioSum);
            const counts = ratios.map(r => r * k);
            
            // 基本验证：每种作物总数必须>=4
            for (let i = 0; i < counts.length; i++) {
                if (counts[i] * 2 < 4) {
                    // 无法满足家族条件，返回基本布局
                    return this.generateFallbackLayouts(crops, counts, plotType, count);
                }
            }
            
            // 尝试使用簇算法生成布局
            const clusterLayouts = this.generateClusterLayouts(crops, counts, plotType, Math.max(50, count * 10));
            if (clusterLayouts.length >= count) {
                // 关键：候选已经被洗牌，直接取前count个即可，保证多样性
                return clusterLayouts.slice(0, count);
            }
            
            // 如果簇算法失败，回退到简单算法
            for (let variant = 0; variant < count; variant++) {
                const spotsA = this.fillPlot(plotSize, crops, counts, variant);
                const spotsB = this.fillPlot(plotSize, crops, counts, variant + count);
                
                const plotTypeA = plotType === '3x3' ? '3x3' : '10-staggered-left';
                const plotTypeB = plotType === '3x3' ? '3x3' : '10-staggered-right';
                
                layouts.push({
                    plots: [
                        { type: plotTypeA, spots: spotsA, coords: coordsA },
                        { type: plotTypeB, spots: spotsB, coords: coordsB }
                    ]
                });
            }
            
            return layouts;
        },
        
        // 簇算法生成布局 - 改进版，增加多样性
        generateClusterLayouts(crops, counts, plotType, maxLayouts = 100) {  // 提高到100个候选
            const layouts = [];
            const plotSize = plotType === '3x3' ? 9 : 10;
            const coordsA = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-left');
            const coordsB = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-right');
            
            const seen = new Set();
            let attempts = 0;
            const maxAttempts = 1000;  // 提高尝试次数
            
            while (layouts.length < maxLayouts && attempts < maxAttempts) {
                attempts++;
                
                // 第一步：为每个地块独立生成满足配比的布局
                const spotsA = this.generateSinglePlotLayout(plotSize, crops, counts);
                const spotsB = this.generateSinglePlotLayout(plotSize, crops, counts);
                
                // 第二步：验证两个地块组合是否满足家族条件
                if (this.validateTwoPlots(spotsA, spotsB, coordsA, coordsB, 
                    plotType === '3x3' ? '3x3' : '10-staggered-left',
                    plotType === '3x3' ? '3x3' : '10-staggered-right')) {
                    
                    const signature = spotsA.join(',') + '|' + spotsB.join(',');
                    if (!seen.has(signature)) {
                        seen.add(signature);
                        
                        layouts.push({
                            plots: [
                                { type: plotType === '3x3' ? '3x3' : '10-staggered-left', spots: spotsA, coords: coordsA },
                                { type: plotType === '3x3' ? '3x3' : '10-staggered-right', spots: spotsB, coords: coordsB }
                            ]
                        });
                    }
                }
            }
            
            // 关键改进：真正随机打乱所有候选布局！
            return this.shuffleArray(layouts);
        },
        
        // 构建邻接表（距离<=1.6认为相邻，用于簇生长）
        buildAdjacencyList(plotType, bias = null) {
            const coords = this.getPlotCoords(plotType);
            const adj = [];
            
            for (let i = 0; i < coords.length; i++) {
                adj[i] = [];
                for (let j = 0; j < coords.length; j++) {
                    if (i !== j) {
                        const dx = Math.abs(coords[i].x - coords[j].x);
                        const dy = Math.abs(coords[i].y - coords[j].y);
                        
                        let isAdjacent = false;
                        
                        if (bias === 'horizontal') {
                            // 横向偏向：优先横向连接，纵向要求更严格
                            isAdjacent = (dx <= 1.6 && dy <= 0.8) || (dx <= 0.8 && dy <= 1.6);
                        } else if (bias === 'vertical') {
                            // 纵向偏向：优先纵向连接，横向要求更严格
                            isAdjacent = (dy <= 1.6 && dx <= 0.8) || (dy <= 0.8 && dx <= 1.6);
                        } else {
                            // 标准邻接：所有方向平等
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            isAdjacent = dist <= 1.6;
                        }
                        
                        if (isAdjacent) {
                            adj[i].push(j);
                        }
                    }
                }
            }
            
            return adj;
        },
        
        // 随机打乱数组
        shuffleArray(array) {
            const result = [...array];
            for (let i = result.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [result[i], result[j]] = [result[j], result[i]];
            }
            return result;
        },
        
        // 生成单个地块的布局 - 改进的多策略算法
        generateSinglePlotLayout(plotSize, crops, counts) {
            // 随机选择生成策略，增加多样性
            const strategy = Math.random();
            
            if (strategy < 0.33) {
                // 33%概率：使用簇生长算法（可能产生各种形状）
                return this.generateClusterGrowthLayout(plotSize, crops, counts);
            } else if (strategy < 0.66) {
                // 33%概率：使用模板布局（行、列、对角等固定模式）
                return this.generateTemplateLayout(plotSize, crops, counts);
            } else {
                // 34%概率：使用完全随机（可能不满足家族条件但多样性最高）
                return this.generateSimpleRandomLayout(plotSize, crops, counts);
            }
        },
        
        // 簇生长布局 - 支持多种子和灵活形状
        generateClusterGrowthLayout(plotSize, crops, counts) {
            const plotType = plotSize === 9 ? '3x3' : '10-staggered-left';
            
            // 随机选择邻接偏向（33%横向，33%纵向，34%标准）
            const biasRand = Math.random();
            let bias = null;
            if (biasRand < 0.33) {
                bias = 'horizontal';
            } else if (biasRand < 0.66) {
                bias = 'vertical';
            }
            
            const adj = this.buildAdjacencyList(plotType, bias);
            
            for (let attempt = 0; attempt < 10; attempt++) {
                const spots = Array(plotSize).fill(null);
                const remain = [...counts];
                
                // 随机打乱作物处理顺序
                const cropOrder = this.shuffleArray(crops.map((crop, idx) => ({ crop, idx })));
                
                let success = true;
                
                for (const { crop, idx } of cropOrder) {
                    const need = remain[idx];
                    if (need === 0) continue;
                    
                    // 改进：可能使用多个种子
                    const seedCount = Math.random() < 0.5 ? 1 : Math.min(2, need);
                    
                    // 获取所有空位
                    const emptySpots = [];
                    for (let i = 0; i < plotSize; i++) {
                        if (spots[i] === null) emptySpots.push(i);
                    }
                    
                    if (emptySpots.length < need) {
                        success = false;
                        break;
                    }
                    
                    // 随机选择种子
                    const shuffledSeeds = this.shuffleArray(emptySpots);
                    const seeds = shuffledSeeds.slice(0, seedCount);
                    
                    // 从多个种子同时生长
                    const cluster = new Set(seeds);
                    const frontier = [...seeds];
                    
                    // BFS扩张
                    while (cluster.size < need && frontier.length > 0) {
                        // 随机选择扩张点（不总是第一个）
                        const idx = Math.floor(Math.random() * frontier.length);
                        const cur = frontier.splice(idx, 1)[0];
                        
                        const neighbors = this.shuffleArray(adj[cur]);
                        
                        for (const nb of neighbors) {
                            if (!cluster.has(nb) && spots[nb] === null) {
                                cluster.add(nb);
                                frontier.push(nb);
                                
                                if (cluster.size >= need) break;
                            }
                        }
                    }
                    
                    // 如果成功生长到所需数量
                    if (cluster.size >= need) {
                        const clusterArray = Array.from(cluster);
                        const selectedPositions = this.shuffleArray(clusterArray).slice(0, need);
                        
                        for (const pos of selectedPositions) {
                            spots[pos] = crop;
                        }
                        
                        remain[idx] = 0;
                    } else {
                        success = false;
                        break;
                    }
                }
                
                if (success) {
                    return spots;
                }
            }
            
            // 回退到简单随机
            return this.generateSimpleRandomLayout(plotSize, crops, counts);
        },
        
        // 3x3坐标变换函数
        transform3x3(spots, transformType) {
            const transforms = {
                rot90:  [6,3,0,7,4,1,8,5,2],    // 顺时针90度
                rot180: [8,7,6,5,4,3,2,1,0],    // 180度
                rot270: [2,5,8,1,4,7,0,3,6],    // 270度
                flipH:  [2,1,0,5,4,3,8,7,6],    // 水平翻转
                flipV:  [6,7,8,3,4,5,0,1,2],    // 垂直翻转
                identity: [0,1,2,3,4,5,6,7,8]   // 不变换
            };
            
            const mapping = transforms[transformType];
            return mapping.map(i => spots[i]);
        },
        
        // 行洗牌（适用于横排模板）
        shuffleRows(template) {
            const rowOrder = this.shuffleArray([0, 1, 2]);
            const newTemplate = [[], [], []];
            
            for (let i = 0; i < 3; i++) {
                newTemplate[i] = template[rowOrder[i]];
            }
            
            return newTemplate;
        },
        
        // 列洗牌（适用于竖排模板）
        shuffleColumns(template) {
            const colOrder = this.shuffleArray([0, 1, 2]);
            const newTemplate = [[], [], []];
            
            for (let i = 0; i < 3; i++) {
                newTemplate[i] = [];
                for (let j = 0; j < template[i].length; j++) {
                    const oldPos = template[i][j];
                    const row = Math.floor(oldPos / 3);
                    const col = oldPos % 3;
                    const newCol = colOrder.indexOf(col);
                    newTemplate[i].push(row * 3 + newCol);
                }
            }
            
            return newTemplate;
        },
        
        // 模板布局 - 使用预定义的模式但随机化位置 + 几何变换
        generateTemplateLayout(plotSize, crops, counts) {
            if (plotSize !== 9) {
                // 10坑暂时使用随机
                return this.generateSimpleRandomLayout(plotSize, crops, counts);
            }
            
            const spots = Array(9).fill(null);
            
            // 定义多种3x3模板
            let templates = [
                // 横排
                { type: 'rows', patterns: [[0,1,2], [3,4,5], [6,7,8]] },
                // 竖排  
                { type: 'cols', patterns: [[0,3,6], [1,4,7], [2,5,8]] },
                // 对角线
                { type: 'other', patterns: [[0,1,3], [2,4,6], [5,7,8]] },
                // L形
                { type: 'other', patterns: [[0,1,3], [2,5,8], [4,6,7]] },
                // Z形
                { type: 'other', patterns: [[0,1,4], [2,3,6], [5,7,8]] },
                // 三角形
                { type: 'other', patterns: [[0,1,2], [3,4,7], [5,6,8]] },
                // 十字形
                { type: 'other', patterns: [[1,3,4], [0,2,6], [5,7,8]] },
                // 新增：外圈布局
                { type: 'other', patterns: [[0,1,2], [3,5,7], [6,8,4]] },
                // 新增：米字形
                { type: 'other', patterns: [[1,3,4], [0,2,5], [6,7,8]] }
            ];
            
            // 随机选择一个模板
            const selectedTemplate = templates[Math.floor(Math.random() * templates.length)];
            let template = selectedTemplate.patterns;
            
            // 根据模板类型进行特殊处理
            if (selectedTemplate.type === 'rows') {
                // 横排模板：随机洗牌行顺序
                template = this.shuffleRows(template);
            } else if (selectedTemplate.type === 'cols') {
                // 竖排模板：随机洗牌列顺序
                template = this.shuffleColumns(template);
            }
            
            // 随机打乱作物到模板的映射
            const shuffledIndices = this.shuffleArray([0, 1, 2]);
            
            // 填充模板
            for (let i = 0; i < Math.min(3, crops.length); i++) {
                const positions = template[shuffledIndices[i]];
                const crop = crops[i];
                const count = counts[i];
                
                // 只填充需要的数量
                for (let j = 0; j < Math.min(count, positions.length); j++) {
                    spots[positions[j]] = crop;
                }
            }
            
            // 随机应用几何变换（50%概率）
            if (Math.random() < 0.5) {
                const transformTypes = ['rot90', 'rot180', 'rot270', 'flipH', 'flipV'];
                const randomTransform = transformTypes[Math.floor(Math.random() * transformTypes.length)];
                return this.transform3x3(spots, randomTransform);
            }
            
            return spots;
        },
        
        // 简单随机排列作为回退方案
        generateSimpleRandomLayout(plotSize, crops, counts) {
            const cropList = [];
            for (let i = 0; i < crops.length; i++) {
                for (let j = 0; j < counts[i]; j++) {
                    cropList.push(crops[i]);
                }
            }
            
            // 填充空位
            const emptyCount = plotSize - cropList.length;
            for (let i = 0; i < emptyCount; i++) {
                cropList.push(null);
            }
            
            // Fisher-Yates洗牌
            for (let i = cropList.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [cropList[i], cropList[j]] = [cropList[j], cropList[i]];
            }
            
            return cropList;
        },
        

        
        // 填充单个地块
        fillPlot(plotSize, crops, counts, variant = 0) {
            const spots = Array(plotSize).fill(null);
            
            // 根据variant选择不同的填充策略
            const strategy = variant % 4;
            
            if (strategy === 0 || strategy === 2) {
                // 策略1&3：分块填充
                let index = (strategy === 2) ? Math.floor(plotSize / 2) : 0;
                for (let i = 0; i < crops.length; i++) {
                    for (let j = 0; j < counts[i]; j++) {
                        spots[index % plotSize] = crops[i];
                        index++;
                    }
                }
            } else if (strategy === 1) {
                // 策略2：反向分块
                let index = plotSize - 1;
                for (let i = crops.length - 1; i >= 0; i--) {
                    for (let j = 0; j < counts[i]; j++) {
                        if (index >= 0) {
                            spots[index] = crops[i];
                            index--;
                        }
                    }
                }
            } else {
                // 策略4：交替填充
                let positions = [];
                for (let i = 0; i < crops.length; i++) {
                    for (let j = 0; j < counts[i]; j++) {
                        positions.push(crops[i]);
                    }
                }
                // 简单打乱
                for (let i = positions.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [positions[i], positions[j]] = [positions[j], positions[i]];
                }
                for (let i = 0; i < Math.min(plotSize, positions.length); i++) {
                    spots[i] = positions[i];
                }
            }
            
            return spots;
        },
        
        // 备用布局生成（当无法满足家族条件时）
        generateFallbackLayouts(crops, counts, plotType, count) {
            const layouts = [];
            const plotSize = plotType === '3x3' ? 9 : 10;
            const coordsA = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-left');
            const coordsB = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-right');
            
            // 生成简单布局，不验证家族条件
            for (let i = 0; i < count; i++) {
                const spotsA = Array(plotSize).fill(null);
                const spotsB = Array(plotSize).fill(null);
                
                // 填充第一个地块
                let idx = 0;
                for (let j = 0; j < crops.length; j++) {
                    for (let k = 0; k < counts[j]; k++) {
                        if (idx < plotSize) spotsA[idx++] = crops[j];
                    }
                }
                
                // 填充第二个地块（相同布局）
                idx = 0;
                for (let j = 0; j < crops.length; j++) {
                    for (let k = 0; k < counts[j]; k++) {
                        if (idx < plotSize) spotsB[idx++] = crops[j];
                    }
                }
                
                const plotTypeA = plotType === '3x3' ? '3x3' : '10-staggered-left';
                const plotTypeB = plotType === '3x3' ? '3x3' : '10-staggered-right';
                
                layouts.push({
                    plots: [
                        { type: plotTypeA, spots: spotsA, coords: coordsA },
                        { type: plotTypeB, spots: spotsB, coords: coordsB }
                    ]
                });
            }
            
            return layouts;
        },
        
        // 区域生长算法 - 核心函数
        growSeeds(seeds, nSpot, adj) {
            const board = Array(nSpot).fill(null);
            
            // 辅助函数：计算空邻居数量
            const freeNeighborCount = (i) => {
                return adj[i].filter(j => !board[j]).length;
            };
            
            // 辅助函数：BFS找空白连通区域
            const bfsBlank = (start, need) => {
                const queue = [start];
                const seen = new Set([start]);
                
                while (queue.length > 0 && seen.size < need) {
                    const current = queue.shift();
                    for (const neighbor of adj[current]) {
                        if (!board[neighbor] && !seen.has(neighbor)) {
                            seen.add(neighbor);
                            queue.push(neighbor);
                        }
                    }
                }
                
                return Array.from(seen);
            };
            
            // 按种子顺序生长
            for (const seed of seeds) {
                // 找所有空位，按空邻居数量降序排序
                const emptyPositions = board
                    .map((v, i) => v === null && Number.isInteger(i) ? i : null)
                    .filter(x => x !== null)
                    .sort((a, b) => freeNeighborCount(b) - freeNeighborCount(a));
                
                let placed = false;
                
                // 尝试从每个空位开始生长
                for (const startPos of emptyPositions) {
                    const cluster = bfsBlank(startPos, seed.count);
                    
                    if (cluster.length === seed.count) {
                        // 成功找到足够大的连通区域
                        cluster.forEach(idx => board[idx] = seed.crop);
                        placed = true;
                        break;
                    }
                }
                
                if (!placed) {
                    return null; // 无法放置当前作物，失败
                }
            }
            
            return board;
        },
        
        // 验证两个地块组合是否满足要求
        validateTwoPlots(spots1, spots2, coords1, coords2, plotTypeA, plotTypeB) {
            const allSpots = [...spots1, ...spots2];
            
            // coords已经是游戏坐标了
            const shift = 4;
            const shiftedB = coords2.map(c => ({ x: c.x + shift, y: c.y }));
            const allCoords = [...coords1, ...shiftedB];

            // 饥荒联机版的家族判定规则：
            // 每株植物需要在半径4格内有至少4株同类植物（包括自己）
            const FAMILY_RADIUS = 4; // 游戏中的 FARM_PLANT_SAME_FAMILY_RADIUS
            const FAMILY_MIN_COUNT = 4; // 游戏中的 FARM_PLANT_SAME_FAMILY_MIN
            
            // 验证每株植物的家族需求
            for (let i = 0; i < allSpots.length; i++) {
                const crop = allSpots[i];
                if (!crop) continue; // 空位跳过
                
                // 计算这株植物周围同类植物的数量
                let sameTypeCount = 0;
                for (let j = 0; j < allSpots.length; j++) {
                    if (allSpots[j] === crop) {
                        // 计算距离
                        const dx = allCoords[i].x - allCoords[j].x;
                        const dy = allCoords[i].y - allCoords[j].y;
                        const distance = Math.sqrt(dx * dx + dy * dy);
                        
                        // 在半径内的同类植物
                        if (distance <= FAMILY_RADIUS) {
                            sameTypeCount++;
                        }
                    }
                }
                
                // 如果同类植物数量少于4，则不满足家族需求
                if (sameTypeCount < FAMILY_MIN_COUNT) {
                    return false;
                }
            }
            
            return true;
        },

		// 直接使用snapping tills的精确坐标
		getPlotCoords(plotType) {
			if (plotType === '3x3') {
				// snapping tills 3x3坐标
				return [
					{x: -1.333, y: -1.333}, {x: 0, y: -1.333}, {x: 1.333, y: -1.333},
					{x: -1.333, y: 0}, {x: 0, y: 0}, {x: 1.333, y: 0},
					{x: -1.333, y: 1.333}, {x: 0, y: 1.333}, {x: 1.333, y: 1.333}
				];
			}
			
			if (plotType === '10-staggered-left') {
				// MAP_HEXAGON
				return [
					{x: 1.6, y: -1.5}, {x: 1.6, y: 0.5},
					{x: 0.8, y: -0.5}, {x: 0.8, y: 1.5},
					{x: 0, y: -1.5}, {x: 0, y: 0.5},
					{x: -0.8, y: -0.5}, {x: -0.8, y: 1.5},
					{x: -1.6, y: -1.5}, {x: -1.6, y: 0.5}
				];
			}
			
			if (plotType === '10-staggered-right') {
				return [
					{x: 1.6, y: -0.5}, {x: 1.6, y: 1.5},
					{x: 0.8, y: -1.5}, {x: 0.8, y: 0.5},
					{x: 0, y: -0.5}, {x: 0, y: 1.5},
					{x: -0.8, y: -1.5}, {x: -0.8, y: 0.5},
					{x: -1.6, y: -0.5}, {x: -1.6, y: 1.5}
				];
			}
			
			return [];
		},

		
		computePerPlotCounts(plotSize, ratios) {
			const ratioSum = ratios.reduce((a, b) => a + b, 0);
			if (ratioSum <= 0) return null;
			const k = Math.floor(plotSize / ratioSum);
			if (k <= 0) return null;
			const counts = ratios.map(r => r * k);
			const used = counts.reduce((a, b) => a + b, 0);
			const empties = plotSize - used;
			return { counts, empties };
		},
		
		generatePlantingLayouts(combo) {
			const crops = combo.crops;
			
			// 获取配比数字
			const ratioMatch = combo.name.match(/(\d+):(\d+)(?::(\d+))?/);
			if (!ratioMatch) return [];
			
			const ratios = [
				parseInt(ratioMatch[1]),
				parseInt(ratioMatch[2]),
				ratioMatch[3] ? parseInt(ratioMatch[3]) : 0
			].filter(r => r > 0);
			
					// 使用新的生成算法，只生成适合的布局类型
		const layouts10 = this.isRatioSuitableForLayout(ratios, '10') 
			? this.generateLayouts(crops, ratios, '10', 5) 
			: [];
		const layouts3x3 = this.isRatioSuitableForLayout(ratios, '3x3') 
			? this.generateLayouts(crops, ratios, '3x3', 5) 
			: [];
		
		// 合并结果
		return [...layouts10, ...layouts3x3].slice(0, 10);
		},
        

        

        

        
        // ======= 模板匹配法：预设推荐布局 =======
        getRecommendedTemplates(crops, ratios, plotType) {
            // 预设的高质量布局模板
            const templates = {
                // 3x3地块模板 - 每个地块9个位置
                '3x3_1:1': [
                    {
                        name: "分层布局",
                        // 前两排种满，第三排空着
                        plotA: ['A','A','A','B','B','B',null,null,null],
                        plotB: ['A','A','A','B','B','B',null,null,null]
                    },
					{
                        name: "分层布局2",
                        plotA: ['A','A','A','A','B','B',null,'B','B'],
                        plotB: ['A','A','A','B','B','A','B','B',null]
                    }
                ],
                '3x3_1:2': [
                    {
                        name: "行列布局",
                        // 第一行A（3个），后两行B（6个）
                        plotA: ['A','A','A','B','B','B','B','B','B'],
                        plotB: ['A','A','A','B','B','B','B','B','B']
                    },
                    {
                        name: "中间横排",
                        // B放在前两行（6个），A放在最后一行（3个）
                        plotA: ['B','B','B','A','A','A','B','B','B'],
                        plotB: ['B','B','B','A','A','A','B','B','B']
                    }
                ],
                '3x3_1:1:1': [
                    {
                        name: "横排布局",
                        // 每种作物占一整行（3个）
                        plotA: ['A','A','A','B','B','B','C','C','C'],
                        plotB: ['A','A','A','B','B','B','C','C','C']
                    }
                ],
                // 10坑地块模板
                '10_1:1': [
                    {
                        name: "上下分层",
                        // 前5个A，后5个B
                        plotA: ['A','A','A','A','A','B','B','B','B','B'],
                        plotB: ['B','B','B','B','B','A','A','A','A','A']
                    },
                    {
                        name: "交替分布",
                        // A和B交替
                        plotA: ['A','B','A','B','A','B','A','B','A','B'],
                        plotB: ['B','A','B','A','B','A','B','A','B','A']
                    }
                ],
                '10_1:2': [
                    {
                        name: "前后分区",
                        // 前3个A，后6个B，最后1空
                        plotA: ['A','A','A','B','B','B','B','B','B',null],
                        plotB: ['B','B','B','B','B','B','A','A','A',null]
                    },
                    {
                        name: "中间集中",
                        // A在中间3个位置，B在两边
                        plotA: ['B','B','A','A','A','B','B','B','B',null],
                        plotB: ['B','B','B','A','A','A','B','B','B',null]
                    }
                ],
                // 10坑 1:1:1 配比
                '10_1:1:1': [
                    {
                        name: "分段布局",
                        // 前3个A，中间3个B，后3个C，最后1空
                        plotA: ['A','A','A','B','B','B','C','C','C',null],
                        plotB: ['C','C','C','A','A','A','B','B','B',null]
                    },
                    {
                        name: "轮转布局",
                        // 顺序轮转
                        plotA: ['A','A','A','B','B','B','C','C','C',null],
                        plotB: ['B','B','B','C','C','C','A','A','A',null]
                    }
                ],
                // 3x3 1:1:2 配比 (每块：2个A + 2个B + 4个C + 1空位)
                '3x3_1:1:2': [
                    {
                        name: "分区布局",
                        // A和B在上方，C在下方
                        plotA: ['A','A','B','B','C','C','C','C',null],
                        plotB: ['B','B','A','A','C','C','C','C',null]
                    },
                    {
                        name: "交替分布",
                        // A、B、C混合分布，C占多数
                        plotA: ['A','B','C','A','B','C','C','C',null],
                        plotB: ['C','C','A','B','C','A','B','C',null]
                    }
                ],
                // 10坑 1:1:2 配比 (每块：2个A + 2个B + 4个C + 2空位)
                '10_1:1:2': [
                    {
                        name: "前中后分区",
                        // 前面A和B，中间和后面主要是C
                        plotA: ['A','A','B','B','C','C','C','C',null,null],
                        plotB: ['C','C','C','C','A','A','B','B',null,null]
                    },
                    {
                        name: "分散布局",
                        // A、B、C分散分布，C占多数
                        plotA: ['A','C','B','C','A','C','B','C',null,null],
                        plotB: ['C','A','C','B','C','A','C','B',null,null]
                    }
                ]
            };
            
            // 构建模板键
            const key = `${plotType}_${ratios.join(':')}`;
            const matchedTemplates = templates[key];
            
            if (!matchedTemplates || matchedTemplates.length === 0) {
                return [];
            }
            
            const coordsA = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-left');
            const coordsB = this.getPlotCoords(plotType === '3x3' ? '3x3' : '10-staggered-right');
            
            return matchedTemplates.map(template => {
                // 将作物字母映射到实际作物ID
                const mapCrop = (letter) => {
                    if (!letter || letter === null) return null;
                    const index = letter.charCodeAt(0) - 65; // A=0, B=1, C=2
                    return crops[index] || null;
                };
                
                return {
                    name: template.name,
                    plots: [
                        {
                            type: plotType === '3x3' ? '3x3' : '10-staggered-left',
                            spots: template.plotA.map(mapCrop),
                            coords: coordsA
                        },
                        {
                            type: plotType === '3x3' ? '3x3' : '10-staggered-right',
                            spots: template.plotB.map(mapCrop),
                            coords: coordsB
                        }
                    ]
                };
            });
        },
        
        // ======= 贪心构造算法：快速生成布局 =======
        // ... existing code ...

        // 直接映射：游戏坐标(原点中心) -> 158像素(中心79,79)
        computePixelCoords(coords, box = 158) {
            if (!coords || coords.length === 0) return [];
            
            // 游戏正方形4x4单位 -> 显示158x158像素
            const scale = box / 4;  // 39.5
            const center = box / 2; // 79
            
            // 圆形大小固定45像素(留出间隙)
            const spotSize = 45;
            const radius = spotSize / 2; // 22.5
            
            // 直接映射，坐标已经以原点为中心
            // 减去半径是因为HTML中用left/top定位（基于圆圈左上角）
            return coords.map(c => ({
                x: c.x * scale + center - radius,
                y: c.y * scale + center - radius,
                d: spotSize
            }));
        },
        
        // 创建云彩效果
        createClouds() {
            // 启动云彩生成器
            this.startCloudGenerator();
        },
        
        // 云彩生成器 - 随机间隔生成云彩（支持批量生成）
        startCloudGenerator() {
            const createCloudBatch = () => {
                if (this.isDarkMode) {
                    // 如果是夜晚模式，等待后再检查
                    setTimeout(createCloudBatch, 10000);
                    return;
                }
                
                const particlesContainer = document.getElementById('particles');
                if (!particlesContainer) return;
                
                // 随机生成数量：基础1个 + 概率性额外生成
                let cloudCount = 1; // 基础必生成1个
                
                // 60% 概率额外生成第2个
                if (Math.random() < 0.6) {
                    cloudCount++;
                    
                    // 25% 概率额外再生成第3个（基于已有2个的情况）
                    if (Math.random() < 0.25) {
                        cloudCount++;
                    }
                }
                

                
                const cloudSizes = ['cloud-small', 'cloud-medium', 'cloud-large'];
                const cloudTypes = ['cloud-type1', 'cloud-type2', 'cloud-type3', 'cloud-type4'];
                
                // 批量创建云彩
                for (let i = 0; i < cloudCount; i++) {
                    // 为多个云彩添加随机延迟，避免同时出现
                    const spawnDelay = i * (2 + Math.random() * 4) * 1000; // 2-6秒间隔
                    
                    setTimeout(() => {
                        const cloud = document.createElement('div');
                        const size = cloudSizes[Math.floor(Math.random() * cloudSizes.length)];
                        const type = cloudTypes[Math.floor(Math.random() * cloudTypes.length)];
                        cloud.className = `cloud ${type} ${size}`;
                        
                        // 随机高度（屏幕上方20%-60%，更大范围）
                        cloud.style.top = (20 + Math.random() * 40) + '%';
                        
                        // 动画持续时间（30-50秒，更慢更自然）
                        const duration = 30 + Math.random() * 20;
                        cloud.style.animationDuration = duration + 's';
                        
                        // 透明度（0.7-0.9，更明显）
                        cloud.style.opacity = 0.7 + Math.random() * 0.2;
                        
                        particlesContainer.appendChild(cloud);
                        
                        // 动画结束后移除云彩元素
                        setTimeout(() => {
                            if (cloud.parentNode) {
                                cloud.parentNode.removeChild(cloud);
                            }
                        }, (duration + 1) * 1000);
                    }, spawnDelay);
                }
                
                // 随机等待30-90秒后生成下一批云彩
                const nextDelay = (10 + Math.random() * 20) * 1000;
                setTimeout(createCloudBatch, nextDelay);
            };
            
            // 等待5-15秒后开始第一批云彩
            const initialDelay = (5 + Math.random() * 5) * 1000;
            setTimeout(createCloudBatch, initialDelay);
        },
        
        // 创建流星效果
        createMeteors() {
            // 启动流星生成器
            this.startMeteorGenerator();
        },
        
        // 流星生成器 - 随机间隔生成流星（支持批量生成）
        startMeteorGenerator() {
            const createMeteorBatch = () => {
                if (!this.isDarkMode) {
                    // 如果不是夜晚模式，等待后再检查
                    setTimeout(createMeteorBatch, 5000);
                    return;
                }
                
                const particlesContainer = document.getElementById('particles');
                if (!particlesContainer) return;
                
                // 随机生成数量：基础1个 + 概率性额外生成
                let meteorCount = 1; // 基础必生成1个
                
                // 50% 概率额外生成第2个
                if (Math.random() < 0.5) {
                    meteorCount++;
                    
                    // 20% 概率额外再生成第3个（基于已有2个的情况）
                    if (Math.random() < 0.2) {
                        meteorCount++;
                    }
                }
                

                
                const meteorSizes = ['meteor-small', '', 'meteor-large'];
                const meteorDirections = ['meteor-from-left', 'meteor-from-right'];
                
                // 批量创建流星
                for (let i = 0; i < meteorCount; i++) {
                    // 为多个流星添加随机延迟，避免同时出现
                    const spawnDelay = i * (1 + Math.random() * 3) * 1000; // 1-4秒间隔
                    
                    setTimeout(() => {
                        const meteor = document.createElement('div');
                        const size = meteorSizes[Math.floor(Math.random() * meteorSizes.length)];
                        const direction = meteorDirections[Math.floor(Math.random() * meteorDirections.length)];
                        meteor.className = `meteor ${direction} ${size}`.trim();
                        
                        // 根据方向设置不同的起始位置
                        this.setMeteorPosition(meteor, direction);
                        
                        // 流星极速划过：0.4-0.7秒
                        const duration = 0.4 + Math.random() * 0.3;
                        meteor.style.animationDuration = duration + 's';
                        
                        // 根据方向设置拖尾角度
                        this.setMeteorTailAngle(meteor, direction);
                        
                        particlesContainer.appendChild(meteor);
                        
                        // 动画结束后移除流星元素
                        setTimeout(() => {
                            if (meteor.parentNode) {
                                meteor.parentNode.removeChild(meteor);
                            }
                        }, (duration + 0.1) * 1000);
                    }, spawnDelay);
                }
                
                // 随机等待45-90秒后生成下一批流星
                const nextDelay = (5 + Math.random() * 10) * 1000;
                setTimeout(createMeteorBatch, nextDelay);
            };
            
            // 等待10-20秒后开始第一批流星
            const initialDelay = (1 + Math.random() * 5) * 1000;
            setTimeout(createMeteorBatch, initialDelay);
        },
        
        // 根据方向设置流星位置
        setMeteorPosition(meteor, direction) {
            switch(direction) {
                case 'meteor-from-left':
                    // 从右上到左下：大角度倾斜
                    meteor.style.left = '0px';
                    meteor.style.top = '-100px'; // 更高的起始位置，避免停留在屏幕内
                    
                    const leftStartX = 85 + Math.random() * 10; // 85-95vw (屏幕右上角)
                    const leftEndX = -10 + Math.random() * 10;  // -10到0vw (完全移出屏幕)
                    meteor.style.setProperty('--start-x', leftStartX + 'vw');
                    meteor.style.setProperty('--end-x', leftEndX + 'vw');
                    break;
                    
                case 'meteor-from-right':
                    // 从左上到右下：大角度倾斜
                    meteor.style.left = '0px';
                    meteor.style.top = '-100px'; // 更高的起始位置，避免停留在屏幕内
                    
                    const rightStartX = 5 + Math.random() * 10;  // 5-15vw (屏幕左上角)
                    const rightEndX = 90 + Math.random() * 15;   // 90-105vw (完全移出屏幕)
                    meteor.style.setProperty('--start-x', rightStartX + 'vw');
                    meteor.style.setProperty('--end-x', rightEndX + 'vw');
                    break;
            }
        },
        
        // 根据方向设置流星拖尾角度（拖尾与运动方向相反）
        setMeteorTailAngle(meteor, direction) {
            let angle;
            switch(direction) {
                case 'meteor-from-left':
                    // 从右上到左下运动，拖尾指向右上方
                    angle = 40 + Math.random() * 20; // 40-60度，更斜的角度
                    break;
                case 'meteor-from-right':
                    // 从左上到右下运动，拖尾指向左上方
                    angle = -40 - Math.random() * 20; // -40到-60度，更斜的角度
                    break;
                default:
                    angle = 0;
            }
            meteor.style.setProperty('--tail-angle', angle + 'deg');
        },
        
        // 基础粒子生成器
        startParticleGenerator() {
            const createSingleParticle = () => {
                const particlesContainer = document.getElementById('particles');
                if (!particlesContainer) return;
                
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.style.left = Math.random() * 100 + '%';
                
                // 粒子持续时间（20-35秒）
                const duration = 20 + Math.random() * 15;
                particle.style.animationDuration = duration + 's';
                
                particlesContainer.appendChild(particle);
                
                // 动画结束后移除粒子元素
                setTimeout(() => {
                    if (particle.parentNode) {
                        particle.parentNode.removeChild(particle);
                    }
                }, (duration + 1) * 1000);
                
                // 随机等待15-45秒后生成下一个粒子
                const nextDelay = (5 + Math.random() * 10) * 1000;
                setTimeout(createSingleParticle, nextDelay);
            };
            
            // 等待2-8秒后开始第一个粒子
            const initialDelay = (1 + Math.random() * 5) * 1000;
            setTimeout(createSingleParticle, initialDelay);
        },


    },
    
    watch: {
        targetCrop(newVal) {
            // 当目标作物被清除时，自动切换到无需补肥策略
            if (!newVal && this.currentStrategy === 'single-fertilizer') {
                this.currentStrategy = 'no-fertilizer';
            }
        }
    },
    
    mounted() {
        // 初始化主题
        const savedTheme = localStorage.getItem('darkMode');
        if (savedTheme === 'true') {
            this.isDarkMode = true;
            document.body.classList.add('dark');
        }
        
        // 初始化语言
        const savedLang = localStorage.getItem('language');
        if (savedLang && (savedLang === 'zh' || savedLang === 'en')) {
            this.currentLang = savedLang;
        }
        document.title = this.t.title;
        
        // 创建粒子效果
        this.startParticleGenerator();
        
        // 创建云彩效果（白天显示）
        this.createClouds();
        
        // 创建流星效果（夜晚显示）
        this.createMeteors();
        
        // 初始加载时生成默认配比
        if (this.currentMode === 'smart' && !this.targetCrop) {
            // 自动显示当前季节的配比
        }
        

    }
}).mount('#app'); 