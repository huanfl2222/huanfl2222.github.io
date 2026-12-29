/**
 * 个人主页数据配置文件（中英双语）
 * --------------------------------------------------------------------------
 * 日常修改个人资料只需编辑本文件，无需改动 HTML 或脚本逻辑。
 * 当前以“方林 / Lin Fang”为名填充了学术背景占位信息，可按需替换为你的真实信息。
 */

window.SITE_CONTENT = {
  email: 'lin.fang@example.edu',

  zh: {
    langAttr: 'zh-CN',
    title: '方林 · 个人主页',
    description: '方林 — 复旦大学计算机科学与技术硕士研究生，研究方向为计算摄影、神经渲染与可微光学。',
    skipToContent: '跳至正文内容',
    brandText: '方林 · 个人志',
    locationTag: '上海 · UTC+8',
    railAriaLabel: '个人简介与目录',
    tocAriaLabel: '章节导航',
    interestsAriaLabel: '研究方向',
    avatarAlt: '方林的个人肖像',
    name: '方林',
    seal: '方',
    subname: 'LIN FANG',
    role: '复旦大学 · 计算机科学硕士研究生',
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
    footerNote: '© 2026 方林 · 占位示例页面 · 点击任意正文文字可投喂锦鲤',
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
      lead: '目前就读于复旦大学计算机科学技术学院，探索物理光学与机器学习交汇处的成像与感知问题。',
      body: '我着迷于自然光影在真实介质中的传播规律，致力于将可微物理模型引入计算成像与三维场景重建，让相机与算法能够更细腻地捕捉高动态范围与复杂光传输细节。（此段为占位自述）',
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
        year: '2026',
        venueShort: 'TPAMI',
        title: 'Spatially Varying Phase Masks for Snapshot High-Dynamic-Range Imaging',
        href: 'https://doi.org/10.1109/TPAMI.2026.000000',
        authors: [
          { name: 'Lin Fang', self: true },
          { name: 'Chenwei Zhou' },
          { name: 'Minghao Xu' },
          { name: 'Jianing Shen' }
        ],
        venueName: 'IEEE Transactions on Pattern Analysis and Machine Intelligence',
        venueRest: ', 48(3), 1124–1139',
        abstract: '本文提出一种面向单帧高动态范围成像的空间变化相位掩膜联合优化框架。通过将物理衍射模型嵌入可微光学链路，系统在单次曝光中即可抑制高亮溢出并恢复暗部纹理，显著提升极端光比场景下的重建保真度。（占位摘要）',
        links: [
          { label: 'DOI ↗', href: 'https://doi.org/10.1109/TPAMI.2026.000000' },
          { label: 'Code ↗', href: 'https://github.com/' }
        ],
        bibtex: `@article{fang2026phase,
  title   = {Spatially Varying Phase Masks for Snapshot High-Dynamic-Range Imaging},
  author  = {Fang, Lin and Zhou, Chenwei and Xu, Minghao and Shen, Jianing},
  journal = {IEEE Transactions on Pattern Analysis and Machine Intelligence},
  volume  = {48},
  number  = {3},
  pages   = {1124--1139},
  year    = {2026}
}`
      },
      {
        year: '2025',
        venueShort: 'CVPR',
        title: 'Neural Light Transport Fields under Dynamic Natural Illumination',
        href: 'https://doi.org/10.1109/CVPR.2025.000000',
        authors: [
          { name: 'Yiran Wu' },
          { name: 'Lin Fang', self: true },
          { name: 'Haozheng Liu' },
          { name: 'Jianing Shen' }
        ],
        venueName: 'Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition',
        venueRest: ', pp. 8412–8421',
        abstract: '针对动态自然光照条件下的室内外场景重建难题，本文构建了隐式神经光传输场表征，能够将几何反射率与时变日光阴影解耦，实现跨时段的逼真重光照与实时软阴影渲染。（占位摘要）',
        links: [
          { label: 'DOI ↗', href: 'https://doi.org/10.1109/CVPR.2025.000000' },
          { label: 'Code ↗', href: 'https://github.com/' }
        ],
        bibtex: `@inproceedings{wu2025neural,
  title     = {Neural Light Transport Fields under Dynamic Natural Illumination},
  author    = {Wu, Yiran and Fang, Lin and Liu, Haozheng and Shen, Jianing},
  booktitle = {Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)},
  pages     = {8412--8421},
  year      = {2025}
}`
      }
    ],

    education: [
      {
        current: true,
        school: '复旦大学',
        time: '2025 – 至今',
        degree: '计算机科学与技术 · 理学硕士',
        note: '研究方向：计算摄影、神经渲染、可微光学'
      },
      {
        current: false,
        school: '南京大学',
        time: '2021 – 2025',
        degree: '软件工程 · 工学学士',
        note: '数学与应用数学（辅修）'
      }
    ],

    honors: [
      { year: '2025', title: '优秀毕业生', org: '南京大学' },
      { year: '2024', title: '国家奖学金', org: '中华人民共和国教育部' },
      { year: '2023', title: '学业一等奖学金', org: '南京大学' },
      { year: '2023', title: '优秀本科生科研奖', org: '南京大学软件学院' }
    ]
  },

  en: {
    langAttr: 'en',
    title: 'Lin Fang · Homepage',
    description: 'Lin Fang — M.S. student in Computer Science at Fudan University, researching computational photography, neural rendering, and differentiable optics.',
    skipToContent: 'Skip to content',
    brandText: 'FANG LIN · ARCHIVE',
    locationTag: 'Shanghai · UTC+8',
    railAriaLabel: 'Profile and contents',
    tocAriaLabel: 'Section navigation',
    interestsAriaLabel: 'Research interests',
    avatarAlt: 'Portrait of Lin Fang',
    name: 'Lin Fang',
    seal: '方',
    subname: '方林',
    role: 'M.S. Student in Computer Science, Fudan University',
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
    footerNote: '© 2026 Lin Fang · Placeholder Profile · Click any text to feed the koi',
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
      lead: 'I am an M.S. student at the School of Computer Science, Fudan University, working at the intersection of physical optics and machine learning.',
      body: 'Fascinated by how natural light travels and refracts in real scenes, I design differentiable imaging pipelines and neural light-transport representations that capture subtle high-dynamic-range and shadow geometry. (Placeholder bio)',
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
        year: '2026',
        venueShort: 'TPAMI',
        title: 'Spatially Varying Phase Masks for Snapshot High-Dynamic-Range Imaging',
        href: 'https://doi.org/10.1109/TPAMI.2026.000000',
        authors: [
          { name: 'Lin Fang', self: true },
          { name: 'Chenwei Zhou' },
          { name: 'Minghao Xu' },
          { name: 'Jianing Shen' }
        ],
        venueName: 'IEEE Transactions on Pattern Analysis and Machine Intelligence',
        venueRest: ', 48(3), 1124–1139',
        abstract: 'We introduce a joint optical-computational framework that learns spatially varying phase masks for single-shot HDR imaging. By embedding wave-optics diffraction into a differentiable pipeline, the system suppresses highlight clipping while preserving shadow fidelity in extreme contrast scenes. (Placeholder abstract)',
        links: [
          { label: 'DOI ↗', href: 'https://doi.org/10.1109/TPAMI.2026.000000' },
          { label: 'Code ↗', href: 'https://github.com/' }
        ],
        bibtex: `@article{fang2026phase,
  title   = {Spatially Varying Phase Masks for Snapshot High-Dynamic-Range Imaging},
  author  = {Fang, Lin and Zhou, Chenwei and Xu, Minghao and Shen, Jianing},
  journal = {IEEE Transactions on Pattern Analysis and Machine Intelligence},
  volume  = {48},
  number  = {3},
  pages   = {1124--1139},
  year    = {2026}
}`
      },
      {
        year: '2025',
        venueShort: 'CVPR',
        title: 'Neural Light Transport Fields under Dynamic Natural Illumination',
        href: 'https://doi.org/10.1109/CVPR.2025.000000',
        authors: [
          { name: 'Yiran Wu' },
          { name: 'Lin Fang', self: true },
          { name: 'Haozheng Liu' },
          { name: 'Jianing Shen' }
        ],
        venueName: 'Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition',
        venueRest: ', pp. 8412–8421',
        abstract: 'We present an implicit neural light transport representation tailored for dynamic natural sunlight, disentangling surface reflectance from time-varying cast shadows to enable physically consistent relighting and soft shadow synthesis in real time. (Placeholder abstract)',
        links: [
          { label: 'DOI ↗', href: 'https://doi.org/10.1109/CVPR.2025.000000' },
          { label: 'Code ↗', href: 'https://github.com/' }
        ],
        bibtex: `@inproceedings{wu2025neural,
  title     = {Neural Light Transport Fields under Dynamic Natural Illumination},
  author    = {Wu, Yiran and Fang, Lin and Liu, Haozheng and Shen, Jianing},
  booktitle = {Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)},
  pages     = {8412--8421},
  year      = {2025}
}`
      }
    ],

    education: [
      {
        current: true,
        school: 'Fudan University',
        time: '2025 – Present',
        degree: 'M.S. in Computer Science',
        note: 'Computational photography, neural rendering, differentiable optics'
      },
      {
        current: false,
        school: 'Nanjing University',
        time: '2021 – 2025',
        degree: 'B.Eng. in Software Engineering',
        note: 'Mathematics and Applied Mathematics (Minor)'
      }
    ],

    honors: [
      { year: '2025', title: 'Outstanding Graduate', org: 'Nanjing University' },
      { year: '2024', title: 'National Scholarship', org: 'Ministry of Education of China' },
      { year: '2023', title: 'First-Class Academic Scholarship', org: 'Nanjing University' },
      { year: '2023', title: 'Undergraduate Research Award', org: 'Software Institute, NJU' }
    ]
  }
};
