/* 懂娃日签 · 内容引擎（演示版）
   用「年龄阶段 × 主题轮转 × 日期种子」的本地规则，模拟 AI 每日生成日签。
   正式版将替换为真实 AI 生成，并接入内容安全与人工兜底机制。
*/
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STAGES = [
    {
      key: 'infant', name: '婴儿期', range: '0–1 岁', min: 0, max: 12,
      lead: '0–1 岁，是信任与安全感的奠基期。',
      palette: { bg1: '#fff1f6', bg2: '#ffdcea', soft: '#ffe9f2', light: '#ffd0e0', accent: '#f49bb6', deep: '#c96f8f' }
    },
    {
      key: 'toddler', name: '学步期', range: '1–3 岁', min: 12, max: 36,
      lead: '1–3 岁，小小的他正在经历「自我的诞生」。',
      palette: { bg1: '#fff8e6', bg2: '#ffecc0', soft: '#fff4d8', light: '#ffe7ae', accent: '#efb457', deep: '#bf8c38' }
    },
    {
      key: 'preschool', name: '学龄前期', range: '3–6 岁', min: 36, max: 72,
      lead: '3–6 岁，想象力与规则感同时生长的黄金期。',
      palette: { bg1: '#edf9f1', bg2: '#d5f0e0', soft: '#e6f7ec', light: '#cdeedd', accent: '#5fc096', deep: '#3c8f6c' }
    },
    {
      key: 'school6', name: '学龄初期', range: '6–9 岁', min: 72, max: 108,
      lead: '6–9 岁，他正在从家走向更大的世界。',
      palette: { bg1: '#edf6fc', bg2: '#d6eaf8', soft: '#e4f1f9', light: '#d0e5f4', accent: '#6ab0dd', deep: '#4588b6' }
    },
    {
      key: 'preteen', name: '前青春期', range: '9–12 岁', min: 108, max: 144,
      lead: '9–12 岁，身体与自我认同悄悄起航。',
      genderNote: '关于性别：有的女孩更早开始在意同伴评价，有的男孩更晚开口谈感受——但每个孩子都有自己的节奏，别用性别框住他/她。',
      palette: { bg1: '#f4f0fc', bg2: '#e5dcf7', soft: '#efe9fb', light: '#e0d6f5', accent: '#9a87de', deep: '#7258b8' }
    },
    {
      key: 'teen', name: '青春期早期', range: '12–15 岁', min: 144, max: 180,
      lead: '12–15 岁，情绪风暴中的独立练习。',
      genderNote: '关于性别：有的女孩把情绪写进日记，有的男孩用沉默和行动表达——表达方式没有标准答案，重点是你一直在接住他/她。',
      palette: { bg1: '#eaf4f5', bg2: '#d3e9eb', soft: '#e2f0f1', light: '#cde3e6', accent: '#7cb7bc', deep: '#4f9097' }
    },
    {
      key: 'teen2', name: '青春期后期', range: '15–18 岁', min: 180, max: 216,
      lead: '15–18 岁，离家前的最后一段同行。',
      genderNote: '关于性别：女孩和男孩对亲密关系的表达可能不同，但「被理解、被尊重」的需要，每个孩子都一样。',
      palette: { bg1: '#f6f1e9', bg2: '#e9ddca', soft: '#f1e9dc', light: '#e4d6be', accent: '#b49870', deep: '#846a45' }
    }
  ];

  var THEMES = {
    infant: [
      {
        key: 'secure', name: '安全感', emoji: '🧸', scene: 'moon',
        title: function (pr) { return pr + '正在心里种下「世界是安全的」'; },
        mind: '婴儿还不会说话，但他每一声啼哭、每一次伸手，都在向世界提问："我在这里，会有人来吗？" 每一次被温柔回应，他心里的答案就坚定一分："有人，一直都在。"',
        tip: '当他发出声音时，先回应一句"妈妈/爸爸在呢"，再去判断他想要什么。',
        tagline: '被及时回应的孩子，会用一生相信爱。'
      },
      {
        key: 'sleep', name: '睡眠', emoji: '🌙', scene: 'moon',
        title: function (pr) { return pr + '的睡眠，正在进行一场头脑风暴'; },
        mind: '婴儿的睡眠周期比成人短，浅睡更多、容易惊醒。这不是"睡不好"，而是他的小脑袋正在飞速搭建神经通路。',
        tip: '固定一个简单的睡前仪式：洗澡 → 轻抚 → 哼歌，让身体先学会"该睡了"。',
        tagline: '每一次安睡，都是大脑在悄悄长大。'
      },
      {
        key: 'language', name: '语言萌芽', emoji: '🗣️', scene: 'talk',
        title: function (pr) { return pr + '正在收集「语言地图」'; },
        mind: '从咿呀学语到听懂指令，婴儿总是先"听懂"再"会说"。他一直在竖起耳朵，收集你说话的声音、表情和节奏。',
        tip: '今天和他玩"对话游戏"：他说"啊——"，你就认真回"哦！你在说啊～"。一来一回，就是最好的语言启蒙。',
        tagline: '你每说一句话，都在给他打开一扇窗。'
      },
      {
        key: 'senses', name: '感官探索', emoji: '👋', scene: 'bubbles',
        title: function (pr) { return pr + '正在用手和嘴认识世界'; },
        mind: '吃手、抓东西、往嘴里塞，是婴儿认识世界的方式。他不是"不干净"，而是在用感官收集关于世界的原始数据。',
        tip: '在安全的前提下，让他摸一摸不同材质的东西：软毛巾、光滑的积木、凉凉的杯子。',
        tagline: '小手摸过的地方，都是他心里的新大陆。'
      },
      {
        key: 'separation', name: '分离焦虑', emoji: '🤗', scene: 'moon',
        title: function (pr) { return pr + '开始明白「妈妈会离开」'; },
        mind: '8-9 个月左右，孩子会突然变得黏人、一离开就哭。这不是"越大越难带"，而是依恋正在成形：他知道了"你很重要"，所以才害怕失去。',
        tip: '离开前给他一个简短温柔的告别："妈妈去上班，晚上回来陪你。" 不要偷偷溜走。',
        tagline: '他学会的每一次再见，都是信任的练习。'
      }
    ],
    toddler: [
      {
        key: 'self', name: '自我意识', emoji: '🌱', scene: 'sprout',
        title: function (pr) { return pr + '正在练习说「不」'; },
        mind: '1 岁半到 3 岁，孩子开始频繁说"我的""不要""我自己来"。他不是故意唱反调，而是在练习"我是一个独立的人"这个人生大课题。',
        tip: '给他两个选项："穿红色还是蓝色？""先刷牙还是先洗澡？" 让他体验"我说了算"的感觉。',
        tagline: '每一次"不要"，都是他在说"我长大了"。'
      },
      {
        key: 'tantrum', name: '发脾气', emoji: '⛈️', scene: 'rainbow',
        title: function (pr) { return pr + '的小火山，正在学习控制'; },
        mind: '2 岁孩子的情绪来得又快又猛：积木倒了、鞋子穿不上，都可能瞬间爆发。这不是不乖，而是他大脑里负责"刹车"的部分还没长好。',
        tip: '蹲下来，先替他命名情绪："你很生气，因为积木倒了。" 名字说出来，情绪就小了一半。',
        tagline: '你接住他的暴风雨，他才学会迎接晴天。'
      },
      {
        key: 'sharing', name: '物权与分享', emoji: '🤲', scene: 'hands',
        title: function (pr) { return pr + '正在建立「这是我的」'; },
        mind: '2 岁左右，孩子会觉得"看到的都是我的"，不愿分享。这很正常：物权意识先于分享能力，他必须先真正拥有，才能学会给予。',
        tip: '今天不逼他分享。当别的小朋友来玩，先帮他守住玩具，再示范"轮流玩"："你先玩五分钟，然后给妹妹玩。"',
        tagline: '被尊重的所有权，会长出真正的慷慨。'
      },
      {
        key: 'habit', name: '习惯养成', emoji: '🪥', scene: 'water',
        title: function (pr) { return pr + '正在用「秩序」建立安全感'; },
        mind: '学步期的孩子喜欢固定流程：同一首歌入睡、同一个顺序刷牙。重复不是枯燥，而是他在用秩序告诉自己"世界是可以预测的、安全的"。',
        tip: '把睡前流程固定下来：收玩具 → 刷牙 → 讲书 → 关灯，每天一个样。',
        tagline: '小小的仪式感，是他心里的定海神针。'
      },
      {
        key: 'language2', name: '语言爆发', emoji: '🗣️', scene: 'talk',
        title: function (pr) { return pr + '的语言，正在爆发式长大'; },
        mind: '2 岁前后，孩子词汇量快速增长，开始说短句、指认东西、不停问"这是什么"。他正在用语言整理刚刚认识的世界。',
        tip: '用完整句子"回放"他的话：他说"车车"，你回应"对，那是一辆红色的卡车，开得真快"。',
        tagline: '你给他的每一个词，都在拓宽他的世界。'
      }
    ],
    preschool: [
      {
        key: 'imagine', name: '想象力', emoji: '🎈', scene: 'balloon',
        title: function (pr) { return pr + '的脑子里，住着一个魔法世界'; },
        mind: '这个年龄的孩子相信月亮跟着自己走、玩具夜里会说话。魔法思维不是幼稚，而是他消化世界和情绪的方式。',
        tip: '今天陪他认真玩一次"假装游戏"，你只负责配合，别急着纠正逻辑。',
        tagline: '守护他的魔法，就是守护他的想象力。'
      },
      {
        key: 'fear', name: '恐惧', emoji: '🔦', scene: 'moon',
        title: function (pr) { return pr + '的恐惧，是真实的'; },
        mind: '4-5 岁的孩子常怕黑、怕怪物、怕一个人睡觉。他分不清想象与现实，所以恐惧对他来说格外真实。',
        tip: '别急着讲道理，给他"守护工具"：一个小手电、一只玩偶，陪他一起检查床底，再约定"怪物走了，晚安"。',
        tagline: '你陪他面对黑暗，他就学会了勇敢。'
      },
      {
        key: 'friends', name: '社交启蒙', emoji: '👫', scene: 'hands',
        title: function (pr) { return pr + '正在学习「和朋友相处」'; },
        mind: '孩子开始渴望同伴，但还不会轮流、分享和解决冲突。抢玩具、闹别扭，都是社交能力生长的必修课。',
        tip: '发生冲突时先安抚情绪，再当"翻译官"把两边的话说给对方听："他想要你的小汽车，他很着急。"',
        tagline: '每一次小冲突，都是社交课的练习场。'
      },
      {
        key: 'rules', name: '规则与边界', emoji: '🛡️', scene: 'sun',
        title: function (pr) { return pr + '正在试探「边界在哪里」'; },
        mind: '孩子会故意挑战规则，观察大人的反应。这不是坏，而是他在确认："边界是稳的吗？" 规则稳定，他才有安全感。',
        tip: '把"不可以"换成"可以做什么"："墙不能画，但这张大纸可以随便画。"',
        tagline: '温柔而坚定的边界，是爱的一种形状。'
      },
      {
        key: 'emotion', name: '情绪命名', emoji: '💛', scene: 'heart',
        title: function (pr) { return pr + '的情绪，需要一个名字'; },
        mind: '孩子的情绪来得快去得也快，常常说不清自己怎么了。他需要大人帮他给情绪命名，才能慢慢学会表达而不是哭闹。',
        tip: '当他哭的时候，先说情绪再讲事情："你很伤心，因为玩具坏了。" 命名，就是安抚。',
        tagline: '能被说出来的情绪，就不会在心里乱撞。'
      }
    ],
    school6: [
      {
        key: 'friends2', name: '同伴关系', emoji: '👫', scene: 'hands',
        title: function (pr) { return pr + '的世界里，「朋友」变得很重要'; },
        mind: '上小学后，同伴关系成为孩子情绪的晴雨表。被朋友冷落、在集体里插不上话，对他来说可能是天大的事。',
        tip: '今天问问："课间和谁一起玩了？开心吗？" 先关心关系，再关心成绩。',
        tagline: '你在乎他的朋友，就是在乎他的世界。'
      },
      {
        key: 'achievement', name: '成就感', emoji: '⭐', scene: 'star',
        title: function (pr) { return pr + '正在学习「怎么看待自己」'; },
        mind: '这个年龄的孩子开始在意"我做得怎么样"，怕输、怕被比较。大人的评价，是他心里那面镜子的反光。',
        tip: '表扬努力和过程，而不是结果："你练了很多次，所以进步了。" 少说"你真聪明"。',
        tagline: '你看见他的过程，他就学会看重自己。'
      },
      {
        key: 'focus', name: '专注力', emoji: '⏱️', scene: 'timer',
        title: function (pr) { return pr + '的专注力，正在「练习」'; },
        mind: '6-9 岁孩子的专注时间有限，坐不住、容易走神很正常。注意力不是"管"出来的，而是慢慢"练"出来的。',
        tip: '和他玩"计时专注挑战"：15 分钟专心做一件事，闹钟响了就休息。做到了，好好夸他。',
        tagline: '一点一点的专注，会长成真正的定力。'
      },
      {
        key: 'emotion2', name: '情绪表达', emoji: '💛', scene: 'heart',
        title: function (pr) { return pr + '正在偷偷学「藏情绪」'; },
        mind: '孩子开始知道"哭是不好的""要乖"，于是把难过藏起来。可情绪不会消失，只会换一种方式表达。',
        tip: '今天认真告诉他："开心、难过、生气，都可以告诉爸爸妈妈，我们不会笑你。"',
        tagline: '允许表达的家，情绪才有地方安放。'
      },
      {
        key: 'fairness', name: '规则内化', emoji: '⚖️', scene: 'hands',
        title: function (pr) { return pr + '正在长出「是非观」'; },
        mind: '孩子开始在意公平，会告状、会说"这不公平"。这代表他的道德感正在发芽，他在练习分辨对错。',
        tip: '他告状时先共情："你觉得这样不公平，是吗？" 再一起商量怎么办，而不是简单判对错。',
        tagline: '每一次"不公平"，都是他在学习正义。'
      }
    ],
    preteen: [
      {
        key: 'body', name: '身体变化', emoji: '🌱', scene: 'sprout',
        title: function (pr) { return pr + '的身体，正在悄悄变化'; },
        mind: '身体开始发育，孩子可能害羞、别扭、格外在意别人的眼光。变化让他既好奇又不安，他需要被提前理解，而不是被突然"嘲笑"。',
        tip: '用平常心和他聊身体变化，一起看一本适龄的成长科普书，比"等你长大就懂了"好得多。',
        tagline: '被温柔对待的身体变化，会成为自信的土壤。'
      },
      {
        key: 'peers', name: '同伴圈', emoji: '🧑‍🤝‍🧑', scene: 'hands',
        title: function (pr) { return pr + '把秘密，交给了朋友'; },
        mind: '朋友开始成为孩子心里"最重要的人"，很多话不再和爸妈说。这不是疏远，而是健康的分离，他在练习建立自己的社交世界。',
        tip: '尊重他的秘密，同时传递一个信号："你想说的时候，我随时在。"',
        tagline: '他走向朋友的每一步，都带着你的支持。'
      },
      {
        key: 'privacy', name: '隐私与边界', emoji: '🚪', scene: 'door',
        title: function (pr) { return pr + '开始需要「自己的门」'; },
        mind: '孩子开始锁门、要空间，对翻书包、动日记反应激烈。他在捍卫自己的精神领地——这是独立的前奏，不是叛逆。',
        tip: '进他房间先敲门，借东西先问。从你先示范什么叫尊重。',
        tagline: '你尊重他的边界，他就学会尊重别人。'
      },
      {
        key: 'identity', name: '自我认同', emoji: '🌟', scene: 'star',
        title: function (pr) { return pr + '正在悄悄问「我是谁」'; },
        mind: '孩子开始琢磨：我厉害吗？大家喜欢我吗？我和别人一样吗？自我评价系统正在建立，一点小事都可能让他自我怀疑。',
        tip: '多传递"我在你身后"，少做"别人家的孩子"比较。肯定他这个人，而不只是他的表现。',
        tagline: '你眼里的他，会成为他眼里的自己。'
      },
      {
        key: 'mood', name: '情绪波动', emoji: '🌦️', scene: 'rainbow',
        title: function (pr) { return pr + '的情绪，开始坐上过山车'; },
        mind: '荷尔蒙悄悄变化，孩子可能一点小事就炸、莫名烦躁。不是他"变了"，而是大脑正在经历第二次重塑。',
        tip: '情绪炸裂时先接住："我知道你现在很难受。" 等平静下来，再一起聊发生了什么。',
        tagline: '接住他的波动，陪他度过这场风暴。'
      }
    ],
    teen: [
      {
        key: 'independence', name: '独立需求', emoji: '🧭', scene: 'boat',
        title: function (pr) { return pr + '正在抢回「方向盘」'; },
        mind: '青春期的孩子渴望自己做主，讨厌被当小孩。他越用力对抗，往往越说明成长真实地在发生。',
        tip: '把"我管你"换成"我信你"，从穿衣、房间布置这些小决定开始放权。',
        tagline: '你放手的尺度，是他长大的速度。'
      },
      {
        key: 'storm', name: '情绪风暴', emoji: '🌪️', scene: 'rainbow',
        title: function (pr) { return pr + '的情绪，正在经历一场风暴'; },
        mind: '青春期的大脑先发育情绪区，负责理智和自控的区域要更晚才成熟。所以他会莫名烦躁、沉默、摔门——他不是故意，是真的控制不住。',
        tip: '他关门时给空间，他开门时给倾听。少追问，多陪伴。',
        tagline: '他不说，不代表他不爱你。'
      },
      {
        key: 'phone', name: '手机与界限', emoji: '📱', scene: 'screen',
        title: function (pr) { return pr + '的手机，可能是「求救信号」'; },
        mind: '孩子沉迷手机，常常因为现实里缺少成就感、连接感或自由。手机是症状，不是病因，没收手机解决不了孤独。',
        tip: '今天和他一起定一条"全家电子时间"规则，大人也一起遵守。',
        tagline: '放下手机的那一刻，才是连接的开始。'
      },
      {
        key: 'friendship', name: '友谊与心动', emoji: '💌', scene: 'heart',
        title: function (pr) { return pr + '正在经历「心动与心碎」'; },
        mind: '青春期的友谊变得敏感深刻，孩子也可能开始喜欢一个人。这些体验，是他学习爱与边界的重要一课。',
        tip: '不嘲笑、不审判，用"你愿意和我聊聊吗"打开话题，而不是盘问。',
        tagline: '陪他经历心动，也陪他学会保护自己。'
      },
      {
        key: 'compare', name: '自我比较', emoji: '🪞', scene: 'star',
        title: function (pr) { return pr + '正在和世界「比较」'; },
        mind: '孩子在意形象、在意同伴评价，容易自我怀疑。他正在回答"我是谁"，需要被接纳来确认自己的位置。',
        tip: '具体地肯定他这个人本身："你今天主动帮了同学，我很欣赏。" 而不是只提成绩。',
        tagline: '你具体的看见，能抵过全世界的比较。'
      }
    ],
    teen2: [
      {
        key: 'future', name: '未来与压力', emoji: '🎒', scene: 'bench',
        title: function (pr) { return pr + '的肩膀上，压着「未来」'; },
        mind: '升学和未来的压力真实地压在孩子身上，他可能失眠、烦躁，甚至"摆烂"。逃避常常是心理的自我保护，不代表他不努力。',
        tip: '多问"你感觉怎么样"，少问"复习得怎么样了"。压力先被听见，才有空间化解。',
        tagline: '你要做他的降落伞，而不是另一座山。'
      },
      {
        key: 'separation2', name: '独立与分离', emoji: '🕊️', scene: 'birds',
        title: function (pr) { return pr + '正在练习「离开你」'; },
        mind: '孩子离成年越来越近，既想独立又舍不得，于是时而疏远、时而依赖。这种矛盾是离别的练习，也是成长的必然。',
        tip: '把家变成"回来能充电的地方"：热饭、倾听、不评判，比讲道理更有用。',
        tagline: '家是他起飞的地方，也是他回得来的港湾。'
      },
      {
        key: 'values', name: '价值观形成', emoji: '💬', scene: 'talk',
        title: function (pr) { return pr + '正在建立自己的「世界观」'; },
        mind: '孩子开始审视规则、质疑权威、觉得大人"落伍"。质疑不是冒犯，而是他独立思考的开始。',
        tip: '用"你觉得呢"代替"你应该"，把他当大人平等地讨论。',
        tagline: '你允许他质疑，他才会真的信任你。'
      },
      {
        key: 'love', name: '亲密关系', emoji: '❤️', scene: 'heart',
        title: function (pr) { return pr + '正在认真经历「喜欢」'; },
        mind: '青春期后期的孩子会认真喜欢一个人，失恋时可能觉得天塌了。这些心碎会教他如何爱人，也教他保护自己。',
        tip: '失恋时别急着讲大道理，陪他难过，告诉他："你会走过去的，我陪你。"',
        tagline: '他学会爱的那天，也带着你的祝福。'
      },
      {
        key: 'selfmanage', name: '自我管理', emoji: '🗓️', scene: 'screen',
        title: function (pr) { return pr + '正在学习「管理自己」'; },
        mind: '管理时间、手机和情绪，对青少年来说真的很难——因为负责自控的大脑要到 25 岁才完全成熟。他不是懒，是还没练好。',
        tip: '一起制定"允许失败"的弹性计划：失败了就调整，不贴"懒"的标签。',
        tagline: '自律不是天生的，是被理解后练出来的。'
      }
    ]
  };

  /* 单亲家庭视角：周期性地出现在日签里，立场是「陪伴质量比家庭形式更重要」 */
  var FAMILY_NOTES = {
    _generic: [
      '单亲家庭本身不会决定孩子好不好。孩子真正需要的，是稳定、可预测的爱与陪伴——这两样，一个人也给得了。',
      '孩子偶尔会问"为什么别的小朋友有爸爸妈妈"，这不是受伤，是他在慢慢理解家庭这件事。你可以平静地告诉他：我们家的形式不同，但爱一样完整。',
      '孩子心里的那把尺，量的不是家里有几个人，而是他有没有被看见、被接住。你一直在做这件事，就足够了。',
      '有时候你一个人又当爸又当妈，累了是很正常的。你的情绪稳定，就是孩子最踏实的家。',
      '孩子可能比你以为的更敏感：他会担心你累，也会怕你离开。偶尔主动告诉他：爸妈的爱不会变，我会一直在你身边。'
    ],
    infant: [
      '单亲养育里，孩子的安全感不取决于家里有几个人，而取决于主要照顾者是否稳定回应。你一个人，也完全可以给他足够的安全感。'
    ],
    toddler: [
      '单亲家长有时会担心"管不住"，于是要么更严、要么更松。孩子需要的其实只是边界稳定：温柔而坚定，和家里有几个人无关。'
    ],
    preschool: [
      '单亲家庭的孩子有时会更早学会"懂事"，把害怕藏起来。今天记得告诉他：害怕是可以说的，我一直在。'
    ],
    school6: [
      '孩子可能在同学面前被问起家庭，回家后闷闷不乐。先接住他的委屈，再和他一起想怎么回应，比教他"别在意"更有用。'
    ],
    preteen: [
      '这个年龄的孩子容易拿自己的家庭和别人比。你可以坦诚地聊一聊你们家的故事，让他知道单亲不是缺陷，只是人生的一种走法。'
    ],
    teen: [
      '单亲家庭里，家长和孩子往往更亲密，青春期分离时也会更拉扯。你越能放心地放手，他越敢安心地长大。'
    ],
    teen2: [
      '快成年了，孩子可能反过来担心你。让他放心去飞的前提，是让他看到你也能照顾好自己。'
    ]
  };

  function hashOf(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function stageFor(months) {
    for (var i = 0; i < STAGES.length; i++) {
      if (months >= STAGES[i].min && months < STAGES[i].max) return STAGES[i];
    }
    return STAGES[STAGES.length - 1];
  }

  function monthsLabel(months) {
    var y = Math.floor(months / 12);
    var m = months % 12;
    if (y === 0) return m + ' 个月';
    return y + ' 岁 ' + m + ' 个月';
  }

  function dateKey(str) { return str + 'T12:00:00'; }

  function dayNumber(str) {
    return Math.floor(new Date(dateKey(str)).getTime() / 86400000);
  }

  function daysBetween(from, to) {
    return Math.round((new Date(dateKey(to)) - new Date(dateKey(from))) / 86400000);
  }

  function cardFor(child, dateStr, childIndex, family) {
    var b = new Date(dateKey(child.birthday));
    var d = new Date(dateKey(dateStr));
    var months = (d.getFullYear() - b.getFullYear()) * 12 + (d.getMonth() - b.getMonth());
    if (d.getDate() < b.getDate()) months -= 1;
    months = Math.max(0, months);

    var stage = stageFor(months);
    var themes = THEMES[stage.key];
    var idx = ((dayNumber(dateStr) + (childIndex || 0)) % themes.length + themes.length) % themes.length;
    var theme = themes[idx];
    var pr = child.gender === 'girl' ? '她' : '他';
    var parentWord = family && family.role === 'dad' ? '爸爸' : '妈妈';

    var singleNote = null;
    if (family && family.structure === 'single') {
      var rotation = (dayNumber(dateStr) + (childIndex || 0)) % 3;
      if (rotation === 0) {
        var notes = (FAMILY_NOTES[stage.key] || []).concat(FAMILY_NOTES._generic);
        singleNote = notes[hashOf(dateStr + '|' + child.id) % notes.length];
      }
    }

    return {
      stage: stage,
      theme: theme,
      title: theme.title(pr),
      body: theme.mind,
      tip: theme.tip.replace('妈妈/爸爸在呢', parentWord + '在呢'),
      tagline: theme.tagline,
      monthsLabel: monthsLabel(months),
      dayNo: Math.max(1, daysBetween(child.birthday, dateStr) + 1),
      palette: stage.palette,
      scene: theme.scene,
      genderNote: stage.genderNote || null,
      singleNote: singleNote,
      parentWord: parentWord,
      pr: pr
    };
  }

  /* ---------- 插画：扁平治愈系 SVG ---------- */
  function sceneSVG(kind, p) {
    var c = function (cx, cy, r, f, o) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + f + '"' + (o === undefined ? '' : ' opacity="' + o + '"') + '/>'; };
    var e = function (cx, cy, rx, ry, f, o) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (o === undefined ? '' : ' opacity="' + o + '"') + '/>'; };
    var r = function (x, y, w, h, rx, f, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + f + '"' + (o === undefined ? '' : ' opacity="' + o + '"') + '/>'; };
    var pth = function (d, f, w) { return w ? '<path d="' + d + '" stroke="' + f + '" stroke-width="' + w + '" fill="none" stroke-linecap="round"/>' : '<path d="' + d + '" fill="' + f + '"/>'; };
    var t = function (x, y, s, txt, f) { return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" fill="' + f + '" font-family="PingFang SC, sans-serif" text-anchor="middle" font-weight="bold">' + txt + '</text>'; };
    var face = function (cx, cy, color, s) {
      s = s || 1;
      return c(cx - 7 * s, cy - 4 * s, 2.6 * s, color) + c(cx + 7 * s, cy - 4 * s, 2.6 * s, color) +
        '<path d="M' + (cx - 5 * s) + ' ' + (cy + 4 * s) + ' q ' + (5 * s) + ' ' + (6 * s) + ' ' + (10 * s) + ' 0" stroke="' + color + '" stroke-width="' + (2.2 * s) + '" fill="none" stroke-linecap="round"/>';
    };
    var wrap = function (inner, label) {
      return '<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + label + '">' + inner + '</svg>';
    };
    var GOLD = '#f7cf6f';
    var PINK = '#f58aa8';
    var bg = c(120, 120, 110, p.soft);

    var scenes = {
      moon: function () {
        return bg +
          c(132, 84, 46, GOLD) +
          c(152, 68, 38, p.soft) +
          c(118, 76, 2.5, p.deep) + c(134, 80, 2.5, p.deep) +
          pth('M116 92 q 10 9 20 0', p.deep, 3) +
          c(110, 98, 5, PINK, 0.55) + c(140, 100, 4, PINK, 0.5) +
          c(196, 46, 3, p.accent) + c(210, 76, 2, p.accent) + c(40, 60, 3, p.accent) + c(34, 108, 2, p.accent) +
          e(120, 176, 58, 24, '#ffffff', 0.85) +
          c(88, 168, 15, p.accent) + c(152, 168, 15, p.accent) +
          c(120, 164, 19, p.light) +
          c(112, 158, 4, p.deep) + c(128, 158, 4, p.deep) +
          pth('M110 170 q 10 9 20 0', p.deep, 2.4);
      },
      sprout: function () {
        return bg +
          c(192, 48, 24, GOLD) +
          c(196, 40, 7, '#ffffff', 0.6) +
          pth('M120 166 Q 118 132 120 108', p.deep, 6) +
          e(120, 104, 28, 13, p.accent, 0.9) +
          e(120, 104, 28, 13, '#ffffff', 0.25) +
          e(132, 132, 22, 11, p.light) +
          r(86, 168, 68, 48, 16, p.accent) +
          r(78, 158, 84, 18, 9, p.deep) +
          c(92, 132, 3, p.deep) + c(148, 132, 3, p.deep) +
          c(86, 60, 2.5, p.accent) + c(150, 34, 2.5, p.accent) + c(66, 44, 2, p.accent);
      },
      rainbow: function () {
        return bg +
          c(64, 74, 26, '#ffffff', 0.9) + c(96, 62, 34, '#ffffff', 0.92) + c(128, 74, 26, '#ffffff', 0.88) +
          c(80, 78, 3, p.deep) + c(112, 72, 3, p.deep) +
          pth('M78 88 q 14 12 28 0', p.deep, 2.4) +
          pth('M70 122 l0 22', p.accent, 5) + pth('M88 116 l0 26', p.accent, 5) + pth('M106 122 l0 22', p.accent, 5) +
          pth('M56 170 q 60 52 120 0', GOLD, 13) +
          pth('M66 170 q 50 42 100 0', p.accent, 11) +
          pth('M76 170 q 40 32 80 0', p.deep, 9) +
          c(196, 66, 4, p.deep) + c(42, 148, 3, p.deep) + c(214, 120, 2.5, p.deep);
      },
      talk: function () {
        return bg +
          r(44, 58, 96, 48, 24, '#ffffff') +
          c(56, 116, 9, '#ffffff') + c(66, 126, 6, '#ffffff') +
          c(70, 82, 6, PINK) + c(114, 82, 6, PINK) +
          r(118, 42, 78, 42, 21, p.light) +
          c(146, 63, 7, p.deep) + c(170, 63, 7, p.deep) +
          c(84, 158, 27, p.light) + c(156, 158, 27, p.accent) +
          face(84, 164, p.deep) + face(156, 164, '#ffffff') +
          r(60, 176, 52, 34, 17, p.accent) + r(128, 176, 52, 34, 17, p.deep) +
          c(74, 176, 5, '#ffffff') + c(106, 176, 5, '#ffffff') +
          c(142, 176, 5, '#ffffff') + c(174, 176, 5, '#ffffff');
      },
      bubbles: function () {
        return bg +
          c(92, 96, 34, p.light, 0.85) + c(148, 130, 46, p.light, 0.75) + c(120, 176, 24, p.light, 0.85) +
          c(86, 82, 8, '#ffffff', 0.9) + c(134, 106, 10, '#ffffff', 0.9) + c(118, 166, 5, '#ffffff', 0.9) +
          c(92, 96, 34, 'none', 0) + c(164, 84, 4, p.accent) + c(54, 64, 3, p.accent) + c(192, 150, 3, p.accent) +
          pth('M148 88 a 46 46 0 0 1 18 -26', p.accent, 2.5) +
          c(196, 52, 3, p.deep) + c(40, 128, 2.5, p.deep);
      },
      hands: function () {
        return bg +
          c(92, 86, 26, p.light) + c(148, 86, 26, p.accent) +
          face(92, 92, p.deep) + face(148, 92, '#ffffff') +
          r(70, 112, 44, 52, 18, p.light) + r(126, 112, 44, 52, 18, p.accent) +
          r(92, 120, 56, 12, 6, '#ffffff') +
          c(94, 126, 6, p.light) + c(146, 126, 6, p.accent) +
          c(120, 70, 9, PINK) + c(120, 70, 4, '#ffffff', 0.8) +
          c(176, 156, 4, p.deep) + c(64, 156, 4, p.deep);
      },
      water: function () {
        return bg +
          c(192, 50, 22, GOLD) +
          r(100, 126, 58, 42, 10, p.accent) +
          r(92, 118, 74, 16, 8, p.deep) +
          pth('M100 140 Q 78 128 70 108', p.deep, 7) +
          pth('M70 108 q -12 -8 -18 4', p.deep, 7) +
          c(62, 104, 4, p.deep) + c(48, 112, 4, p.deep) +
          e(120, 108, 24, 11, p.light) +
          e(120, 108, 24, 11, '#ffffff', 0.25) +
          c(126, 92, 3, p.deep) + c(116, 92, 3, p.deep) +
          r(64, 174, 44, 34, 12, p.accent) +
          pth('M86 174 Q 84 148 86 132', p.deep, 5) +
          e(72, 134, 14, 7, p.light) + e(100, 142, 13, 6, p.light);
      },
      timer: function () {
        return bg +
          c(120, 110, 48, '#ffffff') +
          c(120, 110, 48, 'none', 0) +
          c(120, 110, 40, 'none', 0) +
          pth('M120 62 a 48 48 0 1 1 -46 28', p.deep, 7) +
          pth('M120 110 L 148 88', p.deep, 6) +
          r(106, 48, 28, 16, 8, p.deep) +
          c(120, 76, 4, p.accent) + c(84, 92, 4, p.accent) + c(156, 92, 4, p.accent) + c(120, 148, 4, p.accent) +
          t(120, 122, 30, '15', p.deep) +
          r(66, 178, 108, 22, 10, p.light) +
          r(76, 182, 30, 4, 2, '#ffffff', 0.9) + r(116, 182, 30, 4, 2, '#ffffff', 0.9) + r(156, 182, 8, 4, 2, '#ffffff', 0.9);
      },
      screen: function () {
        return bg +
          r(84, 62, 76, 128, 18, '#ffffff') +
          r(84, 62, 76, 128, 18, 'none', 0) +
          r(94, 76, 56, 92, 10, p.light) +
          r(102, 86, 40, 30, 15, '#ffffff') +
          c(122, 101, 9, PINK) + c(122, 101, 4, '#ffffff', 0.85) +
          r(104, 128, 36, 6, 3, p.accent, 0.85) + r(104, 142, 24, 6, 3, p.accent, 0.7) +
          c(122, 168, 4, p.deep) +
          r(152, 50, 58, 30, 15, p.accent) +
          c(164, 65, 4, '#ffffff') + c(178, 65, 4, '#ffffff') + c(192, 65, 4, '#ffffff') +
          c(44, 84, 3, p.deep) + c(210, 136, 3, p.deep);
      },
      star: function () {
        return bg +
          pth('M120 52 L 132 88 L 170 88 L 139 110 L 151 148 L 120 127 L 89 148 L 101 110 L 70 88 L 108 88 Z', p.accent) +
          c(112, 104, 3, '#ffffff') + c(128, 104, 3, '#ffffff') +
          pth('M112 116 q 8 7 16 0', '#ffffff', 2.6) +
          c(196, 54, 3, GOLD) + c(52, 48, 2.5, GOLD) + c(42, 120, 2.5, p.deep) + c(200, 120, 3, p.deep) +
          c(176, 170, 2.5, GOLD) + c(60, 176, 2.5, GOLD) +
          c(120, 34, 2.5, p.deep);
      },
      balloon: function () {
        return bg +
          pth('M120 48 C 80 48 62 84 64 120 C 66 148 94 160 120 162 C 146 160 174 148 176 120 C 178 84 160 48 120 48 Z', p.accent) +
          e(100, 84, 14, 20, '#ffffff', 0.35) +
          c(112, 116, 3.2, p.deep) + c(128, 116, 3.2, p.deep) +
          pth('M112 128 q 8 7 16 0', p.deep, 2.6) +
          c(118, 140, 5, PINK, 0.7) + c(126, 142, 4, PINK, 0.6) +
          pth('M114 162 l 6 16 l 8 -16', p.deep, 4) +
          r(104, 176, 32, 18, 7, p.deep) +
          c(196, 40, 3, GOLD) + c(44, 60, 2.5, GOLD) + c(208, 104, 2.5, p.deep) + c(38, 140, 2.5, p.deep);
      },
      boat: function () {
        return bg +
          c(178, 50, 24, GOLD) +
          pth('M30 168 Q 55 154 80 168 T 130 168 T 180 168 T 230 168', p.deep, 6) +
          pth('M38 182 Q 62 168 86 182 T 134 182 T 182 182 T 226 182', p.accent, 5) +
          pth('M84 160 L 156 160 L 144 180 L 96 180 Z', p.accent) +
          pth('M120 96 L 120 158', p.deep, 5) +
          pth('M122 100 L 122 150 L 150 138 Z', '#ffffff') +
          pth('M118 100 L 118 150 L 90 140 Z', p.light) +
          pth('M120 96 L 132 104 L 120 112 Z', GOLD) +
          c(52, 58, 2.5, p.deep) + c(206, 96, 2.5, p.deep);
      },
      sun: function () {
        return bg +
          pth('M120 110 m -58 0 a 58 58 0 1 0 116 0 a 58 58 0 1 0 -116 0', GOLD) +
          pth('M120 30 L 120 44 M120 176 L 120 190 M38 110 L 52 110 M188 110 L 202 110 M60 50 L 70 60 M170 160 L 180 170 M60 170 L 70 160 M170 60 L 180 50', p.deep, 5) +
          c(104, 100, 3.4, p.deep) + c(136, 100, 3.4, p.deep) +
          pth('M104 122 q 16 16 32 0', p.deep, 3.4) +
          e(70, 170, 30, 14, '#ffffff', 0.9) + e(104, 178, 24, 12, '#ffffff', 0.9) +
          c(58, 166, 3, p.deep) + c(120, 180, 3, p.deep) +
          c(196, 178, 3, p.accent) + c(44, 90, 2.5, p.accent);
      },
      bench: function () {
        return bg +
          c(120, 78, 34, GOLD) +
          pth('M0 210 Q 60 168 122 186 T 240 184 L 240 240 L 0 240 Z', p.light) +
          r(76, 156, 88, 12, 6, p.deep) +
          r(84, 168, 10, 20, 4, p.deep) + r(146, 168, 10, 20, 4, p.deep) +
          r(76, 132, 88, 8, 4, p.deep) +
          c(120, 112, 15, p.accent) +
          face(120, 114, p.deep, 0.8) +
          r(108, 126, 24, 30, 10, p.accent) +
          r(112, 156, 8, 18, 4, p.deep) + r(120, 156, 8, 18, 4, p.deep) +
          r(132, 132, 12, 16, 5, p.deep) +
          c(196, 150, 3, p.deep) + c(44, 122, 3, p.deep) + c(210, 60, 2.5, p.deep);
      },
      birds: function () {
        return bg +
          pth('M24 182 Q 110 158 214 172', p.deep, 7) +
          e(140, 162, 18, 13, p.accent) +
          c(156, 150, 10, p.accent) +
          pth('M166 148 L 176 150 L 167 154 Z', GOLD) +
          c(154, 147, 2.2, p.deep) +
          e(80, 96, 15, 11, p.light) +
          c(93, 88, 9, p.light) +
          pth('M102 86 L 110 88 L 102 91 Z', GOLD) +
          pth('M78 92 Q 62 78 56 60', p.deep, 4) +
          pth('M72 88 Q 60 96 48 96', p.deep, 4) +
          c(91, 85, 2.2, p.deep) +
          c(120, 74, 8, PINK) + c(120, 74, 3.5, '#ffffff', 0.85) +
          c(186, 60, 3, p.deep) + c(44, 60, 2.5, p.deep);
      },
      heart: function () {
        return bg +
          pth('M120 62 C 94 38 58 56 58 94 C 58 126 92 152 120 178 C 148 152 182 126 182 94 C 182 56 146 38 120 62 Z', p.accent) +
          c(108, 102, 3.4, '#ffffff') + c(132, 102, 3.4, '#ffffff') +
          pth('M108 116 q 12 12 24 0', '#ffffff', 3.2) +
          c(110, 132, 6, PINK, 0.7) + c(130, 134, 5, PINK, 0.6) +
          c(76, 66, 9, GOLD) + c(168, 72, 8, GOLD) +
          pth('M48 190 Q 56 176 66 190', p.deep, 4) +
          pth('M176 190 Q 184 176 194 190', p.deep, 4) +
          c(52, 180, 4, p.deep) + c(188, 180, 4, p.deep);
      },
      door: function () {
        return bg +
          r(84, 68, 72, 116, 10, p.deep) +
          r(92, 78, 56, 106, 8, p.light) +
          c(120, 116, 13, p.accent) +
          c(120, 116, 5, '#ffffff', 0.8) +
          c(136, 134, 4, p.deep) +
          pth('M92 184 Q 78 186 68 182', p.accent, 5) +
          r(56, 176, 22, 14, 5, p.accent) +
          c(46, 168, 6, p.light) + c(84, 170, 6, p.light) +
          c(196, 80, 3, p.deep) + c(54, 84, 2.5, p.deep);
      }
    };

    var renderScene = function (k) { return (scenes[k] || scenes.moon)(); };
    var inner = renderScene(kind);
    return wrap(inner, kind);
  }

  /* 导出用：返回插画内部标记（不带外层 svg 包裹） */
  function sceneInner(kind, p) {
    var svg = sceneSVG(kind, p);
    return svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
  }

  var demoChildren = [
    { id: 'demo-1', name: '小满', gender: 'girl', birthday: '2023-01-15' },
    { id: 'demo-2', name: '小树', gender: 'boy', birthday: '2015-09-02' }
  ];

  return {
    STAGES: STAGES,
    THEMES: THEMES,
    stageFor: stageFor,
    monthsLabel: monthsLabel,
    cardFor: cardFor,
    sceneSVG: sceneSVG,
    sceneInner: sceneInner,
    FAMILY_NOTES: FAMILY_NOTES,
    demoChildren: demoChildren,
    todayStr: function () {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
  };
});
