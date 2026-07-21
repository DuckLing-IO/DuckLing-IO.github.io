// 这里是 Resources 页面唯一需要手动维护的项目清单。
// 增删或调整顺序只需修改 selected 数组；repo 必须与 GitHub 仓库名完全一致。
export const projectConfig = {
  owner: 'DuckLing-IO',
  selected: [
    {
      repo: 'ContestPulse',
      featured: true,
      category: 'Android / Competition',
      description: '面向算法竞赛用户的本地优先 Android 赛程聚合与提醒工具。',
      language: 'Kotlin',
      updatedAt: '2026-07-16T13:01:19Z',
    },
    {
      repo: 'md2word',
      category: 'Desktop / Documents',
      description: '将 Markdown 转换为 Word 文档，保留 LaTeX 数学公式，并提供一键式 Windows 图形界面。',
      language: 'Python',
      updatedAt: '2026-05-23T01:21:21Z',
    },
    {
      repo: 'badminton-score',
      category: 'Android / Utility',
      description: '为羽毛球比赛设计的轻量记分助手 Android App。',
      language: 'Kotlin',
      updatedAt: '2026-04-27T07:29:43Z',
    },
    {
      repo: 'bilibili-speed-timer',
      category: 'Browser extension',
      description: '在 B 站倍速播放时显示视频真实剩余时长的 Chrome 扩展。',
      language: 'JavaScript',
      updatedAt: '2026-01-31T07:33:27Z',
    },
    {
      repo: 'MD2HTML',
      category: 'Desktop / Documents',
      description: '面向日常写作流程的 Markdown 到 HTML 转换工具。',
      language: 'Python',
      updatedAt: '2026-05-03T13:22:58Z',
    },
  ],
};
