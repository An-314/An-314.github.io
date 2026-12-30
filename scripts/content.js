// The handle and theme identifiers keep older shared links working.
window.portalContent = {
  name: "AnZreww",
  en: {
    tagline: ["An experimental physicist,","a so-so programmer,","and just someone who’s curious about everything."],
    bio: "I’m pursuing a PhD in physics at Tsinghua University and working on the LHCb experiment at CERN. I like digging into problems that bring physics, mathematics and computing together. Competing in high school mathematics contests gave me a deep understanding and love of mathematics, especially its simplicity and elegance. Studying physics as an undergraduate made me appreciate the effort and passion people bring to explaining the world. I’m still a student at heart, always eager to explore unfamiliar fields and learn something new."
  },
  zh: {
    tagline: ["一名实验物理学者，","一个半吊子的程序员，","也是个普普通通、对什么都好奇的人。"],
    bio: "我在清华大学攻读物理学博士，参与 CERN 的 LHCb 实验。我对物理、数学、计算机技术的交叉问题感兴趣，喜欢钻研各种有趣的问题。我曾经参加过高中数学竞赛，对数学有着深厚的理解和热爱，同时很欣赏其简洁优雅。本科阶段我学习物理，更感受到人类对解释世界做出的努力和热情。现在的我仍然是一名正在学习的求知者，喜欢探索新的领域，不断学习新的知识。"
  },
  categories: {
    typeset:{en:"Type",zh:"排版"}, math:{en:"Math",zh:"数学"}, journal:{en:"Journal",zh:"杂记"}
  },
  // Archive sizes are independent of the four interactive covers.
  pageSize: { notes: 8, work: 6 },
  projects: [
    { study: "strata" },
    { study: "nocturne" },
    { study: "print" },
    { study: "trace" }
  ],
  covers: [
    {
      id: "strata",
      tone: "#ded9cb",
      en: {
        name: "Strata",
        prompt: "Drag the lens across the ridge. Hold for the point cloud.",
        action: "Move the lens · Hold for points",
        parameter: "Contours"
      },
      zh: {
        name: "断层",
        prompt: "拖动镜片扫描山脊，长按查看点云。",
        action: "移动镜片 · 长按查看点云",
        parameter: "等高线密度"
      },
      keywords: "地形 山峰 山脊 黑白 点云 数字 显影 镜片 切面 断层 影像 ridge mountain scan point cloud slope depth photo terrain"
    },
    {
      id: "nocturne",
      tone: "#080910",
      en: {
        name: "Iris",
        prompt: "Tap to aim the light. Drag to tilt the lens.",
        action: "Tap to aim · Drag to tilt",
        parameter: "Dispersion"
      },
      zh: {
        name: "光阑",
        prompt: "轻点移动光源，拖动改变镜片倾角。",
        action: "轻点聚光 · 拖动倾斜",
        parameter: "色散"
      },
      keywords: "光阑 镜头 玻璃 光谱 光源 色散 干涉 暗色 夜潮 iris lens light refraction nocturne dark"
    },
    {
      id: "print",
      tone: "#ff4416",
      en: {
        name: "Folio",
        prompt: "Flick to turn. Tap to fan out the pages.",
        action: "Tap to fan · Drag to turn",
        parameter: "Aperture"
      },
      zh: {
        name: "切片",
        prompt: "拖动翻转，轻点让纸页依次弹开。",
        action: "轻点展开 · 拖动翻转",
        parameter: "开合"
      },
      keywords: "版画 红色 橙色 撞色 唱片 paper orange red cut print poster"
    },
    {
      id: "trace",
      tone: "#090909",
      en: {
        name: "Trace",
        prompt: "Tap to send a pulse. Drag to rotate the field.",
        action: "Tap for a pulse · Drag to turn",
        parameter: "Frequency"
      },
      zh: {
        name: "迹线",
        prompt: "轻点发出脉冲，拖动改变观察角度。",
        action: "轻点发出脉冲",
        parameter: "频率"
      },
      keywords: "波形 终端 科技 复古 点阵 signal oscilloscope terminal retro dots physics waves 干涉 示波器 李萨如"
    }
  ],
  posts: [] // Compiled separately from the original Markdown.
};
