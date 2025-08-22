const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const path = require('path');
const session = require('express-session');
const cookieParser = require('cookie-parser');

const app = express();
const PORT = process.env.PORT || 8000;

// 中间件
app.use(express.json());
app.use(express.static('.'));
app.use(cookieParser());

// 会话配置
app.use(session({
  secret: 'food-wheel-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false, // 在生产环境中应设为true
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7天
  }
}));

// MongoDB连接
const mongoURI = 'mongodb://root:jnpfzphm@dbconn.sealosgzg.site:31286/?directConnection=true';
mongoose.connect(mongoURI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// 用户模型
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  displayName: { type: String, default: function() { return this.username; } }
});

const User = mongoose.model('User', userSchema);

// 菜品模型
const foodSchema = new mongoose.Schema({
  name: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // null表示系统菜品
  isSystem: { type: Boolean, default: false } // 标识是否为系统菜品
});

const Food = mongoose.model('Food', foodSchema);

// 好友关系模型
const friendshipSchema = new mongoose.Schema({
  user1: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  user2: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

// 确保好友关系的唯一性
friendshipSchema.index({ user1: 1, user2: 1 }, { unique: true });

const Friendship = mongoose.model('Friendship', friendshipSchema);

// 饮食记录模型
const eatingRecordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  foodName: { type: String, required: true },
  eatTime: { type: Date, default: Date.now },
  mood: { type: String, enum: ['😋', '😊', '😐', '😕'], default: '😊' }, // 用餐心情
  location: { type: String, default: '' } // 用餐地点
});

const EatingRecord = mongoose.model('EatingRecord', eatingRecordSchema);

// 初始化系统菜品
async function initializeSystemFoods() {
  const systemFoods = ['火锅', '烧烤', '麻辣烫', '炸鸡', 'pizza', '拉面', '炒饭', '饺子', '寿司', '烤鱼'];
  const existingFoods = await Food.countDocuments({ isSystem: true });
  
  if (existingFoods === 0) {
    for (const foodName of systemFoods) {
      const food = new Food({ name: foodName, isSystem: true });
      await food.save();
    }
    console.log('系统菜品初始化完成');
  }
}

// 初始化模拟好友数据
async function initializeMockData() {
  try {
    // 检查是否已有模拟数据
    const existingUsers = await User.countDocuments({ username: { $regex: /^friend/ } });
    if (existingUsers > 0) return;

    console.log('开始创建模拟好友数据...');
    
    // 创建模拟好友用户
    const friends = [
      { username: 'friend_xiaoming', name: '小明' },
      { username: 'friend_xiaohong', name: '小红' },
      { username: 'friend_xiaoli', name: '小李' },
      { username: 'friend_xiaozhang', name: '小张' },
      { username: 'friend_xiaochen', name: '小陈' }
    ];

    const friendUsers = [];
    for (const friend of friends) {
      const hashedPassword = await bcrypt.hash('123456', 10);
      const user = new User({ 
        username: friend.username, 
        password: hashedPassword,
        displayName: friend.name
      });
      await user.save();
      friendUsers.push(user);
      console.log(`创建好友用户: ${friend.name}`);
    }

    // 获取当前用户（wanxin）
    const currentUser = await User.findOne({ username: 'wanxin' });
    if (!currentUser) {
      console.log('未找到用户 wanxin，跳过好友关系创建');
      return;
    }

    // 创建好友关系
    for (const friendUser of friendUsers) {
      const friendship = new Friendship({
        user1: currentUser._id,
        user2: friendUser._id
      });
      await friendship.save();
      console.log(`添加好友关系: wanxin <-> ${friendUser.username}`);
    }

    // 创建模拟饮食记录
    const foods = ['火锅', '烧烤', '麻辣烫', '炸鸡', 'pizza', '拉面', '炒饭', '饺子', '寿司', '烤鱼', '汉堡', '沙拉', '牛排', '意面', '粥'];
    const moods = ['😋', '😊', '😐', '😕'];
    const locations = ['家里', '公司', '餐厅', '小吃街', '商场', '学校'];

    for (const friendUser of friendUsers) {
      // 为每个好友创建最近7天的饮食记录
      for (let i = 0; i < 7; i++) {
        const recordsPerDay = Math.floor(Math.random() * 3) + 1; // 每天1-3条记录
        
        for (let j = 0; j < recordsPerDay; j++) {
          const eatTime = new Date();
          eatTime.setDate(eatTime.getDate() - i);
          eatTime.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));

          const record = new EatingRecord({
            userId: friendUser._id,
            foodName: foods[Math.floor(Math.random() * foods.length)],
            eatTime: eatTime,
            mood: moods[Math.floor(Math.random() * moods.length)],
            location: locations[Math.floor(Math.random() * locations.length)]
          });
          await record.save();
        }
      }
      console.log(`为 ${friendUser.username} 创建饮食记录`);
    }

    console.log('模拟好友数据创建完成');
  } catch (error) {
    console.error('创建模拟数据失败:', error);
  }
}

// 路由 - 提供主页面
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// 路由 - 用户注册
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // 检查用户名是否已存在
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ message: '用户名已存在' });
    }
    
    // 加密密码
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // 创建新用户
    const user = new User({ username, password: hashedPassword });
    await user.save();
    
    res.status(201).json({ message: '注册成功' });
  } catch (error) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 路由 - 用户登录
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // 查找用户
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(400).json({ message: '用户名或密码错误' });
    }
    
    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: '用户名或密码错误' });
    }
    
    // 保存用户信息到会话
    req.session.userId = user._id;
    req.session.username = user.username;
    
    res.status(200).json({ 
      message: '登录成功',
      userId: user._id 
    });
  } catch (error) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取系统菜品
app.get('/api/foods/system', async (req, res) => {
  try {
    const foods = await Food.find({ isSystem: true });
    res.json(foods.map(food => ({
      id: food._id,
      name: food.name,
      index: Math.floor(Math.random() * 1000), // 随机索引，用于显示
      isSystem: food.isSystem
    })));
  } catch (error) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取用户自定义菜品
app.get('/api/foods/user/:userId', async (req, res) => {
  try {
    const foods = await Food.find({ userId: req.params.userId });
    res.json(foods.map(food => ({
      id: food._id,
      name: food.name,
      index: Math.floor(Math.random() * 1000), // 随机索引，用于显示
      isSystem: food.isSystem
    })));
  } catch (error) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 添加获取单个食品的API
app.get('/api/foods/:id', async (req, res) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) {
      return res.status(404).json({ message: '食品不存在' });
    }
    res.json({
      id: food._id,
      name: food.name,
      isSystem: food.isSystem,
      userId: food.userId
    });
  } catch (error) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 添加用户自定义菜品
app.post('/api/foods/user', async (req, res) => {
  try {
    const { name, userId } = req.body;
    
    // 检查菜品是否已存在
    const existingFood = await Food.findOne({ name, userId });
    if (existingFood) {
      return res.status(400).json({ message: '菜品已存在' });
    }
    
    const food = new Food({ name, userId });
    await food.save();
    
    res.status(201).json({ message: '添加成功' });
  } catch (error) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除用户自定义菜品
app.delete('/api/foods/user/:id', async (req, res) => {
  try {
    await Food.findByIdAndDelete(req.params.id);
    res.json({ message: '删除成功' });
  } catch (error) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 清空用户自定义菜品
app.delete('/api/foods/user/all/:userId', async (req, res) => {
  try {
    await Food.deleteMany({ userId: req.params.userId });
    res.json({ message: '清空成功' });
  } catch (error) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 检查登录状态
app.get('/api/check-auth', (req, res) => {
  if (req.session.userId) {
    res.json({
      isLoggedIn: true,
      userId: req.session.userId,
      username: req.session.username
    });
  } else {
    res.json({ isLoggedIn: false });
  }
});

// 退出登录
app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: '退出失败' });
    }
    res.clearCookie('connect.sid');
    res.json({ message: '退出成功' });
  });
});

// 获取好友列表
app.get('/api/friends/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    
    // 查找好友关系
    const friendships = await Friendship.find({
      $or: [{ user1: userId }, { user2: userId }]
    }).populate('user1 user2');
    
    // 提取好友信息
    const friends = friendships.map(friendship => {
      const friend = friendship.user1._id.toString() === userId ? friendship.user2 : friendship.user1;
      return {
        id: friend._id,
        username: friend.username,
        displayName: friend.displayName || friend.username
      };
    });
    
    res.json(friends);
  } catch (error) {
    console.error('获取好友列表失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取好友的饮食记录
app.get('/api/friends/:userId/eating-records', async (req, res) => {
  try {
    const userId = req.params.userId;
    const days = parseInt(req.query.days) || 7; // 默认获取7天
    
    // 计算时间范围
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // 获取好友的饮食记录
    const records = await EatingRecord.find({
      userId: userId,
      eatTime: { $gte: startDate, $lte: endDate }
    })
    .populate('userId', 'username displayName')
    .sort({ eatTime: -1 })
    .limit(50); // 限制返回数量
    
    const formattedRecords = records.map(record => ({
      id: record._id,
      foodName: record.foodName,
      eatTime: record.eatTime,
      mood: record.mood,
      location: record.location,
      user: {
        id: record.userId._id,
        username: record.userId.username,
        displayName: record.userId.displayName || record.userId.username
      }
    }));
    
    res.json(formattedRecords);
  } catch (error) {
    console.error('获取饮食记录失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取所有好友的最近饮食记录
app.get('/api/friends-eating-records/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    const days = parseInt(req.query.days) || 7;
    
    // 获取好友列表
    const friendships = await Friendship.find({
      $or: [{ user1: userId }, { user2: userId }]
    });
    
    const friendIds = friendships.map(friendship => 
      friendship.user1.toString() === userId ? friendship.user2 : friendship.user1
    );
    
    // 计算时间范围
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // 获取所有好友的饮食记录
    const records = await EatingRecord.find({
      userId: { $in: friendIds },
      eatTime: { $gte: startDate, $lte: endDate }
    })
    .populate('userId', 'username displayName')
    .sort({ eatTime: -1 })
    .limit(100);
    
    const formattedRecords = records.map(record => ({
      id: record._id,
      foodName: record.foodName,
      eatTime: record.eatTime,
      mood: record.mood,
      location: record.location,
      user: {
        id: record.userId._id,
        username: record.userId.username,
        displayName: record.userId.displayName || record.userId.username
      }
    }));
    
    res.json(formattedRecords);
  } catch (error) {
    console.error('获取好友饮食记录失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 记录用户选择的食物
app.post('/api/eating-record', async (req, res) => {
  try {
    const { userId, foodName, mood, location } = req.body;
    
    if (!userId || !foodName) {
      return res.status(400).json({ message: '缺少必要参数' });
    }
    
    const record = new EatingRecord({
      userId,
      foodName,
      mood: mood || '😊',
      location: location || ''
    });
    
    await record.save();
    res.status(201).json({ message: '记录保存成功', record });
  } catch (error) {
    console.error('保存饮食记录失败:', error);
    res.status(500).json({ message: '服务器错误' });
  }
});

app.listen(PORT, async () => {
  await initializeSystemFoods();
  await initializeMockData();
  console.log(`服务器运行在端口 ${PORT}`);
});