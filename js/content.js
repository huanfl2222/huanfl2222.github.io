/**
 * 个人主页数据配置文件（中英双语 · 脱敏占位版）
 * --------------------------------------------------------------------------
 * 日常修改个人资料只需编辑本文件，无需改动 HTML 或脚本逻辑。
 * 当前所有姓名、院校、邮箱、论文作者及年份均为脱敏占位信息，不含真实个人资料。
 */

window.SITE_CONTENT = {
  email: 'hello@example.com',

  zh: {
    langAttr: 'zh-CN',
    title: '青砚 · 个人主页',
    description: '青砚 — 计算机科学方向研究生，研究兴趣为计算摄影、神经渲染与可微光学。',
    skipToContent: '跳至正文内容',
    brandText: '青砚 · 个人志',
    locationTag: 'UTC+8',
    railAriaLabel: '个人简介与目录',
    tocAriaLabel: '章节导航',
    interestsAriaLabel: '研究方向',
    avatarAlt: '水墨风景占位头像',
    name: '青砚',
    seal: '砚',
    subname: 'QINGYAN',
    role: '计算机科学与技术 · 研究生',
    interests: ['计算摄影', '神经渲染', '可微光学'],
    copiedPrefix: '已复制邮箱：',
    copyFailed: '邮箱：',
    bibtexCopy: '复制 BibTeX',
    bibtexCopied: '已复制 BibTeX',
    detailsToggle: '摘要与 BibTeX',
    feedButton: '食字',
    feedButtonTitle: '开启连续食字模式：鼠标划过正文即可喂鱼',
    feedModeHint: '食字模式已开 · 划过或点击文字投喂锦鲤',
    eatenCount: '锦鲤已食 {n} 字',
    restoreText: '复原文字',
    seasons: {
      spring: { label: '春', mood: '落樱飞燕' },
      summer: { label: '夏', mood: '荷风微雨' },
      autumn: { label: '秋', mood: '丹枫银杏' },
      winter: { label: '冬', mood: '霜雪寒梅' },
      autoTip: '跟随真实日期：{mood}（点击切换四季）',
      manualTip: '预览季节：{mood}（点击继续切换，回到当季自动恢复实时）'
    },
    footerNote: '© 2026 青砚 · 脱敏示例页面 · 点击任意正文文字可投喂锦鲤',
    backToTop: '↑ 回到卷首',

    chapters: {
      about: '简介与方向',
      publications: '学术论文',
      education: '教育经历',
      honors: '荣誉奖项'
    },

    contacts: [
      { type: 'email', label: '邮箱', hint: '复制' },
      { label: 'Scholar', hint: '↗', href: 'https://scholar.google.com/' },
      { label: 'GitHub', hint: '↗', href: 'https://github.com/' },
      { label: 'ORCID', hint: '↗', href: 'https://orcid.org/' }
    ],

    about: {
      lead: '就读于计算机科学相关院系，探索物理光学与机器学习交汇处的成像与感知问题。',
      body: '着迷于自然光影在真实介质中的传播规律，致力于将可微物理模型引入计算成像与三维场景重建，让相机与算法能够更细腻地捕捉高动态范围与复杂光传输细节。（脱敏示例自述）',
      focuses: [
        {
          title: '可微光学成像',
          desc: '联合优化衍射相位元件与后端神经重建，突破传统传感器动态范围与景深边界。'
        },
        {
          title: '动态光传输与渲染',
          desc: '面向自然日光变化场景的隐式神经表征，解耦材质反射率与实时软阴影变化。'
        }
      ]
    },

    publications: [
      {
        year: '202X',
        venueShort: 'JOURNAL',
        title: 'Spatially Varying Phase Masks for Snapshot High-Dynamic-Range Imaging',
        href: 'https://example.org/paper-1',
        authors: [
          { name: 'Q. Author', self: true },
          { name: 'A. Collaborator' },
          { name: 'B. Researcher' }
        ],
        venueName: 'Journal of Computational Imaging (Placeholder)',
        venueRest: ', Vol. XX',
        abstract: '本文提出一种面向单帧高动态范围成像的空间变化相位掩膜联合优化框架。通过将物理衍射模型嵌入可微光学链路，系统在单次曝光中即可抑制高亮溢出并恢复暗部纹理，显著提升极端光比场景下的重建保真度。（脱敏占位摘要）',
        links: [
          { label: 'Link ↗', href: 'https://example.org/paper-1' },
          { label: 'Code ↗', href: 'https://github.com/' }
        ],
        bibtex: `@article{author202xphase,
  title   = {Spatially Varying Phase Masks for Snapshot High-Dynamic-Range Imaging},
  author  = {Author, Q. and Collaborator, A. and Researcher, B.},
  journal = {Journal of Computational Imaging (Placeholder)},
  year    = {202X}
}`
      },
      {
        year: '202X',
        venueShort: 'CONF',
        title: 'Neural Light Transport Fields under Dynamic Natural Illumination',
        href: 'https://example.org/paper-2',
        authors: [
          { name: 'C. Collaborator' },
          { name: 'Q. Author', self: true },
          { name: 'D. Researcher' }
        ],
        venueName: 'International Conference on Vision and Graphics (Placeholder)',
        venueRest: ', pp. 1–10',
        abstract: '针对动态自然光照条件下的室内外场景重建难题，本文构建了隐式神经光传输场表征，能够将几何反射率与时变日光阴影解耦，实现跨时段的逼真重光照与实时软阴影渲染。（脱敏占位摘要）',
        links: [
          { label: 'Link ↗', href: 'https://example.org/paper-2' },
          { label: 'Code ↗', href: 'https://github.com/' }
        ],
        bibtex: `@inproceedings{collaborator202xneural,
  title     = {Neural Light Transport Fields under Dynamic Natural Illumination},
  author    = {Collaborator, C. and Author, Q. and Researcher, D.},
  booktitle = {International Conference on Vision and Graphics (Placeholder)},
  year      = {202X}
}`
      }
    ],

    education: [
      {
        current: true,
        school: '某研究型大学',
        time: '202X – 至今',
        degree: '计算机科学与技术 · 硕士',
        note: '研究方向：计算摄影、神经渲染、可微光学'
      },
      {
        current: false,
        school: '某综合类大学',
        time: '202X – 202X',
        degree: '软件工程 · 学士',
        note: '数学与应用数学（辅修）'
      }
    ],

    honors: [
      { year: '202X', title: '优秀毕业生', org: '某综合类大学' },
      { year: '202X', title: '国家奖学金', org: '奖学金评审委员会' },
      { year: '202X', title: '学业一等奖学金', org: '某综合类大学' },
      { year: '202X', title: '优秀科研奖', org: '计算机相关院系' }
    ]
  },

  en: {
    langAttr: 'en',
    title: 'Qingyan · Homepage',
    description: 'Qingyan — Graduate researcher in Computer Science focusing on computational photography, neural rendering, and differentiable optics.',
    skipToContent: 'Skip to content',
    brandText: 'QINGYAN · ARCHIVE',
    locationTag: 'UTC+8',
    railAriaLabel: 'Profile and contents',
    tocAriaLabel: 'Section navigation',
    interestsAriaLabel: 'Research interests',
    avatarAlt: 'Minimalist landscape placeholder avatar',
    name: 'Qingyan',
    seal: '砚',
    subname: '青砚',
    role: 'Graduate Student in Computer Science',
    interests: ['Computational Photography', 'Neural Rendering', 'Differentiable Optics'],
    copiedPrefix: 'Email copied: ',
    copyFailed: 'Email: ',
    bibtexCopy: 'Copy BibTeX',
    bibtexCopied: 'BibTeX copied',
    detailsToggle: 'Abstract & BibTeX',
    feedButton: 'Feed',
    feedButtonTitle: 'Sweep-to-eat mode: glide cursor across text to feed the koi',
    feedModeHint: 'Feed mode on · Sweep or click text to feed the koi',
    eatenCountOne: 'Koi ate 1 word',
    eatenCount: 'Koi ate {n} words',
    restoreText: 'Restore',
    seasons: {
      spring: { label: 'Spring', mood: 'Sakura & Swallow' },
      summer: { label: 'Summer', mood: 'Lotus & Rain' },
      autumn: { label: 'Autumn', mood: 'Maple & Ginkgo' },
      winter: { label: 'Winter', mood: 'Snow & Plum' },
      autoTip: 'Synced to real date: {mood} (Click to preview seasons)',
      manualTip: 'Previewing {mood} (Click to cycle; returns to live date)'
    },
    footerNote: '© 2026 Qingyan · Anonymized Profile · Click any text to feed the koi',
    backToTop: '↑ Back to top',

    chapters: {
      about: 'About & Focus',
      publications: 'Publications',
      education: 'Education',
      honors: 'Honors'
    },

    contacts: [
      { type: 'email', label: 'Email', hint: 'Copy' },
      { label: 'Scholar', hint: '↗', href: 'https://scholar.google.com/' },
      { label: 'GitHub', hint: '↗', href: 'https://github.com/' },
      { label: 'ORCID', hint: '↗', href: 'https://orcid.org/' }
    ],

    about: {
      lead: 'Graduate student in Computer Science working at the intersection of physical optics and machine learning.',
      body: 'Fascinated by how natural light travels and refracts in real scenes, exploring differentiable imaging pipelines and neural light-transport representations that capture subtle high-dynamic-range and shadow geometry. (Anonymized placeholder bio)',
      focuses: [
        {
          title: 'Differentiable Optics',
          desc: 'End-to-end co-design of diffractive phase masks and neural reconstruction for snapshot HDR and extended depth of field.'
        },
        {
          title: 'Dynamic Light Transport',
          desc: 'Implicit scene representations that separate surface reflectance from time-varying natural sunlight and soft caustics.'
        }
      ]
    },

    publications: [
      {
        year: '202X',
        venueShort: 'JOURNAL',
        title: 'Spatially Varying Phase Masks for Snapshot High-Dynamic-Range Imaging',
        href: 'https://example.org/paper-1',
        authors: [
          { name: 'Q. Author', self: true },
          { name: 'A. Collaborator' },
          { name: 'B. Researcher' }
        ],
        venueName: 'Journal of Computational Imaging (Placeholder)',
        venueRest: ', Vol. XX',
        abstract: 'We introduce a joint optical-computational framework that learns spatially varying phase masks for single-shot HDR imaging. By embedding wave-optics diffraction into a differentiable pipeline, the system suppresses highlight clipping while preserving shadow fidelity in extreme contrast scenes. (Anonymized placeholder abstract)',
        links: [
          { label: 'Link ↗', href: 'https://example.org/paper-1' },
          { label: 'Code ↗', href: 'https://github.com/' }
        ],
        bibtex: `@article{author202xphase,
  title   = {Spatially Varying Phase Masks for Snapshot High-Dynamic-Range Imaging},
  author  = {Author, Q. and Collaborator, A. and Researcher, B.},
  journal = {Journal of Computational Imaging (Placeholder)},
  year    = {202X}
}`
      },
      {
        year: '202X',
        venueShort: 'CONF',
        title: 'Neural Light Transport Fields under Dynamic Natural Illumination',
        href: 'https://example.org/paper-2',
        authors: [
          { name: 'C. Collaborator' },
          { name: 'Q. Author', self: true },
          { name: 'D. Researcher' }
        ],
        venueName: 'International Conference on Vision and Graphics (Placeholder)',
        venueRest: ', pp. 1–10',
        abstract: 'We present an implicit neural light transport representation tailored for dynamic natural sunlight, disentangling surface reflectance from time-varying cast shadows to enable physically consistent relighting and soft shadow synthesis in real time. (Anonymized placeholder abstract)',
        links: [
          { label: 'Link ↗', href: 'https://example.org/paper-2' },
          { label: 'Code ↗', href: 'https://github.com/' }
        ],
        bibtex: `@inproceedings{collaborator202xneural,
  title     = {Neural Light Transport Fields under Dynamic Natural Illumination},
  author    = {Collaborator, C. and Author, Q. and Researcher, D.},
  booktitle = {International Conference on Vision and Graphics (Placeholder)},
  year      = {202X}
}`
      }
    ],

    education: [
      {
        current: true,
        school: 'Research University A',
        time: '202X – Present',
        degree: 'M.S. in Computer Science',
        note: 'Computational photography, neural rendering, differentiable optics'
      },
      {
        current: false,
        school: 'Comprehensive University B',
        time: '202X – 202X',
        degree: 'B.Eng. in Software Engineering',
        note: 'Mathematics and Applied Mathematics (Minor)'
      }
    ],

    honors: [
      { year: '202X', title: 'Outstanding Graduate', org: 'Comprehensive University B' },
      { year: '202X', title: 'National Scholarship', org: 'Scholarship Committee' },
      { year: '202X', title: 'First-Class Academic Scholarship', org: 'Comprehensive University B' },
      { year: '202X', title: 'Research Excellence Award', org: 'Department of Computing' }
    ]
  }
};
