// 页面元素
const loginPage = document.getElementById('login-page');
const registerPage = document.getElementById('register-page');
const mainApp = document.getElementById('main-app');
const showRegisterLink = document.getElementById('show-register');
const showLoginLink = document.getElementById('show-login');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const logoutBtn = document.getElementById('logout-btn');
const loginMessage = document.getElementById('login-message');
const registerMessage = document.getElementById('register-message');

// 模式选择元素
const systemModeBtn = document.getElementById('system-mode');
const customModeBtn = document.getElementById('custom-mode');

// 当前用户信息
let currentUser = {
    id: null,
    mode: 'system' // 'system' 或 'custom'
};

// 显示消息
function showMessage(element, message, type) {
    element.textContent = message;
    element.className = 'message ' + type;
}

// 切换页面显示
function showPage(page) {
    loginPage.style.display = 'none';
    registerPage.style.display = 'none';
    mainApp.style.display = 'none';
    
    if (page === 'login') {
        loginPage.style.display = 'block';
    } else if (page === 'register') {
        registerPage.style.display = 'block';
    } else if (page === 'main') {
        mainApp.style.display = 'block';
    }
}

// 页面切换事件
showRegisterLink.addEventListener('click', (e) => {
    e.preventDefault();
    showPage('register');
    registerMessage.className = 'message';
    registerMessage.textContent = '';
});

showLoginLink.addEventListener('click', (e) => {
    e.preventDefault();
    showPage('login');
    loginMessage.className = 'message';
    loginMessage.textContent = '';
});

// 登录功能
loginBtn.addEventListener('click', async (e) => {
    // 防止表单默认提交
    e.preventDefault();
    
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    if (!username || !password) {
        showMessage(loginMessage, '请填写完整信息', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage(loginMessage, data.message, 'success');
            // 保存用户信息
            currentUser.id = data.userId;
            // 登录成功，显示主应用
            setTimeout(() => {
                showPage('main');
                // 初始化食物转盘
                window.foodWheel = new FoodWheel();
                // 初始化好友页面
                window.friendsPage = new FriendsPage();
            }, 1000);
        } else {
            showMessage(loginMessage, data.message, 'error');
        }
    } catch (error) {
        showMessage(loginMessage, '网络错误，请稍后重试', 'error');
    }
});

// 注册功能
registerBtn.addEventListener('click', async (e) => {
    // 防止表单默认提交
    e.preventDefault();
    
    const username = document.getElementById('register-username').value;
    const password = document.getElementById('register-password').value;
    
    if (!username || !password) {
        showMessage(registerMessage, '请填写完整信息', 'error');
        return;
    }
    
    if (username.length < 3) {
        showMessage(registerMessage, '用户名至少3个字符', 'error');
        return;
    }
    
    if (password.length < 6) {
        showMessage(registerMessage, '密码至少6个字符', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage(registerMessage, data.message, 'success');
            // 注册成功，自动跳转到登录页
            setTimeout(() => {
                document.getElementById('login-username').value = username;
                showPage('login');
                registerMessage.className = 'message';
                registerMessage.textContent = '';
            }, 1500);
        } else {
            showMessage(registerMessage, data.message, 'error');
        }
    } catch (error) {
        showMessage(registerMessage, '网络错误，请稍后重试', 'error');
    }
});

// 退出登录
logoutBtn.addEventListener('click', async () => {
    try {
        const response = await fetch('/api/logout', {
            method: 'POST'
        });
        
        if (response.ok) {
            currentUser.id = null;
            currentUser.mode = 'system';
            showPage('login');
            document.getElementById('login-username').value = '';
            document.getElementById('login-password').value = '';
            loginMessage.className = 'message';
            loginMessage.textContent = '';
        }
    } catch (error) {
        console.error('退出登录失败:', error);
    }
});

// 默认显示登录页面
showPage('login');

// 在FoodWheel类的constructor方法中添加新的元素引用
class FoodWheel {
    constructor() {
        this.canvas = document.getElementById('wheel');
        this.ctx = this.canvas.getContext('2d');
        this.spinBtn = document.getElementById('spin-btn');
        this.foodInput = document.getElementById('food-input');
        this.addBtn = document.getElementById('add-btn');
        this.editFoodsBtn = document.getElementById('edit-foods-btn');
        this.foodEditDialog = document.getElementById('food-edit-dialog');
        this.closeDialogBtn = document.querySelector('.close-btn');
        this.saveFoodsBtn = document.getElementById('save-foods-btn');
        this.cancelEditBtn = document.getElementById('cancel-edit-btn');
        this.editFoodItems = document.getElementById('edit-food-items');
        this.systemModeBtn = document.getElementById('system-mode');
        this.customModeBtn = document.getElementById('custom-mode');
        
        // 食物列表
        this.systemFoods = [];
        this.customFoods = [];
        this.currentFoods = [];
        
        // 转盘状态
        this.isSpinning = false;
        this.currentRotation = 0;
        this.rotationSpeed = 0;
        this.selectedFood = null;
        this.animationId = null; // 添加动画ID属性
        this.lastSpinTime = 0; // 添加上次旋转时间属性，用于防抖
        this.debounceMessage = null; // 添加防抖消息元素
        
        // 设置初始模式下的按钮可见性
        if (currentUser.mode === 'system') {
            this.editFoodsBtn.style.display = 'none';
        } else {
            this.editFoodsBtn.style.display = 'inline-block';
        }
        
        this.init();
    }
    
    async init() {
        await this.loadSystemFoods();
        await this.loadCustomFoods();
        this.updateCurrentFoods();
        this.drawWheel();
        this.bindEvents();
    }
    
    // 加载系统菜品
    async loadSystemFoods() {
        try {
            const response = await fetch('/api/foods/system');
            this.systemFoods = await response.json();
        } catch (error) {
            console.error('加载系统菜品失败:', error);
            // 使用默认菜品索引
            this.systemFoods = Array.from({length: 10}, (_, i) => ({
                id: `default-${i}`,
                index: i
            }));
        }
    }
    
    // 加载用户自定义菜品
    async loadCustomFoods() {
        try {
            const response = await fetch(`/api/foods/user/${currentUser.id}`);
            this.customFoods = await response.json();
        } catch (error) {
            console.error('加载自定义菜品失败:', error);
            this.customFoods = [];
        }
    }
    
    // 更新当前显示的菜品
    updateCurrentFoods() {
        this.currentFoods = currentUser.mode === 'system' ? this.systemFoods : this.customFoods;
    }
    
    // 修改bindEvents方法，添加编辑食物列表相关事件
    bindEvents() {
        this.spinBtn.addEventListener('click', () => this.spinWheel());
        this.addBtn.addEventListener('click', () => this.addFood());
        this.editFoodsBtn.addEventListener('click', () => this.openFoodEditDialog());
        this.closeDialogBtn.addEventListener('click', () => this.closeFoodEditDialog());
        this.saveFoodsBtn.addEventListener('click', () => this.saveFoodChanges());
        this.cancelEditBtn.addEventListener('click', () => this.closeFoodEditDialog());
        this.foodInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.addFood();
            }
        });
        
        // 模式切换事件
        this.systemModeBtn.addEventListener('click', () => this.switchMode('system'));
        this.customModeBtn.addEventListener('click', () => this.switchMode('custom'));
    }
    
    // 修改switchMode方法，更新编辑食物列表按钮的可见性
    async switchMode(mode) {
        if (currentUser.mode === mode) return;
        
        currentUser.mode = mode;
        
        // 更新按钮状态
        this.systemModeBtn.classList.toggle('active', mode === 'system');
        this.customModeBtn.classList.toggle('active', mode === 'custom');
        
        // 在系统模式下隐藏编辑食物列表按钮，在自定义模式下显示
        if (mode === 'system') {
            this.editFoodsBtn.style.display = 'none';
        } else {
            this.editFoodsBtn.style.display = 'inline-block';
        }
        
        // 更新当前食物列表
        this.updateCurrentFoods();
        
        // 重新渲染转盘
        this.drawWheel();
    }
    
    // 打开食物编辑对话框
    openFoodEditDialog() {
        // 只有在自定义模式下才能编辑食物列表
        if (currentUser.mode !== 'custom') {
            alert('请先切换到自定义模式再编辑食物列表！');
            return;
        }
        
        // 渲染食物列表到编辑对话框
        this.renderEditFoodList();
        
        // 显示对话框
        this.foodEditDialog.style.display = 'flex';
    }
    
    // 关闭食物编辑对话框
    closeFoodEditDialog() {
        this.foodEditDialog.style.display = 'none';
    }
    
    // 渲染食物列表到编辑对话框
    renderEditFoodList() {
        this.editFoodItems.innerHTML = '';
        
        if (this.customFoods.length === 0) {
            const emptyItem = document.createElement('li');
            emptyItem.textContent = '暂无食物，请添加';
            emptyItem.style.textAlign = 'center';
            emptyItem.style.color = '#999';
            this.editFoodItems.appendChild(emptyItem);
            return;
        }
        
        this.customFoods.forEach(food => {
            const li = document.createElement('li');
            
            const foodName = document.createElement('span');
            foodName.textContent = food.name;
            
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = '删除';
            deleteBtn.className = 'delete-food-btn';
            deleteBtn.addEventListener('click', () => this.deleteFood(food.id));
            
            li.appendChild(foodName);
            li.appendChild(deleteBtn);
            
            this.editFoodItems.appendChild(li);
        });
    }
    
    // 删除食物
    async deleteFood(foodId) {
        try {
            const response = await fetch(`/api/foods/user/${foodId}`, {
                method: 'DELETE'
            });
            
            const data = await response.json();
            
            if (response.ok) {
                // 从列表中移除该食物
                this.customFoods = this.customFoods.filter(food => food.id !== foodId);
                
                // 重新渲染编辑列表
                this.renderEditFoodList();
                
                // 如果当前是自定义模式，也更新转盘
                if (currentUser.mode === 'custom') {
                    this.updateCurrentFoods();
                    this.drawWheel();
                }
            } else {
                alert(data.message);
            }
        } catch (error) {
            console.error('删除食物失败:', error);
            alert('网络错误，删除失败');
        }
    }
    
    // 绘制转盘
    drawWheel() {
        const ctx = this.ctx;
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        const radius = Math.min(centerX, centerY) - 10;
        
        // 清空画布
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        if (this.currentFoods.length === 0) {
            // 没有食物时显示提示
            ctx.fillStyle = '#666';
            ctx.font = '20px Microsoft YaHei';
            ctx.textAlign = 'center';
            ctx.fillText('请先添加食物', centerX, centerY);
            return;
        }
        
        const sliceAngle = 2 * Math.PI / this.currentFoods.length;
        const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'];
        
        // 绘制转盘扇形
        this.currentFoods.forEach((food, index) => {
            // 从顶部开始，顺时针绘制
            const startAngle = index * sliceAngle + this.currentRotation - Math.PI / 2;
            const endAngle = startAngle + sliceAngle;
            
            // 绘制扇形
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, startAngle, endAngle);
            ctx.closePath();
            ctx.fillStyle = colors[index % colors.length];
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.stroke();
            
            // 绘制文字
            const textAngle = startAngle + sliceAngle / 2;
            const textX = centerX + Math.cos(textAngle) * (radius * 0.7);
            const textY = centerY + Math.sin(textAngle) * (radius * 0.7);
            
            ctx.fillStyle = '#333';
            ctx.font = '16px Microsoft YaHei';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            
            // 保存当前状态
            ctx.save();
            // 移动到文字位置
            ctx.translate(textX, textY);
            // 旋转文字使其垂直于半径
            ctx.rotate(textAngle + Math.PI / 2);
            // 绘制文字
            ctx.fillText(food.name, 0, 0);
            // 恢复状态
            ctx.restore();
        });
        
        // 绘制中心圆
        ctx.beginPath();
        ctx.arc(centerX, centerY, 20, 0, 2 * Math.PI);
        ctx.fillStyle = '#333';
        ctx.fill();
    }

    
    // 转盘旋转
    spinWheel() {
        if (this.isSpinning) return;
        if (this.currentFoods.length === 0) {
            alert('请先添加食物！');
            return;
        }
        
        // 防抖处理
        const now = Date.now();
        if (now - this.lastSpinTime < 1000) {
            return;
        }
        this.lastSpinTime = now;
        
        this.isSpinning = true;
        this.spinBtn.textContent = '旋转中...';
        this.spinBtn.disabled = true;
        
        // 随机旋转角度（3-6圈 + 随机角度）
        const randomSpins = 3 + Math.random() * 3;
        const randomAngle = Math.random() * 2 * Math.PI;
        const targetRotation = this.currentRotation + randomSpins * 2 * Math.PI + randomAngle;
        
        const startRotation = this.currentRotation;
        const startTime = performance.now();
        const duration = 3000; // 3秒
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // 使用缓动函数
            const easeOut = 1 - Math.pow(1 - progress, 3);
            this.currentRotation = startRotation + (targetRotation - startRotation) * easeOut;
            
            this.drawWheel();
            
            if (progress < 1) {
                this.animationId = requestAnimationFrame(animate);
            } else {
                this.finishSpin();
            }
        };
        
        this.animationId = requestAnimationFrame(animate);
    }
    
    // 完成旋转
    finishSpin() {
        this.isSpinning = false;
        this.spinBtn.textContent = '开始选择';
        this.spinBtn.disabled = false;
        
        // 计算选中的食物
        const sliceAngle = 2 * Math.PI / this.currentFoods.length;
        // 指针指向顶部（0度），计算当前指针指向的扇形
        // 需要考虑转盘的旋转方向和起始角度
        const currentRotation = this.currentRotation % (2 * Math.PI);
        // 将旋转角度转换为从顶部开始的正向角度
        const adjustedRotation = (2 * Math.PI - currentRotation) % (2 * Math.PI);
        // 计算选中的索引
        const selectedIndex = Math.floor(adjustedRotation / sliceAngle) % this.currentFoods.length;
        const selectedFood = this.currentFoods[selectedIndex];
        
        if (selectedFood) {
            // 记录饮食记录
            this.recordEatingChoice(selectedFood.name);
            
            // 显示结果
            setTimeout(() => {
                alert(`今天吃：${selectedFood.name}！🎉`);
            }, 100);
        }
    }
    
    // 记录饮食选择
    async recordEatingChoice(foodName) {
        try {
            const moods = ['😋', '😊', '😐'];
            const randomMood = moods[Math.floor(Math.random() * moods.length)];
            
            await fetch('/api/eating-record', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    userId: currentUser.id,
                    foodName: foodName,
                    mood: randomMood,
                    location: '转盘选择'
                })
            });
        } catch (error) {
            console.error('记录饮食选择失败:', error);
        }
    }
    
    // 保存食物列表更改
    saveFoodChanges() {
        // 关闭对话框
        this.closeFoodEditDialog();
        
        // 如果当前是自定义模式，更新转盘
        if (currentUser.mode === 'custom') {
            this.updateCurrentFoods();
            this.drawWheel();
        }
    }
    
    // 修改addFood方法，添加食物后更新编辑列表
    async addFood() {
        const food = this.foodInput.value.trim();
        if (!food) return;
        
        // 只有在自定义模式下才能添加食物
        if (currentUser.mode !== 'custom') {
            alert('请先切换到自定义模式再添加食物！');
            return;
        }
        
        try {
            const response = await fetch('/api/foods/user', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name: food, userId: currentUser.id })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                // 重新加载自定义食物列表
                await this.loadCustomFoods();
                this.foodInput.value = '';
                
                // 更新编辑列表
                this.renderEditFoodList();
                
                // 如果当前是自定义模式，也更新转盘
                if (currentUser.mode === 'custom') {
                    this.updateCurrentFoods();
                    this.drawWheel();
                }
            } else {
                alert(data.message);
            }
        } catch (error) {
            console.error('添加食物失败:', error);
            alert('网络错误，添加失败');
        }
    }
}

// 好友页面管理类
class FriendsPage {
    constructor() {
        this.wheelTab = document.getElementById('wheel-tab');
        this.friendsTab = document.getElementById('friends-tab');
        this.wheelPage = document.getElementById('wheel-page');
        this.friendsPage = document.getElementById('friends-page');
        this.friendsList = document.getElementById('friends-list');
        this.eatingRecords = document.getElementById('eating-records');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        
        this.selectedDays = 7;
        this.selectedFriend = null;
        this.friends = [];
        this.records = [];
        
        this.bindEvents();
    }
    
    bindEvents() {
        // 标签页切换
        this.wheelTab.addEventListener('click', () => this.switchTab('wheel'));
        this.friendsTab.addEventListener('click', () => this.switchTab('friends'));
        
        // 时间筛选
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const days = parseInt(e.target.id.replace('filter-', '').replace('day', '').replace('days', ''));
                this.setTimeFilter(days);
            });
        });
    }
    
    switchTab(tab) {
        if (tab === 'wheel') {
            this.wheelTab.classList.add('active');
            this.friendsTab.classList.remove('active');
            this.wheelPage.style.display = 'block';
            this.friendsPage.style.display = 'none';
        } else if (tab === 'friends') {
            this.wheelTab.classList.remove('active');
            this.friendsTab.classList.add('active');
            this.wheelPage.style.display = 'none';
            this.friendsPage.style.display = 'block';
            
            // 加载好友数据
            this.loadFriendsData();
        }
    }
    
    setTimeFilter(days) {
        this.selectedDays = days;
        
        // 更新按钮状态
        this.filterBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.id === `filter-${days}day${days > 1 ? 's' : ''}`) {
                btn.classList.add('active');
            }
        });
        
        // 重新加载记录
        this.loadEatingRecords();
    }
    
    async loadFriendsData() {
        try {
            const response = await fetch(`/api/friends/${currentUser.id}`);
            if (response.ok) {
                this.friends = await response.json();
                this.renderFriendsList();
                this.loadEatingRecords();
            } else {
                this.showError('加载好友列表失败');
            }
        } catch (error) {
            console.error('加载好友数据失败:', error);
            this.showError('网络错误，请稍后重试');
        }
    }
    
    renderFriendsList() {
        if (this.friends.length === 0) {
            this.friendsList.innerHTML = `
                <div class="empty-state">
                    <div class="icon">👥</div>
                    <p>暂无好友</p>
                </div>
            `;
            return;
        }
        
        this.friendsList.innerHTML = this.friends.map(friend => `
            <div class="friend-card" data-friend-id="${friend.id}">
                <div class="friend-avatar">${friend.displayName.charAt(0)}</div>
                <span>${friend.displayName}</span>
            </div>
        `).join('');
        
        // 绑定好友卡片点击事件
        this.friendsList.querySelectorAll('.friend-card').forEach(card => {
            card.addEventListener('click', () => {
                const friendId = card.dataset.friendId;
                this.selectFriend(friendId, card);
            });
        });
    }
    
    selectFriend(friendId, cardElement) {
        // 更新选中状态
        this.friendsList.querySelectorAll('.friend-card').forEach(card => {
            card.classList.remove('selected');
        });
        
        if (this.selectedFriend === friendId) {
            // 取消选择
            this.selectedFriend = null;
        } else {
            // 选择好友
            this.selectedFriend = friendId;
            cardElement.classList.add('selected');
        }
        
        // 重新加载记录
        this.loadEatingRecords();
    }
    
    async loadEatingRecords() {
        this.eatingRecords.innerHTML = '<div class="loading">加载中...</div>';
        
        try {
            let url;
            if (this.selectedFriend) {
                // 加载特定好友的记录
                url = `/api/friends/${this.selectedFriend}/eating-records?days=${this.selectedDays}`;
            } else {
                // 加载所有好友的记录
                url = `/api/friends-eating-records/${currentUser.id}?days=${this.selectedDays}`;
            }
            
            const response = await fetch(url);
            if (response.ok) {
                this.records = await response.json();
                this.renderEatingRecords();
            } else {
                this.showError('加载饮食记录失败');
            }
        } catch (error) {
            console.error('加载饮食记录失败:', error);
            this.showError('网络错误，请稍后重试');
        }
    }
    
    renderEatingRecords() {
        if (this.records.length === 0) {
            this.eatingRecords.innerHTML = `
                <div class="empty-state">
                    <div class="icon">🍽️</div>
                    <p>暂无饮食记录</p>
                </div>
            `;
            return;
        }
        
        this.eatingRecords.innerHTML = this.records.map(record => {
            const eatTime = new Date(record.eatTime);
            const timeStr = this.formatTime(eatTime);
            
            return `
                <div class="eating-record">
                    <div class="record-header">
                        <div class="friend-avatar">${record.user.displayName.charAt(0)}</div>
                        <span class="record-user">${record.user.displayName}</span>
                        <span class="record-time">${timeStr}</span>
                    </div>
                    <div class="record-food">${record.foodName}</div>
                    <div class="record-details">
                        <div class="record-mood">
                            <span>${record.mood}</span>
                            <span>心情</span>
                        </div>
                        ${record.location ? `
                        <div class="record-location">
                            <span>📍</span>
                            <span>${record.location}</span>
                        </div>
                        ` : ''}
                    </div>
                </div>
            `;
        }).join('');
    }
    
    formatTime(date) {
        const now = new Date();
        const diff = now - date;
        const minutes = Math.floor(diff / (1000 * 60));
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        
        if (minutes < 1) return '刚刚';
        if (minutes < 60) return `${minutes}分钟前`;
        if (hours < 24) return `${hours}小时前`;
        if (days < 7) return `${days}天前`;
        
        return date.toLocaleDateString('zh-CN', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    showError(message) {
        this.eatingRecords.innerHTML = `
            <div class="empty-state">
                <div class="icon">❌</div>
                <p>${message}</p>
            </div>
        `;
    }
}

// 页面加载完成后初始化（仅用于登录/注册）
document.addEventListener('DOMContentLoaded', () => {
    // 检查登录状态
    checkLoginStatus();
});

// 检查登录状态
async function checkLoginStatus() {
    try {
        const response = await fetch('/api/check-auth');
        const data = await response.json();
        
        if (data.isLoggedIn) {
            // 已登录，更新用户信息并显示主应用
            currentUser.id = data.userId;
            showPage('main');
            // 初始化食物转盘
            window.foodWheel = new FoodWheel();
            // 初始化好友页面
            window.friendsPage = new FriendsPage();
        } else {
            // 未登录，显示登录页面
            showPage('login');
        }
    } catch (error) {
        console.error('检查登录状态失败:', error);
        showPage('login');
    }
}